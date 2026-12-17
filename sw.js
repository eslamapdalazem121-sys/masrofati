/* Service Worker — أموالي AtoZ (العمل بدون إنترنت) */
const VERSION = '2026-12-17.8607';
// كاش مستقل لكل نسخة/مجلد (مش بيمسح كاش النسخ التانية)
const SCOPE_ID = ((self.registration && self.registration.scope) || self.location.href).replace(/[^a-z0-9]+/gi, '-');
const CACHE_PREFIX = 'amwali-' + SCOPE_ID + '-';
const CACHE = CACHE_PREFIX + VERSION;
const SHELL = [
  './',
  'index.html',
  'styles-1.css?v=8607',
  'styles-2.css?v=8607',
  'styles-3.css?v=8607',
  'code-1.js?v=8607',
  'code-2.js?v=8607',
  'code-3.js?v=8607',
  'code-4.js?v=8607',
  'code-5.js?v=8607',
  'code-6.js?v=8607',
  'manifest.webmanifest',
  'favicon-48.png',
  'icon-192.png',
  'icon-512.png',
  'icon-maskable-512.png',
  'apple-touch-icon.png'
];
// مصادر خارجية بنخزّنها (خطوط + مكتبات Firebase). أي حاجة تانية (أسعار الذهب، Firestore...) بتعدّي للنت عادي.
const CACHEABLE_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com', 'www.gstatic.com'];
// أقصى وقت نستناه النت لما مفيش نسخة محفوظة (يمنع التعليق لو الواي فاي متصل من غير إنترنت)
const NET_WAIT_MS = 4000;

// رد جه بعد تحويل (redirect) المتصفح بيرفض يرجّعه لصفحة التطبيق من التخزين، فبنخزّن منه نسخة نظيفة
async function cleanCopy(res) {
  if (!res || !res.redirected) return res;
  const body = await res.clone().blob();
  return new Response(body, { status: res.status, statusText: res.statusText, headers: res.headers });
}
function offlineNow() { try { return self.navigator && self.navigator.onLine === false; } catch (e) { return false; } }

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // نخزّن كل ملف لوحده عشان فشل ملف واحد (غير الصفحة نفسها) ما يوقفش التثبيت
    const got = await Promise.all(SHELL.map(async (u) => {
      try { const r = await fetch(new Request(u, { cache: 'reload' })); if (r && r.ok) { await cache.put(u, await cleanCopy(r)); return true; } } catch (e) {}
      return false;
    }));
    // لو صفحة التطبيق نفسها ما اتخزّنتش، نلغي التثبيت: النسخة الشغّالة قبلها (وكاشها) تفضل زي ما هي بدل ما يبقى عندنا كاش فاضي
    if ((!got[0] && !got[1]) || SHELL.some((u, i) => u.indexOf('?v=') > 0 && !got[i])) { await caches.delete(CACHE); throw new Error('shell not cached'); }
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k.indexOf(CACHE_PREFIX) === 0 && k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

async function shellFromCache() {
  const cache = await caches.open(CACHE);
  return (await cache.match('./', { ignoreSearch: true })) ||
         (await cache.match('index.html', { ignoreSearch: true })) ||
         (await caches.match('./', { ignoreSearch: true })) ||
         (await caches.match('index.html', { ignoreSearch: true }));
}

const OFFLINE_FALLBACK = () => new Response('<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><body dir="rtl" style="font-family:sans-serif;padding:24px">التطبيق محتاج يتفتح مرة واحدة بالإنترنت عشان يشتغل بدون نت.</body>', { status: 503, headers: { 'content-type': 'text/html; charset=utf-8' } });

// صفحة التطبيق: مفيش نت → من التخزين فورًا. فيه نت → نجرّب بسرعة (عشان التحديثات توصل) ولو بطيء أو فشل نفتح من التخزين
async function handleNavigate(request) {
  const cache = await caches.open(CACHE);
  if (offlineNow()) {
    const cachedNow = await shellFromCache();
    if (cachedNow) return cachedNow;
  }
  const network = fetch(request).then(async (res) => {
    if (res && res.ok) { try { await cache.put('./', await cleanCopy(res.clone())); } catch (e) {} }
    return res;
  });
  network.catch(() => {});
  const timeout = new Promise((resolve) => setTimeout(() => resolve(null), 2500));
  try {
    const first = await Promise.race([network, timeout]);
    if (first && first.ok) return first;
    const cached = await shellFromCache();
    if (cached) return cached;
    return (await network) || OFFLINE_FALLBACK();
  } catch (e) {
    const cached = await shellFromCache();
    return cached || OFFLINE_FALLBACK();
  }
}

// باقي الملفات: من التخزين فورًا وتتحدّث في الخلفية
async function staleWhileRevalidate(request, exact) {
  const cache = await caches.open(CACHE);
  // 8403: الخطوط (fonts.googleapis.com/css2?family=...) بتختلف بالـ query فقط، فلازم المطابقة تبقى كاملة، وإلا أي خط بيرجّع CSS الخط الأول المحفوظ (Tajawal)
  const cached = await cache.match(request, { ignoreSearch: !exact });
  const fetching = fetch(request).then(async (res) => {
    if (res && (res.ok || res.type === 'opaque')) { try { await cache.put(request, res.clone()); } catch (e) {} }
    return res;
  }).catch(() => null);
  if (cached) { return cached; }
  if (offlineNow()) return new Response('', { status: 504 });
  const waited = await Promise.race([fetching, new Promise((resolve) => setTimeout(() => resolve(null), NET_WAIT_MS))]);
  return waited || new Response('', { status: 504 });
}

/* 8607: استقبال ملفات المشاركة (Web Share Target) للخزنة */
async function handleShare(req) {
  try {
    const fd = await req.formData();
    const cache = await caches.open('am-share');
    for (const k of await cache.keys()) await cache.delete(k);
    let n = 0;
    for (const f of fd.getAll('files')) {
      if (!f || typeof f === 'string') continue;
      await cache.put('/share/' + (n++), new Response(f, { headers: { 'content-type': f.type || 'application/octet-stream', 'x-name': encodeURIComponent(f.name || ('ملف' + n)) } }));
    }
  } catch (e) {}
  return Response.redirect('./?vshare=1', 303);
}
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method === 'POST' && new URL(req.url).searchParams.has('vshare')) { event.respondWith(handleShare(req)); return; }
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === self.location.origin) {
    if (req.mode === 'navigate') { event.respondWith(handleNavigate(req)); return; }
    // طلب فحص النسخة الجديدة (index.html?_=رقم) لازم يروح للنت مباشرة: لو رجّعناله النسخة المخزّنة مش هيشوف أي تحديث، ولو خزّناه الكاش هيكبر مع كل فتحة
    if (url.searchParams.has('_')) return;
    event.respondWith(staleWhileRevalidate(req, url.searchParams.has('v')));
    return;
  }
  if (CACHEABLE_HOSTS.indexOf(url.hostname) > -1) { event.respondWith(staleWhileRevalidate(req, true)); }
});

self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
  const d = event.data;
  if (d && d.type === 'AM_QN') event.waitUntil(qnSet(d.on ? d.n : null));   // حفظ/مسح إعداد الإشعار الثابت
});

/* 8331: إشعار «الإضافة السريعة» الثابت: أزراره (مصروف جديد / دفع زكاة) بتفتح التطبيق على الصفحة المطلوبة */
const QN_TAG = 'am-quick', QN_CACHE = 'am-flags';
async function qnGet() {
  try { const c = await caches.open(QN_CACHE), r = await c.match('qn'); return r ? await r.json() : null; } catch (e) { return null; }
}
async function qnSet(n) {
  try { const c = await caches.open(QN_CACHE); if (n) await c.put('qn', new Response(JSON.stringify(n))); else await c.delete('qn'); } catch (e) {}
}
async function qnShow() {
  const n = await qnGet();
  if (n && n.title) { try { await self.registration.showNotification(n.title, n.opts || {}); } catch (e) {} }
}
self.addEventListener('notificationclick', (event) => {
  const n = event.notification, isQn = n.tag === QN_TAG;
  let act = event.action || '';
  if (!act && isQn && n.data && n.data.bodyAct) act = n.data.bodyAct;
  if (act !== 'exp' && act !== 'zk') act = '';
  if (!isQn) n.close();
  event.waitUntil((async () => {
    const list = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    let done = false;
    for (const c of list) {
      if ('focus' in c) { try { await c.focus(); } catch (e) {} if (act) { try { c.postMessage({ type: 'AM_ACT', a: act }); } catch (e) {} } done = true; break; }
    }
    if (!done && self.clients.openWindow) { try { await self.clients.openWindow(act ? './?a=' + act : './'); } catch (e) {} }
    if (isQn) { n.close(); await qnShow(); }   // الإشعار الثابت يرجع يظهر بعد الضغط عليه
  })());
});
self.addEventListener('notificationclose', (event) => {
  if (event.notification.tag === QN_TAG) event.waitUntil(qnShow());   // لو اتشال بالسحب يرجع تاني (طول ما الخاصية شغالة)
});

// إشعارات السيرفر (FCM) حتى والتطبيق مقفول. لو التطبيق مفتوح قدامك بنسيبه هو اللي ينبّه.
self.addEventListener('push', (event) => {
  let p = {};
  try { p = event.data ? event.data.json() : {}; } catch (e) { try { p = { data: { body: event.data.text() } }; } catch (e2) {} }
  const d = (p && p.data) || p || {};
  const title = d.title || (p.notification && p.notification.title) || 'أموالي AtoZ';
  const body = d.body || (p.notification && p.notification.body) || '';
  if (!body) return;
  event.waitUntil((async () => {
    const list = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    if (list.some((c) => c.visibilityState === 'visible' && c.focused)) return;
    await self.registration.showNotification(title, { body, icon: 'icon-192.png', badge: 'icon-192.png', tag: d.tag || d.id || 'push', lang: 'ar', dir: 'rtl', vibrate: [200, 100, 200] });
  })());
});

// لو المتصفح جدّد/غيّر اشتراك الإشعارات، نفتح التطبيق يجدد التصريح تلقائي أول ما يتفتح
self.addEventListener('pushsubscriptionchange', (event) => {
  event.waitUntil((async () => {
    const list = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    list.forEach((c) => { try { c.postMessage({ type: 'PUSH_RENEW' }); } catch (e) {} });
  })());
});
