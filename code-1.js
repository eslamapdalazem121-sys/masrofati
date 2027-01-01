const SYNC_ENABLED = false; // النسخة العامة للمشاركة بتخليها false (من غير مزامنة حساب)
const MONTHS = ["يناير","فبراير","مارس","أبريل","مايو","يونيو","يوليو","أغسطس","سبتمبر","أكتوبر","نوفمبر","ديسمبر"];
let data = {};
let currentMonth = null;
let currentYear = null;

// ===== إعدادات المظهر (ثيم/لون/خط/حجم) =====
const ACCENTS = {
  green:  {accent:'#16a870', dark:'#0e8c5c', soft:'#e5f7ef'},
  blue:   {accent:'#2f80ed', dark:'#1f5fc4', soft:'#e6f0fd'},
  purple: {accent:'#7c4dff', dark:'#5e35d6', soft:'#efe8ff'},
  orange: {accent:'#f2994a', dark:'#d67a28', soft:'#fdedd9'},
  pink:   {accent:'#ff6d8b', dark:'#e14f6e', soft:'#ffe4ea'},
  teal:   {accent:'#0d9488', dark:'#0a7469', soft:'#dcfbf6'},
  red:    {accent:'#e5484d', dark:'#c53338', soft:'#fde4e4'},
  indigo: {accent:'#4f46e5', dark:'#3c34c9', soft:'#e6e4fd'},
  yellow: {accent:'#eab308', dark:'#c1930a', soft:'#fef7d9'},
  slate:  {accent:'#64748b', dark:'#4c586b', soft:'#e6e9ee'}
};
const BRIGHTNESS_MIN = -40, BRIGHTNESS_MAX = 40;
const OLD_ZOOM_MAP = {small:0.92, medium:1, large:1.14};
const FONT_SCALE_MIN = 0.85, FONT_SCALE_MAX = 1.5;
const DEFAULT_CARD_COLORS = {
  income:'#e5f7ef', expense:'#e0e7ff', deficit:'#fdeaea', excluded:'#fff3d6',
  annualTotal:'#16a870', annualDeficit:'#ef4b4b',
  zakat:'#f5c542', genIncome:'#12b27a', genDeficit:'#dc2626',
  iconIncome:'#ffffff', iconExpense:'#ffffff',
  months:['#E0E7FF','#FCE7F3','#D1FAE5','#FEF3C7','#DBEAFE','#FFEDD5','#EDE9FE','#CFFAFE','#FBCFE8','#E0F2FE','#FED7AA','#A7F3D0']
};
function shade(hex, percent){
  hex = (hex||'#888888').replace('#','');
  if(hex.length===3) hex = hex.split('').map(c=>c+c).join('');
  const num = parseInt(hex,16);
  let r = (num>>16)&0xFF, g=(num>>8)&0xFF, b=num&0xFF;
  r = Math.min(255,Math.max(0, Math.round(r + 2.55*percent)));
  g = Math.min(255,Math.max(0, Math.round(g + 2.55*percent)));
  b = Math.min(255,Math.max(0, Math.round(b + 2.55*percent)));
  return '#' + [r,g,b].map(v=>v.toString(16).padStart(2,'0')).join('');
}
var DIGITS_MODE = 'ar';
function dateLocale(){ return DIGITS_MODE === 'en' ? 'ar-EG-u-nu-latn' : 'ar-EG'; }
var FONT_LIST = ['Tajawal','Cairo','Almarai','Changa','El Messiri','Noto Kufi Arabic','Noto Naskh Arabic','Amiri','Reem Kufi','IBM Plex Sans Arabic','Readex Pro','Mada'];
var _fontsAsked = {Tajawal:1, Cairo:1, Almarai:1};
function fontCss(name){
  if(name === 'system') return 'system-ui,-apple-system,"Segoe UI",Tahoma';
  if(FONT_LIST.indexOf(name) < 0) name = 'Tajawal';
  return '"' + name + '","Tajawal","Cairo"';
}
function ensureFont(name){
  if(!name || name === 'system' || _fontsAsked[name] || FONT_LIST.indexOf(name) < 0) return;
  _fontsAsked[name] = 1;
  var fam = encodeURIComponent(name).replace(/%20/g,'+');
  function add(url, fallback){
    try{
      var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = url;
      l.onload = function(){ try{ document.fonts.load('400 16px "' + name + '"'); document.fonts.load('700 16px "' + name + '"'); }catch(e){} };
      l.onerror = function(){
        try{ l.remove(); }catch(e){}
        if(fallback){ add(fallback, null); }
        else { _fontsAsked[name] = 0; try{ showToast('الخط ده محتاج إنترنت أول مرة بس', false); }catch(e){} }
      };
      document.head.appendChild(l);
    }catch(e){}
  }
  add('https://fonts.googleapis.com/css2?family=' + fam + ':wght@400;700&display=swap', 'https://fonts.googleapis.com/css2?family=' + fam + '&display=swap');
}
let settings = {
  digits:'ar', notify:false, nf:{}, nfTone:'chime', nfVol:80, nfVibe:true, nfLead:2, theme:'auto', accent:'green', font:'Tajawal', fontScale:1, brightness:0, depth:'strong', clickOn:true, clickVol:85, clickType:'click', introOn:true, introVol:80, introSound:'coins', capIcon:'bag', capIconSize:100, capCardBox:false, moneyIcon:'cash', goldIcon:'pound', csIconSize:100, cmIcon:'cash', cmIconSize:100, cmCardStyle:'violet', capSubBox:false, capSubStyle:'glass', zakIcon:'mosque', zakIconSize:100, msIcon:'cash', msIconSize:100, msCardBox:false, clk24:false, clkSec:true, clkMini:'right', clkHome:true, yiIcon:'growth', yiIconSize:100, wkIcon:'briefcase', wkIconSize:100, vaultIcon:'vsafe', vaultIconSize:100, homeCols:1,
  colors: Object.assign({}, DEFAULT_CARD_COLORS, {months: DEFAULT_CARD_COLORS.months.slice()})
};
let _draftSettings = null;
var ZIG_STYLES = ['smooth','zig','step','bars','area','lollipop','dots','gauge','market','tview','invest','dual','off'], ZIG_PERIODS = ['live','day','week','month','quarter','half','year'];
function zigStyleOf(card){
  try{ var z = (_draftSettings || settings).zig || {}, v = z[card]; return ZIG_STYLES.indexOf(v) >= 0 ? v : ((card === 'avg' || card === 'gdual') ? 'market' : 'smooth'); }catch(e){ return 'smooth'; }
}
function zigPeriodOf(card){
  try{ var z = (_draftSettings || settings).zigP || {}, v = z[card]; return ZIG_PERIODS.indexOf(v) >= 0 ? v : (card === 'gdual' ? 'live' : 'day'); }catch(e){ return 'day'; }
}
function zigSetPeriod(card, per){
  if(!_draftSettings) _draftSettings = cloneSettings(settings);
  _draftSettings.zigP = Object.assign({}, _draftSettings.zigP || {}); _draftSettings.zigP[card] = per;
  try{ zigSettingsUI(); }catch(e){}
  try{ zigRefresh(); }catch(e){}
  try{ autoSaveSettings(); }catch(e){}
}
function zigSetStyle(card, style){
  if(!_draftSettings) _draftSettings = cloneSettings(settings);
  _draftSettings.zig = Object.assign({}, _draftSettings.zig || {}); _draftSettings.zig[card] = style;
  try{ zigSettingsUI(); }catch(e){}
  try{ zigRefresh(); }catch(e){}
  try{ autoSaveSettings(); }catch(e){}
}
function zigSettingsUI(){
  ['total','money','gold','goldpage','avg'].forEach(function(c){ var box = document.getElementById('optZig_' + c); if(!box) return; var cur = zigStyleOf(c);
    Array.from(box.children).forEach(function(el){ el.classList.toggle('active', el.dataset.val === cur); });
    var pb = document.getElementById('optZigP_' + c), pc = zigPeriodOf(c); if(pb) Array.from(pb.children).forEach(function(el){ el.classList.toggle('active', el.dataset.val === pc); }); });
}

function loadSettings(){
  try{
    const raw = localStorage.getItem('budget_settings_v1');
    if(raw){
      const parsed = JSON.parse(raw);
      // توافق مع الإصدار القديم اللي كان فيه "size" بدل "fontScale"
      if(parsed.size && !parsed.fontScale) parsed.fontScale = OLD_ZOOM_MAP[parsed.size] || 1;
      delete parsed.size;
      // توافق مع نظام الإضاءة القديم (كان مضاعِف عشري 0.3-2.2 بدل نسبة مئوية صحيحة)
      if(typeof parsed.brightness === 'number' && !Number.isInteger(parsed.brightness)){
        parsed.brightness = 0;
      }
      if(parsed.colors && !parsed.colors.expense) parsed.colors.expense = DEFAULT_CARD_COLORS.expense;
      settings = Object.assign({}, settings, parsed);
    }
  }catch(e){}
  applySettings(settings);
}

// مستويات عمق الـ3D: سُمك الحافة + ارتفاع الظل + قوة اللمعة
const DEPTH_LEVELS = {
  soft:   {thick:2, lift:6,  gloss:0.55},
  mid:    {thick:4, lift:11, gloss:0.85},
  strong: {thick:6, lift:16, gloss:1}
};
function applySettings(s){
  if(s === _draftSettings) autoSaveSettings();   // أي تغيير في الإعدادات بيتحفظ لوحده
  try{ capIcoApply(s); }catch(e){}
  try{ zakIcoApply(s); }catch(e){}
  try{ donIcoApply(s); }catch(e){}
  try{ msIcoApply(s); }catch(e){}
  try{ yiIcoApply(s); }catch(e){}
  try{ wkIcoApply(s); }catch(e){}
  try{ vaultIcoApply(s); }catch(e){}
  try{ homeColsApply(s); }catch(e){}
  const root = document.documentElement;
  const newMode = s.digits === 'en' ? 'en' : 'ar';
  if(newMode !== DIGITS_MODE){ DIGITS_MODE = newMode; setTimeout(refreshDigitsView, 0); try{ if(window.clkRender) clkRender(s); }catch(e){} }
  soundCfg = soundCfgFromSettings(s);
  const depth = DEPTH_LEVELS[s.depth] || DEPTH_LEVELS.strong;
  root.style.setProperty('--thick', depth.thick + 'px');
  root.style.setProperty('--lift', depth.lift + 'px');
  root.style.setProperty('--gloss-op', String(depth.gloss));
  if(s.theme === 'light') root.setAttribute('data-theme','light');
  else if(s.theme === 'dark') root.setAttribute('data-theme','dark');
  else root.removeAttribute('data-theme');

  const a = ACCENTS[s.accent] || ACCENTS.green;
  root.style.setProperty('--accent', a.accent);
  root.style.setProperty('--accent-dark', a.dark);
  root.style.setProperty('--accent-soft', a.soft);

  root.style.setProperty('--app-font', fontCss(s.font)); try{ ensureFont(s.font); }catch(e){}
  { const fp = document.getElementById('fontPrev'); if(fp) fp.style.fontFamily = fontCss(s.font); }

  const c = Object.assign({}, DEFAULT_CARD_COLORS, s.colors||{});
  const off = Number(s.brightness) || 0; // نسبة مئوية من -40 إلى +40

  const incomeBg = shade(c.income, off);
  root.style.setProperty('--c-income', incomeBg);
  root.style.setProperty('--c-income-txt', shade(incomeBg,-55));
  root.style.setProperty('--c-icon-income', c.iconIncome || '#ffffff');

  const expenseBg = shade(c.expense, off);
  root.style.setProperty('--c-expense', expenseBg);
  root.style.setProperty('--c-expense-txt', shade(expenseBg,-55));
  root.style.setProperty('--c-icon-expense', c.iconExpense || '#ffffff');

  const deficitBg = shade(c.deficit, off);
  root.style.setProperty('--c-deficit', deficitBg);
  root.style.setProperty('--c-deficit-txt', shade(deficitBg,-62));

  const excludedBg = shade(c.excluded, off);
  root.style.setProperty('--c-excluded', excludedBg);
  root.style.setProperty('--c-excluded-txt', shade(excludedBg,-62));

  const annualTotalBg = shade(c.annualTotal, off);
  root.style.setProperty('--c-annual-total', annualTotalBg);
  root.style.setProperty('--c-annual-total2', shade(annualTotalBg,-18));

  const annualDeficitBg = shade(c.annualDeficit, off);
  root.style.setProperty('--c-annual-deficit', annualDeficitBg);
  root.style.setProperty('--c-annual-deficit2', shade(annualDeficitBg,-18));

  [['zk','zakat'],['gi','genIncome'],['gd','genDeficit']].forEach(([pf,key])=>{
    const b = shade(c[key], off);
    root.style.setProperty('--'+pf+'-l', shade(b,60)); root.style.setProperty('--'+pf+'-b', b);
    root.style.setProperty('--'+pf+'-d', shade(b,-22)); root.style.setProperty('--'+pf+'-h', shade(b,30));
    root.style.setProperty('--'+pf+'-e', shade(b,-45)); root.style.setProperty('--'+pf+'-t', shade(b,-75));
  });
  (c.months||[]).forEach((mc,idx)=> root.style.setProperty('--c-month-'+idx, shade(mc, off)));

  // تكبير/تصغير الخط والأيقونات فقط (من غير ما نكبّر الشاشة كلها)
  const fsv = String(s.fontScale || 1);
  root.style.zoom = '';
  root.style.setProperty('--fs', fsv);
  root.style.setProperty('--fs-app', fsv);
  const isDark = s.theme === 'dark' || (s.theme !== 'light' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
  const baseBg   = isDark ? '#0f1115' : '#eef1f6';
  const baseBg2  = isDark ? '#14171c' : '#e6ebf3';
  const baseCard = isDark ? '#21427f' : '#ffffff';
  root.style.setProperty('--bg', shade(baseBg, Math.round(off*0.3)));
  root.style.setProperty('--bg2', shade(baseBg2, Math.round(off*0.3)));
  root.style.setProperty('--card', shade(baseCard, Math.round(off*0.3)));
  const itg = document.getElementById('introOnToggle'); if(itg) itg.checked = s.introOn !== false;
  const ivv = (typeof s.introVol === 'number' && isFinite(s.introVol)) ? s.introVol : 80;
  const ivEl = document.getElementById('introVol'); if(ivEl) ivEl.value = ivv;
  const ivl = document.getElementById('introVolLabel'); if(ivl) ivl.textContent = ivv + '%';
  const label = document.getElementById('fontScaleLabel');
  if(label) label.textContent = Math.round((s.fontScale||1)*100) + '%';
  const bLabel = document.getElementById('brightnessLabel');
  if(bLabel) bLabel.textContent = (off>0?'+':'') + off + '%';
}

function refreshDigitsView(){
  try{
    document.querySelectorAll('[id]').forEach(el=>{ el._numTarget = undefined; el._numCur = undefined; });
    if(typeof data === 'undefined' || !data || !data[currentYear]) return;
    if(currentMonth === null || currentMonth === undefined) renderMonths(); else renderDetail();
  }catch(e){}
}
function refreshSettingsUI(s){
  try{ zigSettingsUI(); }catch(e){}
  const nc = document.getElementById('notifyChk'); if(nc) nc.checked = !!s.notify;
  try{ nfRender(s); }catch(e){}
  try{ capIcoRender(s); }catch(e){}
  try{ zakIcoRender(s); }catch(e){}
  try{ donIcoRender(s); }catch(e){}
  try{ msIcoRender(s); }catch(e){}
  try{ clkRender(s); }catch(e){}
  try{ yiIcoRender(s); }catch(e){}
  try{ wkIcoRender(s); }catch(e){}
  try{ vaultIcoRender(s); }catch(e){}
  try{ fabSettingsUI(s); }catch(e){}
  try{ homeColsApply(s); }catch(e){}
  ['theme','accent','font','depth','digits','clickType','introSound'].forEach(key=>{
    const containerId = 'opt' + key.charAt(0).toUpperCase() + key.slice(1);
    const container = document.getElementById(containerId);
    if(!container) return;
    Array.from(container.children).forEach(el=>{
      el.classList.toggle('active', el.dataset.val === s[key]);
    });
  });
  const clickToggle = document.getElementById('clickOnToggle');
  if(clickToggle) clickToggle.checked = s.clickOn !== false;
  const clickVolEl = document.getElementById('clickVol');
  const clickVolVal = soundCfgFromSettings(s).vol;
  if(clickVolEl) clickVolEl.value = clickVolVal;
  const clickVolLabel = document.getElementById('clickVolLabel');
  if(clickVolLabel) clickVolLabel.textContent = clickVolVal + '%';
  const label = document.getElementById('fontScaleLabel');
  if(label) label.textContent = Math.round((s.fontScale||1)*100) + '%';
  const bLabel = document.getElementById('brightnessLabel');
  if(bLabel){ const off = Number(s.brightness)||0; bLabel.textContent = (off>0?'+':'') + off + '%'; }

  const c = Object.assign({}, DEFAULT_CARD_COLORS, s.colors||{});
  ['income','expense','iconIncome','iconExpense','deficit','excluded','annualTotal','annualDeficit','zakat','genIncome','genDeficit'].forEach(key=>{
    const inp = document.getElementById('cc-'+key);
    if(inp) inp.value = c[key];
  });
  const monthGrid = document.getElementById('monthColorGrid');
  if(monthGrid){
    const months = c.months || DEFAULT_CARD_COLORS.months;
    monthGrid.innerHTML = months.map((mc,idx)=>
      `<input type="color" class="month-color-swatch" value="${mc}" onchange="previewMonthColor(${idx}, this.value)">`
    ).join('');
  }
}

function previewCardColor(key, value){
  if(!_draftSettings) _draftSettings = cloneSettings(settings);
  _draftSettings.colors[key] = value;
  applySettings(_draftSettings);
}
function previewMonthColor(idx, value){
  if(!_draftSettings) _draftSettings = cloneSettings(settings);
  _draftSettings.colors.months[idx] = value;
  applySettings(_draftSettings);
}
function resetCardColors(){
  if(!_draftSettings) _draftSettings = cloneSettings(settings);
  _draftSettings.colors = Object.assign({}, DEFAULT_CARD_COLORS, {months: DEFAULT_CARD_COLORS.months.slice()});
  applySettings(_draftSettings);
  refreshSettingsUI(_draftSettings);
  showToast('تم الرجوع لألوان البطاقات الافتراضية', true);
}

function cloneSettings(s){
  const months = (s.colors && s.colors.months) ? s.colors.months.slice() : DEFAULT_CARD_COLORS.months.slice();
  return Object.assign({}, s, { zig: Object.assign({}, s.zig || {}), zigP: Object.assign({}, s.zigP || {}) }, { colors: Object.assign({}, DEFAULT_CARD_COLORS, s.colors||{}, {months}) });
}

function adjustFontScale(delta){
  if(!_draftSettings) _draftSettings = cloneSettings(settings);
  let v = (_draftSettings.fontScale || 1) + delta;
  v = Math.round(Math.min(FONT_SCALE_MAX, Math.max(FONT_SCALE_MIN, v)) * 100) / 100;
  _draftSettings.fontScale = v;
  applySettings(_draftSettings);
}

function adjustBrightness(delta){
  if(!_draftSettings) _draftSettings = cloneSettings(settings);
  let v = (Number(_draftSettings.brightness) || 0) + delta;
  v = Math.round(Math.min(BRIGHTNESS_MAX, Math.max(BRIGHTNESS_MIN, v)));
  _draftSettings.brightness = v;
  applySettings(_draftSettings);
}

function setColorsSection(open){
  const body = document.getElementById('colorsSectionBody');
  const chevron = document.getElementById('colorsSectionChevron');
  if(!body || !chevron) return;
  body.style.display = open ? 'block' : 'none';
  setBadgeState(chevron, !!open);
}
function toggleColorsSection(){
  const body = document.getElementById('colorsSectionBody');
  setColorsSection(body.style.display === 'none');
}
const APP_LINK = 'https://eslamapdalazem121-sys.github.io/masrofati/';
const PUBLIC_LINK = 'https://eslamapdalazem121-sys.github.io/masrofati/';
const SHORT_LINKS_KEY = 'budget_short_links_v1';
function readShortLinks(){
  try{
    const o = JSON.parse(localStorage.getItem(SHORT_LINKS_KEY) || '{}');
    return (o && typeof o === 'object') ? o : {};
  }catch(e){ return {}; }
}
function getShortLink(which){
  const v = readShortLinks()[which === 'public' ? 'public' : 'private'];
  return (typeof v === 'string' && /^https?:\/\/\S+$/i.test(v)) ? v : '';
}
function saveShortLink(which){
  const key = which === 'public' ? 'public' : 'private';
  const input = document.getElementById(key === 'public' ? 'shortLinkPublic' : 'shortLinkPrivate');
  if(!input) return;
  const v = input.value.trim();
  const all = readShortLinks();
  if(v && !/^https?:\/\/\S+$/i.test(v)){
    showToast('الرابط المختصر لازم يبدأ بـ https://', false);
    input.value = all[key] || '';
    return;
  }
  if(v) all[key] = v; else delete all[key];
  try{ localStorage.setItem(SHORT_LINKS_KEY, JSON.stringify(all)); }catch(e){}
  buildShareButtons();
  showToast(v ? 'تم حفظ الرابط المختصر — هيتستخدم في المشاركة والنسخ' : 'تم مسح الرابط المختصر', true);
}
function linkFor(which){
  const sl = getShortLink(which);
  if(sl) return sl;
  try{
    if(window.top === window && /^https?:/.test(location.protocol)){
      return location.href.split('#')[0].split('?')[0];
    }
  }catch(e){}
  return which === 'public' ? PUBLIC_LINK : APP_LINK;
}
function msgFor(which){ return which === 'public' ? 'جرّب تطبيق أموالي AtoZ:' : 'رابط تطبيق أموالي AtoZ:'; }
function buildShareButtons(){
  const privInput = document.getElementById('appLinkInput');
  if(privInput) privInput.value = linkFor('private');
  const pubInput = document.getElementById('publicLinkInput');
  if(pubInput) pubInput.value = linkFor('public');
  const shortPriv = document.getElementById('shortLinkPrivate');
  if(shortPriv) shortPriv.value = getShortLink('private');
  const shortPub = document.getElementById('shortLinkPublic');
  if(shortPub) shortPub.value = getShortLink('public');
  const pubSection = document.getElementById('publicShareSection');
  if(pubSection) pubSection.style.display = linkFor('public') ? 'block' : 'none';
}
function copyLinkSilently(link){
  try{ if(navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(link).catch(()=>{}); }catch(e){}
}
function isTopLevelWeb(){ try{ return window.top === window && /^https?:/.test(location.protocol); }catch(e){ return false; } }
async function shareAppLink(which){
  which = which || 'private';
  const link = linkFor(which), msg = msgFor(which);
  copyLinkSilently(link); // نسخة احتياطية في الحافظة
  // 1) قائمة مشاركة الجهاز (كل التطبيقات)
  try{
    if(navigator.share){
      await navigator.share({ title:'مصروفاتي المنزلية', text: msg, url: link });
      return;
    }
  }catch(e){
    if(e && e.name === 'AbortError') return; // المستخدم لغى المشاركة
  }
  // 2) جوه Claude المتصفح بيمنع قائمة المشاركة: نفتح النسخة اللي على الإنترنت في كروم وهناك بتشتغل المشاركة
  if(!isTopLevelWeb()){
    try{
      const w = window.open(link.split('#')[0] + '#share', '_blank');
      if(w){ showToast('بنفتحلك التطبيق في المتصفح — دوس «مشاركة» هناك', true); return; }
    }catch(e){}
  }
  // 3) آخر حل: نسخ الرابط
  copyAppLink(which, 'تم نسخ الرابط — الصقه في أي تطبيق عايز تبعته منه');
}
function showShareHandoff(){
  if(document.getElementById('shareHandoff')) return;
  const o = document.createElement('div');
  o.className = 'modal-overlay open'; o.id = 'shareHandoff';
  o.innerHTML = '<div class="modal-box"><h3>📤 مشاركة التطبيق</h3><p style="text-align:center; font-size:14px; line-height:1.7;">دوس على الزرار علشان تفتح قايمة المشاركة وتبعت الرابط لأي تطبيق.</p><div class="modal-actions"><button class="btn-cancel" id="shHoCancel">إغلاق</button><button class="btn-save" id="shHoGo">📤 مشاركة</button></div></div>';
  document.body.appendChild(o);
  const close = ()=>{ o.remove(); try{ history.replaceState(null, '', location.pathname + location.search); }catch(e){} };
  document.getElementById('shHoCancel').onclick = close;
  document.getElementById('shHoGo').onclick = async ()=>{ await shareAppLink('public'); close(); };
}
if(location.hash === '#share'){ window.addEventListener('load', ()=> setTimeout(showShareHandoff, 700)); }
async function copyAppLink(which, msg){
  which = which || 'private';
  const okMsg = (typeof msg === 'string' && msg) ? msg : 'تم نسخ الرابط';
  try{
    await navigator.clipboard.writeText(linkFor(which));
    showToast(okMsg, true);
    return;
  }catch(e){}
  const input = document.getElementById(which === 'public' ? 'publicLinkInput' : 'appLinkInput');
  input.focus(); input.select(); input.setSelectionRange(0, input.value.length);
  let ok = false;
  try{ ok = document.execCommand('copy'); }catch(e){}
  showToast(ok ? okMsg : 'الرابط متحدد — انسخه يدويًا', ok);
}
let _scrollYBeforeSettings = 0;
function openSettings(){
  try{ FONT_LIST.forEach(ensureFont); }catch(e){}
  if(typeof updateCloudUI === 'function') updateCloudUI();
  updateVersionUI();
  updateInstallUI();
  updateOfflineStatus();
  updateBackupSummary();
  setColorsSection(false); // قسم الألوان يفتح مقفول كل مرة
  buildShareButtons();
  _draftSettings = cloneSettings(settings);
  refreshSettingsUI(_draftSettings);
  refreshLockSettingsUI();
  _scrollYBeforeSettings = window.scrollY || 0;
  document.body.classList.add('scroll-locked');
  document.body.style.top = (-_scrollYBeforeSettings) + 'px';
  document.getElementById('settingsOverlay').classList.add('open');
}
function closeSettingsModal(){
  document.getElementById('settingsOverlay').classList.remove('open');
  document.body.classList.remove('scroll-locked');
  document.body.style.top = '';
  window.scrollTo(0, _scrollYBeforeSettings);
}
function previewSetting(key, val){
  if(!_draftSettings) _draftSettings = cloneSettings(settings);
  _draftSettings[key] = val;
  applySettings(_draftSettings);
  refreshSettingsUI(_draftSettings);
}
var _asT = null;
function commitSettings(){
  clearTimeout(_asT);
  if(!_draftSettings) return;
  settings = cloneSettings(_draftSettings);
  try{ localStorage.setItem('budget_settings_v1', JSON.stringify(settings)); }catch(e){}
}
function autoSaveSettings(){
  clearTimeout(_asT);
  _asT = setTimeout(function(){
    commitSettings();
    var el = document.getElementById('setSaved');
    if(el){ el.textContent = '✅ اتحفظ'; el.classList.add('on'); clearTimeout(window._ssT); window._ssT = setTimeout(function(){ el.textContent = '✅ أي تغيير بتعمله بيتحفظ تلقائيًا'; el.classList.remove('on'); }, 1600); }
  }, 250);
}
function saveSettings(){
  commitSettings();
  applySettings(settings);
  closeSettingsModal();
  showToast('تم حفظ الإعدادات', true);
}
function cancelSettings(){   // قفل الإعدادات (✕) مابقاش بيتجاهل التغييرات: كلها اتحفظت
  commitSettings();
  applySettings(settings);
  closeSettingsModal();
}

function uid(){ return Date.now().toString(36) + Math.random().toString(36).slice(2,8); }

// يحول timestamp لصيغة input[type=date] (YYYY-MM-DD) بالتوقيت المحلي
function dateToInputValue(ts){
  const d = new Date(ts);
  const y = d.getFullYear();
  const m = String(d.getMonth()+1).padStart(2,'0');
  const day = String(d.getDate()).padStart(2,'0');
  return `${y}-${m}-${day}`;
}
// يحول قيمة input[type=date] (YYYY-MM-DD) لـ timestamp الساعة 12 ظهرًا (يتفادى مشاكل فروق التوقيت)
function inputValueToDate(val, fallbackTs){
  if(!val) return fallbackTs || Date.now();
  const [y,m,day] = val.split('-').map(Number);
  if(!y || !m || !day) return fallbackTs || Date.now();
  return new Date(y, m-1, day, 12, 0, 0).getTime();
}
// بيرجع true لو تاريخ المصروف المختار مختلف عن تاريخ إنشائه الفعلي (معناها اتكتب بأثر رجعي)
function isBackdated(it){
  if(!it.date || !it.createdAt) return false;
  const d1 = new Date(it.date), d2 = new Date(it.createdAt);
  return !(d1.getFullYear()===d2.getFullYear() && d1.getMonth()===d2.getMonth() && d1.getDate()===d2.getDate());
}

// ===== مجموعة أيقونات عصرية يمكن اختيارها عند إضافة مجموعة/مصروف =====
const ICON_SET = ['🛒','🍔','🚗','⛽','🏠','💡','📱','👕','💊','🎓','🎮','✈️','🎁','🐾','☕','📚','🔧','💳','🏥','🎬'];
function buildIconGrid(targetId, defaultIcon){
  return `<div class="icon-grid">` +
    ICON_SET.map(ic => `<button type="button" class="icon-opt${ic===defaultIcon?' selected':''}" data-icon="${ic}" onclick="selectIcon(this,'${targetId}')">${ic}</button>`).join('') +
    `</div><input type="hidden" id="${targetId}" value="${defaultIcon}">`;
}
function selectIcon(btn, targetId){
  const grid = btn.closest('.icon-grid');
  Array.from(grid.children).forEach(el=> el.classList.remove('selected'));
  btn.classList.add('selected');
  document.getElementById(targetId).value = btn.dataset.icon;
}

// يحوّل بنية قديمة (items بدون type) إلى بنية شجرية موحّدة: كل عنصر له id و type
// بدون فقدان أي بيانات - مجرد إعادة تسمية/تطبيع
function normalizeNode(node, isGroup){
  if(isGroup){
    if(!node.id) node.id = uid();
    node.type = 'group';
    if(!node.children){
      node.children = (node.items || []).map(it=>{
        if(!it.id) it.id = uid();
        it.type = 'expense';
        return it;
      });
      delete node.items;
    } else {
      node.children.forEach(child=>{
        normalizeNode(child, child.type === 'group');
      });
    }
  } else {
    if(!node.id) node.id = uid();
    node.type = 'expense';
  }
  return node;
}

// يتأكد إن سنة معينة عندها بنية كاملة (12 شهر) ومطبّعة، من غير ما يمسح أي بيانات موجودة
function ensureYear(y){
  if(!data[y]) data[y] = {};
  MONTHS.forEach((_,i)=>{
    if(!data[y][i]) data[y][i] = {income:0, groups:[]};
    const mon = data[y][i];
    mon.groups = (mon.groups || []).map(g=> normalizeNode(g, true));
    if(!Array.isArray(mon.incomeSources)){
      mon.incomeSources = Number(mon.income) > 0
        ? [{id: uid(), name:'دخل', amount: Number(mon.income)}]
        : [];
    }
  });
}
function totalIncome(mon){
  return (mon.incomeSources||[]).reduce((s,x)=> x.counted===false ? s : s + Number(x.amount||0), 0);
}
function incomeExcludedTotal(mon){
  return (mon.incomeSources||[]).reduce((s,x)=> x.counted===false ? s + Number(x.amount||0) : s, 0);
}
// يطبّع كل السنوات الموجودة فعليًا في data (بعد استيراد/مزامنة مثلًا)
function ensureAllYears(){
  Object.keys(data).forEach(k=>{
    const y = Number(k);
    if(!isNaN(y)) ensureYear(y);
  });
  if(currentYear && !data[currentYear]) ensureYear(currentYear);
}

function load(){
  try{
    const raw = localStorage.getItem('budget_data_v1');
    data = raw ? JSON.parse(raw) : {};
  }catch(e){ data = {}; }

  // ترحيل تلقائي من الشكل القديم (بدون سنوات: data[0..11] مباشرة) بدون فقدان أي بيانات
  if(data['0'] && typeof data['0'] === 'object' && ('groups' in data['0'] || 'income' in data['0'])){
    const migratedYear = new Date().getFullYear();
    data = { [migratedYear]: data };
  }

  const years = Object.keys(data).map(Number).filter(n=> !isNaN(n));
  let storedYear = null;
  try{ storedYear = Number(localStorage.getItem('budget_current_year')) || null; }catch(e){}
  { const ry = new Date().getFullYear(); data[ry] = data[ry] || {}; currentYear = ry; try{ localStorage.setItem('budget_current_year', String(ry)); }catch(e){} }
  ensureAllYears();
  try{ bankChgMigrate(); }catch(e){}
  try{ bankPiasterMigrate(); }catch(e){}
  try{ autoIncSync(); }catch(e){}
  try{ grpCarrySync(true); }catch(e){}
  try{ _opsSnap = opsFlat(); _opsOwner = data; }catch(e){}
}

// ===== ترحيل المجموعات: مجموعات الشهر الماضي بتتنقل للشهر الحالي والقادم (مرة واحدة لكل شهر) =====
// بتتنقل المجموعات والمجموعات الفرعية بس (فاضية من غير مصروفات). اللي اسمه موجود قبل كده ما بيتكررش،
// وبعد الترحيل الشهر بيتعلّم (grpCarried) فلو حذفت مجموعة منه ما بترجعش لوحدها، والتعديل بعد كده بإيدك.
function grpCarryClone(g, toY, toM){
  const c = {};
  Object.keys(g).forEach(function(k){
    if(k === 'children' || k === 'items' || k === 'id' || k === 'date') return;
    const v = g[k];
    c[k] = (v && typeof v === 'object') ? JSON.parse(JSON.stringify(v)) : v;
  });
  c.id = uid(); c.type = 'group';
  c.date = new Date(toY, toM, 1, 12, 0, 0).getTime();
  c.children = (g.children || []).filter(function(ch){ return ch && ch.type === 'group'; }).map(function(ch){ return grpCarryClone(ch, toY, toM); });
  return c;
}
function grpCarryMerge(srcArr, dstArr, toY, toM){
  let n = 0;
  (srcArr || []).forEach(function(g){
    if(!g || g.type !== 'group') return;
    const ex = dstArr.find(function(x){ return x && x.type === 'group' && x.name === g.name; });
    if(!ex){ dstArr.push(grpCarryClone(g, toY, toM)); n++; }
    else { if(!Array.isArray(ex.children)) ex.children = []; n += grpCarryMerge(g.children, ex.children, toY, toM); }
  });
  return n;
}
function grpCarrySync(atLoad){
  if(!data || typeof data !== 'object') return 0;
  const now = new Date(), y = now.getFullYear(), m = now.getMonth();
  const py = m === 0 ? y - 1 : y, pm = m === 0 ? 11 : m - 1;
  const ny = m === 11 ? y + 1 : y, nm = m === 11 ? 0 : m + 1;
  let changed = false, total = 0;
  [[py, pm, y, m], [y, m, ny, nm]].forEach(function(st){
    const src = data[st[0]] && data[st[0]][st[1]], dst = data[st[2]] && data[st[2]][st[3]];
    if(!src || !dst || dst.grpCarried === true) return;
    if(!Array.isArray(dst.groups)) dst.groups = [];
    total += grpCarryMerge(src.groups, dst.groups, st[2], st[3]);
    dst.grpCarried = true; changed = true;
  });
  if(!changed) return 0;
  try{ _opsSnap = opsFlat(); }catch(e){}   // الترحيل مش عملية جديدة تتسجّل في سجل العمليات
  if(atLoad){
    try{ localStorage.setItem('budget_data_v1', JSON.stringify(data)); }catch(e){}
    try{ scheduleDbPush(); }catch(e){}
  } else {
    save();
    try{ if(currentMonth !== null) renderDetail(); else renderMonths(); }catch(e){}
  }
  if(total > 0) setTimeout(function(){ try{ showToast('📁 اترحّل ' + toArabicDigits(total) + ' مجموعة من الشهر الماضي للشهر الحالي والقادم', true); }catch(e){} }, 900);
  return total;
}

function setCurrentYear(y){
  currentYear = y;
  try{ localStorage.setItem('budget_current_year', String(y)); }catch(e){}
}

function populateYearSelect(){
  yearBtnRefresh();
  const sel = document.getElementById('yearSelect');
  if(!sel) return;
  const years = Object.keys(data).map(Number).filter(n=> !isNaN(n)).sort((a,b)=> b-a);
  if(!years.includes(currentYear)) years.unshift(currentYear);
  sel.innerHTML = years.map(y=> `<option value="${y}" ${y===currentYear?'selected':''}>${y}</option>`).join('')
    + `<option value="__new__">＋ سنة جديدة</option>`;
}

function yearBtnRefresh(){ const b = document.getElementById('yearBtn'); if(b) b.textContent = String(currentYear); }
function openYearPicker(){
  const years = Object.keys(data).map(Number).filter(n=> !isNaN(n)).sort((a,b)=> b-a);
  if(!years.includes(currentYear)) years.unshift(currentYear);
  document.getElementById('yearPickGrid').innerHTML = years.map(y=> '<button type="button" class="yp-chip' + (y === currentYear ? ' sel' : '') + '" onclick="pickYear(' + y + ')">' + y + '</button>').join('')
    + '<button type="button" class="yp-chip yp-new" onclick="closeYearPicker(); openNewYear()">＋ سنة جديدة</button>';
  document.getElementById('yearPickOverlay').classList.add('open');
}
function closeYearPicker(){ document.getElementById('yearPickOverlay').classList.remove('open'); }
function pickYear(y){
  closeYearPicker();
  if(y === currentYear) return;
  if(!data[y]) ensureYear(y);
  setCurrentYear(y);
  renderMonths();
  showToast('تم التبديل لسنة ' + toArabicDigits(y), true);
}
function toArabicDigits(n){
  if(DIGITS_MODE === 'en') return String(n);
  return String(n).replace(/[0-9]/g, d=> '٠١٢٣٤٥٦٧٨٩'[d]);
}

function shiftYear(delta){
  const y = currentYear + delta;
  if(y < 2000 || y > 2200) return;
  ensureYear(y);
  setCurrentYear(y);
  save();
  renderMonths();
  showToast('السنة ' + toArabicDigits(y), true);
}

function onYearSelectChange(){
  const sel = document.getElementById('yearSelect');
  const val = sel.value;
  if(val === '__new__'){
    populateYearSelect(); // نرجّع الاختيار الظاهر للسنة الحالية لحد ما يحفظ
    openNewYear();
    return;
  }
  const y = Number(val);
  if(!data[y]) ensureYear(y);
  setCurrentYear(y);
  renderMonths();
  showToast('تم التبديل لسنة ' + toArabicDigits(y), true);
}

function openNewYear(){
  document.getElementById('newYearInput').value = currentYear + 1;
  document.getElementById('newYearOverlay').classList.add('open');
}
function closeNewYear(){
  document.getElementById('newYearOverlay').classList.remove('open');
}
function saveNewYear(){
  const y = Number(document.getElementById('newYearInput').value);
  if(!y || y < 2000 || y > 2200){
    showToast('من فضلك أدخل سنة صحيحة', false);
    return;
  }
  ensureYear(y);
  setCurrentYear(y);
  save();
  closeNewYear();
  renderMonths();
  showToast('تم إنشاء سنة ' + toArabicDigits(y), true);
}
function save(){
  try{ _mvCache = null; }catch(e){}
  try{ zpNormPays(); }catch(e){}
  try{ bankPiasterMigrate(); }catch(e){}
  try{ capSnapLive(); }catch(e){}
  try{ autoIncSync(); }catch(e){}
  try{ opsDiff(); }catch(e){ console.error('ops', e); }
  const _at = Date.now(); let _ok = true;
  try{ localStorage.setItem('budget_data_v1', JSON.stringify(data)); }
  catch(e){
    _ok = false;
    console.error('save failed', e);
    try{ window.avFreeSpace(); localStorage.setItem('budget_data_v1', JSON.stringify(data)); _ok = true; }
    catch(e2){
      try{ const l = readLocalBackups(); localStorage.removeItem('budget_backups_local_v1'); localStorage.setItem('budget_data_v1', JSON.stringify(data)); _ok = true; writeLocalBackups(l.slice(0, 1)); }
      catch(e3){ try{ showToast('⚠️ مساحة التخزين مليانة، التعديل ما اتحفظش. صدّر ملف نسخة احتياطية', false); }catch(_){} }
    }
  }
  if(_ok){ try{ localStorage.setItem('budget_data_saved_at', String(_at)); }catch(e){} }
  try{ window.msrVaultPut(_at); }catch(e){}
  scheduleDbPush();
  try{ if(typeof renderZkPlan === 'function') renderZkPlan(); }catch(e){}   // 8517: أي حفظ (صرف/إضافة زكاة من أي مكان) يحدّث قسط الزكاة الشهري لحظيًا
  if(typeof window.__onDataSaved === 'function'){ try{ window.__onDataSaved(); }catch(e){} }
}
function fmt(n){ return (Number(n)||0).toLocaleString(DIGITS_MODE === 'en' ? 'en-US' : 'ar-EG'); }

// ===== OPS LOG JS START =====
var _opsSnap = null, _opsOwner = null, _opsTab = 'day';
const OPS_T = {e:['🧾','مصروف'], g:['📁','مجموعة'], i:['💰','المصروف المنزلي'], gs:['💵','مصدر دخل عام'], go:['🔁','صرف من الدخل العام'], za:['🕌','زكاتي'], zp:['🤲','منصرف الزكاة'], zm:['🕌','زكاة المال'], cap:['💼','رأس المال'], cgp:['📁','مجموعة رأس المال']};
function opsMs(v){
  if(v === undefined || v === null || v === '') return undefined;
  if(typeof v === 'number') return v;
  const t = /^\d{4}-\d{2}-\d{2}$/.test(String(v)) ? new Date(v + 'T12:00:00').getTime() : new Date(v).getTime();
  return isNaN(t) ? undefined : t;
}
// ترتيب تنازلي: الأحدث بتاريخه فوق، ولو نفس اليوم الأحدث إدخالًا فوق
function sortDescByDate(arr, get){
  get = get || function(x){ return x && x.date; };
  return arr.map(function(x, i){ return [x, i]; }).sort(function(a, b){ return ((opsMs(get(b[0])) || 0) - (opsMs(get(a[0])) || 0)) || (b[1] - a[1]); }).map(function(z){ return z[0]; });
}
function opsFlat(){
  const f = {}, go = new Set(), skip = id => String(id).indexOf('lg') === 0 || String(id).indexOf('ai:') === 0;
  const gi = data.genIncome || {};
  Object.keys(gi).forEach(y=>{ const yo = gi[y]; if(!yo || typeof yo !== 'object') return;
    Object.keys(yo).forEach(m=>{ const r = yo[m]; if(!r || typeof r !== 'object') return;
      (r.src||[]).forEach(x=>{ if(!skip(x.id)) f['gs:'+x.id] = {t:'gs', n:x.name + (x.counted === false ? ' (غير محسوب)' : ''), a:Number(x.amount)||0, y:+y, m:+m, d:opsMs(x.date)}; });
      (r.out||[]).forEach(x=>{ go.add(String(x.id)); f['go:'+x.id] = {t:'go', n:'إلى ' + ((GI_DEST[x.dest] || GI_DEST.income).n) + (x.note ? ' — ' + x.note : '') + (x.counted === false ? ' (غير محسوب)' : ''), a:Number(x.amount)||0, y:+y, m:+m, d:opsMs(x.date)}; });
    }); });
  Object.keys(data).forEach(y=>{ if(isNaN(Number(y))) return; const yo = data[y]; if(!yo || typeof yo !== 'object') return;
    Object.keys(yo).forEach(m=>{ const mon = yo[m]; if(!mon || typeof mon !== 'object') return;
      (mon.incomeSources||[]).forEach(x=>{ f['i:'+x.id] = {t:'i', n:x.name, a:Number(x.amount)||0, y:+y, m:+m, d:opsMs(x.date)}; });
      const walk = (nodes, gn)=> (nodes||[]).forEach(n=>{
        if(n.type === 'group'){ f['g:'+n.id] = {t:'g', n:n.name, a:0, y:+y, m:+m, d:opsMs(n.date)}; walk(n.children, n.name); }
        else f['e:'+n.id] = {t:'e', n:n.name, a:Number(n.amount)||0, y:+y, m:+m, g:gn, d:opsMs(n.date)};
      });
      walk(mon.groups);
    }); });
  const z = data.zakat || {};
  Object.keys(z).forEach(y=>{ const yo = z[y]; if(!yo || typeof yo !== 'object' || 'payments' in yo) return;
    Object.keys(yo).forEach(m=>{ const o = yo[m]; if(!o || typeof o !== 'object') return;
      (o.adds||[]).forEach(x=>{ if(!skip(x.id)) f['za:'+x.id] = {t:'za', n:x.name, a:Number(x.amount)||0, y:+y, m:+m, d:opsMs(x.date)}; });
      (o.payments||[]).forEach(x=>{ f['zp:'+x.id] = {t:'zp', n:x.note || 'دفعة', a:Number(x.amount)||0, y:+y, m:+m, d:opsMs(x.date)}; });
    }); });
  const zm = data.zakatMal || {};
  Object.keys(zm).forEach(y=>{ f['zm:'+y] = {t:'zm', n:y, a:Number(zm[y])||0, y:+y, m:-1}; });
  (Array.isArray(data.capital) ? data.capital : []).forEach(x=>{ const dm = opsMs(x.date) || Date.now(), dd = new Date(dm); f['cap:'+x.id] = {t:'cap', n:x.name + (x.cat === 'gold' ? ' (ذهب' + (x.karat ? ' عيار ' + x.karat : '') + ' — ' + (x.use === 'jewel' ? 'زينة' : 'ادخار') + ')' : (x.sub === 'bank' ? ' (بنوك)' : (x.sub === 'pension' ? ' (معاش)' : ' (نقدي)'))), a:Number(x.amount)||0, y:dd.getFullYear(), m:dd.getMonth(), d:opsMs(x.date)}; });
  capGroups().forEach(g=>{ const dm = g.date || Date.now(), dd = new Date(dm); f['cgp:'+g.id] = {t:'cgp', n:g.name + (g.cat === 'gold' ? ' (ذهب)' : ' (أموال)'), a:0, y:dd.getFullYear(), m:dd.getMonth(), d:g.date}; });
  Object.keys(f).forEach(k=>{ if(/^(i|za|zp|e):/.test(k) && go.has(k.split(':')[1])) f[k].link = true; });
  return f;
}
function opsEntry(kind, n, o){
  const T = OPS_T[n.t], verb = kind === 'add' ? 'أضفت' : kind === 'edit' ? 'عدّلت' : 'حذفت';
  let txt = T[0] + ' ' + verb + ' ' + T[1] + (n.t === 'zm' ? ' ' + n.n : ' «' + n.n + '»') + (n.g ? ' في «' + n.g + '»' : '');
  if(kind === 'edit' && o && o.a !== n.a) txt += ' (' + fmt(o.a) + ' ← ' + fmt(n.a) + ')';
  if(kind === 'edit' && o && n.d && o.d !== n.d) txt += ' (نقلتها ليوم ' + new Date(n.d).toLocaleDateString(dateLocale(), {day:'numeric', month:'long'}) + ')';
  const ent = {id: uid(), t: Date.now(), y: n.y, m: n.m, k: kind, x: txt, a: n.a, c: n.t};
  if(n.t === 'e'){ ent.nm = n.n; }
  if(n.d) ent.d = n.d;
  return ent;
}
function opsDiff(){
  if(_opsOwner !== data || !_opsSnap){ _opsSnap = opsFlat(); _opsOwner = data; return; }
  const cur = opsFlat(), out = [];
  Object.keys(cur).forEach(k=>{ const n = cur[k], o = _opsSnap[k]; if(n.link) return; if(!o) out.push(opsEntry('add', n)); else if(o.n !== n.n || o.a !== n.a || o.d !== n.d) out.push(opsEntry('edit', n, o)); });
  Object.keys(_opsSnap).forEach(k=>{ const o = _opsSnap[k]; if(o.link) return; if(!cur[k]) out.push(opsEntry('del', o)); });
  _opsSnap = cur;
  if(out.length > 1){
    const seen = {}, merged = [];
    out.forEach(e=>{
      if(e.x.indexOf('📁') !== 0){ merged.push(e); return; }
      const key = e.k + '|' + e.x + '|' + (e.d || ''), f = seen[key];
      if(f){ if(!f._n){ f._n = 1; f.x += ' (لكل شهور السنة)'; } } else { seen[key] = e; merged.push(e); }
    });
    out.length = 0; Array.prototype.push.apply(out, merged);
  }
  if(!out.length) return;
  if(!Array.isArray(data.activity)) data.activity = [];
  data.activity.push.apply(data.activity, out);
  if(data.activity.length > 1500) data.activity.splice(0, data.activity.length - 1500);
  opsNotify(out);
}
function opsNotify(list){
  try{
    if(!settings.notify || !list || !list.length) return;
    if(list.length > 3){
      const cf = {m:false, s:false, l:false};
      list.forEach(e=>{ const c = nfCfg(e.c); cf.m = cf.m || c.m; cf.s = cf.s || c.s; cf.l = cf.l || c.l; });
      nfFire(cf, 'أموالي AtoZ', '📝 تمت ' + toArabicDigits(list.length) + ' عمليات', 'multi' + Date.now());
      return;
    }
    list.forEach(e=>{
      var body = e.x + (e.a ? ' — ' + fmt(e.a) : '');
      try{
        if(e.c === 'e' && e.k === 'add'){
          body = '✅ تم تسجيل «' + (e.nm || 'مصروف') + '» — ' + fmt(e.a) + ' ج';
          var now = Date.now(), sameDay = !e.d || dateToInputValue(e.d) === dateToInputValue(now);
          if(sameDay && typeof bdDayTotal === 'function') body += ' · صرفت اليوم حتى الآن ' + fmt(bdDayTotal(now)) + ' ج';
        }
      }catch(_e){}
      nfFire(nfCfg(e.c), 'أموالي AtoZ', body, e.id);
    });
  }catch(err){}
}
function showOpNotification(title, body, tag, extra){
  const opts = Object.assign({body: body, icon: 'icon-192.png', badge: 'icon-192.png', tag: 'op-' + tag, lang: 'ar', dir: 'rtl'}, extra || {});
  if('serviceWorker' in navigator){
    navigator.serviceWorker.getRegistration().then(r=>{ if(r && r.showNotification) r.showNotification(title, opts); else new Notification(title, opts); }).catch(()=>{ try{ new Notification(title, opts); }catch(e){} });
  } else { try{ new Notification(title, opts); }catch(e){} }
}
async function toggleNotifySetting(on){
  const chk = document.getElementById('notifyChk'), hint = document.getElementById('notifyHint');
  if(on){
    if(typeof Notification === 'undefined'){ chk.checked = false; showToast('الإشعارات مش متاحة هنا — استخدم التطبيق المثبّت على موبايلك', false); return; }
    let perm = Notification.permission;
    if(perm !== 'granted'){ try{ perm = await Notification.requestPermission(); }catch(e){ perm = 'denied'; } }
    if(perm !== 'granted'){ chk.checked = false; hint.textContent = 'الإذن مرفوض. فعّل الإشعارات للتطبيق من إعدادات الموبايل ثم جرّب تاني.'; return; }
    hint.textContent = 'مفعّلة ✅ — دوس «حفظ» علشان تثبت الاختيار.';
  }
  previewSetting('notify', !!on);
  if(on){ try{ nfFire({m:true, s:true, l:true}, 'أموالي AtoZ', '🔔 تم تفعيل الإشعارات', 'test' + Date.now(), true); }catch(e){} }
}
// ---- تقرير العمليات
function openOps(){ _opsTab = 'day'; opsTab('day'); document.getElementById('opsOverlay').classList.add('open'); }
function closeOps(){ document.getElementById('opsOverlay').classList.remove('open'); }
function opsFill(t, box, sumEl, dayObj, yy, mm){
  const all = Array.isArray(data.activity) ? data.activity : [], now = dayObj || new Date();
  const vy = (yy !== undefined && yy !== null) ? yy : (currentYear || now.getFullYear()), vm = (mm !== undefined && mm !== null) ? mm : ((currentMonth === null || currentMonth === undefined) ? now.getMonth() : currentMonth);
  const sameDay = d => d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate();
  const list = all.filter(e=>{ const d = new Date(e.d || e.t); return t === 'day' ? sameDay(d) : t === 'month' ? (d.getFullYear() === vy && d.getMonth() === vm) : d.getFullYear() === vy; }).sort((a,b)=> ((b.d || b.t) - (a.d || a.t)) || (b.t - a.t));
  const cnt = k => list.filter(e=> e.k === k).length;
  if(sumEl) sumEl.textContent = toArabicDigits(list.length) + ' عملية — ➕ ' + toArabicDigits(cnt('add')) + '  ✏️ ' + toArabicDigits(cnt('edit')) + '  🗑 ' + toArabicDigits(cnt('del')) + (t === 'month' ? '  (' + MONTHS[vm] + ')' : t === 'year' ? '  (' + toArabicDigits(vy) + ')' : '');
  box.innerHTML = '';
  if(!list.length){ box.innerHTML = '<div style="color:var(--muted);font-size:13px;text-align:center;padding:14px;">لا توجد عمليات</div>'; return; }
  const tm = e => { const rt = new Date(e.t), ed = new Date(e.d || e.t), same = rt.getFullYear() === ed.getFullYear() && rt.getMonth() === ed.getMonth() && rt.getDate() === ed.getDate(); return clkFmt(e.t) + (same ? '' : ' · 📝 ' + rt.toLocaleDateString(dateLocale(), {day:'numeric', month:'numeric'})); };
  const row = e=>{ const d = document.createElement('div'); d.className = 'gi-row'; d.innerHTML = '<span></span><b></b><span></span>'; d.children[0].textContent = tm(e); d.children[1].textContent = e.x; d.children[2].textContent = e.a ? fmt(e.a) : ''; return d; };
  if(t === 'day'){ list.forEach(e=> box.appendChild(row(e))); return; }
  const groups = new Map();
  list.forEach(e=>{ const d = new Date(e.d || e.t), key = t === 'month' ? d.getDate() : d.getMonth(); if(!groups.has(key)) groups.set(key, []); groups.get(key).push(e); });
  let first = true;
  groups.forEach((arr, key)=>{
    const det = document.createElement('details'); det.className = 'ops-grp'; if(t === 'month' && first) det.open = true; first = false;
    const sm = document.createElement('summary');
    sm.textContent = (t === 'month' ? '📅 ' + new Date(vy, vm, key).toLocaleDateString(dateLocale(), {weekday:'long', day:'numeric', month:'long'}) : '🗓️ ' + MONTHS[key]) + ' — ' + toArabicDigits(arr.length) + ' عملية';
    det.appendChild(sm); arr.forEach(e=> det.appendChild(row(e))); box.appendChild(det);
  });
}
function opsTab(t){
  _opsTab = t;
  document.querySelectorAll('#opsTabs button').forEach(b=> b.classList.toggle('active', b.dataset.t === t));
  opsFill(t, document.getElementById('opsList'), document.getElementById('opsSum'));
}
function openOpsDet(kind, m){
  document.getElementById('opsDetTitle').textContent = kind === 'year' ? '📜 سجل عمليات سنة ' + toArabicDigits(currentYear) : '📜 سجل عمليات ' + MONTHS[m] + ' ' + toArabicDigits(currentYear);
  opsFill(kind, document.getElementById('opsDetList'), document.getElementById('opsDetSum'), null, currentYear, m);
  document.getElementById('opsDetOverlay').classList.add('open');
}
function closeOpsDet(){ document.getElementById('opsDetOverlay').classList.remove('open'); }
function opsIn(kind){
  const m = {day:['opsListDay','opsSumDay'], month:['opsListMonth','opsSumMonth'], year:['opsListYear','opsSumYear']}[kind];
  const box = document.getElementById(m[0]); if(box) opsFill(kind, box, document.getElementById(m[1]));
}
// ===== OPS LOG JS END =====
// ===== GENERAL INCOME JS START =====
// ===== دخل عام تلقائي من «أموال»: الفوائد البنكية + المعاشات (بأسمائها، كل واحدة في موعد استحقاقها) =====
// ===== فوايد الشهادة المتضافة (intKeep) بتتحط فعليًا في رصيد الحساب الأساسي المربوط بالشهادة، كل شهر في يوم استحقاقها =====
// - من النهارده وطالع: كل فايدة بتستحق بتتحط في رصيد الحساب (وبنزوّد intSpent بنفس المبلغ عشان ماتتحسبش مرتين كفوايد متضافة).
// - الفوايد اللي استحقت قبل التفعيل بتفضل زي ما هي (متجمّعة في «فوائد»)، إلا لو اخترت وقت الحفظ «ضيفهم كلهم» (intBack = 'all').
// - لو رجّعت الفايدة للدخل العام (شلت intKeep): كل اللي اتحط في الحساب بيتخصم منه ويتشال من السجل، والحساب والإجمالي بيرجعوا زي ما كانوا.
function certIntDues(x, eod){
  const dues = [], f = bankFirstDue(x); let y = f.getFullYear(), m = f.getMonth();
  for(let i = 0; i < 1200; i++){ const due = bankDueOf(x, y, m); if(due > eod) break; if(bankActive(x, y, m)) dues.push({k: y + '-' + m, t: due.getTime(), a: cgInt(bankMonthlyAt(x, due))}); if(++m > 11){ m = 0; y++; } }
  return dues;
}
// ===== توقيت تحويل الفايدة (intKeep) شهر بشهر: x.ik = {b: القيمة قبل أول تغيير, e: [{f: شهر (سنة*12+شهر), v: true/false}]} · true = بتتضاف لرصيد الحساب، false = للدخل العام =====
function ikKey(y, m){ return y * 12 + m; }
function ikAt(x, y, m){
  const ik = x && x.ik; if(!ik || !Array.isArray(ik.e)) return !!(x && x.intKeep === true);
  const k = ikKey(y, m); let v = ik.b === true;
  for(let i = 0; i < ik.e.length; i++){ if(k >= ik.e[i].f) v = ik.e[i].v === true; else break; }
  return v;
}
function ikEver(x){ if(!x) return false; if(x.ik && Array.isArray(x.ik.e)) return x.ik.b === true || x.ik.e.some(function(e){ return e.v === true; }); return x.intKeep === true; }
function ikSync(x){   // x.intKeep = قيمة الشهر الحالي (باقي الكود بيقراها)
  if(!x || !x.ik) return false; const n = new Date(), v = ikAt(x, n.getFullYear(), n.getMonth());
  if((x.intKeep === true) === v) return false; if(v) x.intKeep = true; else delete x.intKeep; return true;
}
function ikApply(x, snap, newV, mode){
  const n = new Date(), C = ikKey(n.getFullYear(), n.getMonth());
  const oldAt = function(k){ const ik = snap.ik; if(!ik || !Array.isArray(ik.e)) return snap.keep === true; let v = ik.b === true; for(let i = 0; i < ik.e.length; i++){ if(k >= ik.e[i].f) v = ik.e[i].v === true; else break; } return v; };
  const from = mode === 'past' ? -1e9 : (mode === 'next' ? C + 1 : C);
  const newAt = function(k){ if(mode === 'only') return k === C ? newV : oldAt(k); return k >= from ? newV : oldAt(k); };
  const pts = {}; ((snap.ik && snap.ik.e) || []).forEach(function(e){ pts[e.f] = 1; }); pts[C] = 1; pts[C + 1] = 1;
  const keys = Object.keys(pts).map(Number).sort(function(a, b){ return a - b; }), b0 = newAt(-1e9), e = []; let prev = b0;
  keys.forEach(function(k){ const v = newAt(k); if(v !== prev){ e.push({f: k, v: v}); prev = v; } });
  if(!e.length){ delete x.ik; if(b0) x.intKeep = true; else delete x.intKeep; } else x.ik = {b: b0, e: e};
  ikSync(x);
  if(newV){   // الشهور اللي هتتحوّل لرصيد الحساب: نشيل علامة «سيبها زي ما هي» عشان تتضاف فعلًا
    if(x.intDepDone && typeof x.intDepDone === 'object'){
      Object.keys(x.intDepDone).forEach(function(kk){ const r = x.intDepDone[kk]; if(!(r && r.init && !(Number(r.a) > 0))) return; const q = kk.split('-'); if(q.length !== 2) return; if(ikKey(+q[0], +q[1]) >= from) delete x.intDepDone[kk]; });
    } else if(mode === 'past') x.intBack = 'all';
  }
  const mn = function(o){ return MONTHS[new Date(n.getFullYear(), n.getMonth() + o, 1).getMonth()]; };
  window._ikMsg = (newV ? 'الفايدة بتتضاف لرصيد الحساب ' : 'الفايدة بتتحوّل للدخل العام ') + (mode === 'past' ? 'من أول فايدة (الشهور الماضية كمان)' : (mode === 'only' ? 'في ' + mn(0) + ' (الشهر الحالي) فقط' : (mode === 'next' ? 'من الشهور القادمة (من ' + mn(1) + ')' : 'من ' + mn(0) + ' (الحالي) والشهور القادمة')));
}
function ikPendApply(){   // بيتنفّذ بعد ما الحفظ يغيّر العلامة (من جوه autoIncSync) — لو الحفظ ما حصلش مفيش حاجة بتتغيّر
  const p = window._ikPend; if(!p) return false;
  if(Date.now() - p.t > 20000){ window._ikPend = null; return false; }
  const x = capRaw().find(function(z){ return z && z.id === p.id; }); if(!x) return false;
  const nv = x.intKeep === true; if(nv === p.snap.keep) return false;
  window._ikPend = null; ikApply(x, p.snap, nv, p.mode); return true;
}
function certIntUndo(x, list, pred){   // يرجّع اللي اتحط في الحساب من فوايد الشهادة دي (pred: شهور معيّنة بس) — بيتكرر من غير ضرر
  let ch = false;
  const done = (x.intDepDone && typeof x.intDepDone === 'object') ? x.intDepDone : null;
  if(done){
    let back = 0;
    Object.keys(done).forEach(function(k){
      if(pred && !pred(k)) return;
      const r = done[k], a = Number(r && r.a) || 0;
      if(a > 0){ const acc = list.find(function(z){ return z && z.id === r.to; }); if(acc) acc.amount = Math.max(0, cgInt((Number(acc.amount) || 0) - a)); back += a; }
      if(pred){
        list.forEach(function(z){ if(z && Array.isArray(z.chg)){ const n0 = z.chg.length; z.chg = z.chg.filter(function(c){ return !(c && c.id === 'cd:' + x.id + ':' + k); }); if(z.chg.length !== n0) ch = true; } });
        delete done[k]; ch = true;
      }
    });
    if(!pred){
      list.forEach(function(z){ if(z && Array.isArray(z.chg)){ const n0 = z.chg.length; z.chg = z.chg.filter(function(c){ return !(c && typeof c.id === 'string' && c.id.indexOf('cd:' + x.id + ':') === 0); }); if(z.chg.length !== n0) ch = true; } });
      delete x.intDepDone; ch = true;
    }
    if(back > 0) x.intSpent = Math.max(0, cgInt((Number(x.intSpent) || 0) - back));
  }
  if(!pred && x.intBack !== undefined && x.intKeep !== true){ delete x.intBack; ch = true; }
  return ch;
}
function bankPoolRaw(x, eod){   // الفوايد المتضافة اللي لسه برّه رصيد أي حساب: من وقت تفعيل العلامة بس (اللي استحق قبل كده واتحوّل للدخل العام مش بيتحسب)
  let ex = 0;
  try{ if(x.intBack !== 'all' && x.intDepDone && typeof x.intDepDone === 'object') certIntDues(x, eod).forEach(function(d){ const r = x.intDepDone[d.k]; if(r && (r.init || r.hold) && !(Number(r.a) > 0)) ex += d.a; }); }catch(e){}   // الفايدة الملغاة (لسه منزلتش) مش محسوبة في الإجمالي لحد ما تنزّلها
  return Math.max(0, cgInt(bankIntSince(x, eod, x.ik ? function(y, m){ return ikAt(x, y, m); } : null) - ex - (Number(x.intSpent) || 0)));
}
function certDepTarget(x, list){   // الحساب الأساسي اللي فايدة البند دخلة فيه: نفسه (لو أساسي) / المربوط بيه (أو الأساسي بتاع الحساب الفرعي المربوط) / أو حساب أساسي بنفس اسم البنك / أو الحساب الأساسي الوحيد
  if(x.isAcc === true) return x;
  const ok = function(z){ return z && z.id !== x.id && z.isAcc === true && capCatOf(z) === 'money' && capSubOf(z) === 'bank'; };
  const mains = list.filter(ok);
  if(x.accId){
    const a = mains.find(function(z){ return z.id === x.accId; }); if(a) return a;
    const sb = list.find(function(z){ return z && z.id === x.accId && z.isSub === true && z.accId; });   // الشهادة مربوطة بحساب فرعي: الفايدة تروح لأساسيه
    if(sb){ const pa = mains.find(function(z){ return z.id === sb.accId; }); if(pa) return pa; }
  }
  const nm = function(v){ return String(v || '').trim().toLowerCase(); };
  const bks = [nm(x.bank)];   // الشهادة ما بتخزّنش اسم البنك لوحده: بنطلّعه من اسمها («اسم الشهادة · اسم البنك»)
  String(x.name || '').split('·').forEach(function(t){ bks.push(nm(t)); });
  for(let i = 0; i < bks.length; i++){ if(!bks[i]) continue; const f = mains.find(function(z){ return nm(z.bank) === bks[i]; }); if(f) return f; }
  return mains.length === 1 ? mains[0] : null;   // مفيش غير حساب أساسي واحد: الفايدة تروح له
}
function certPoolSync(){   // تنظيف: لو نسخة سابقة نقلت «فوايد متضافة» لرصيد حساب، بنرجّعها مكانها (بتتحسب من وقت التفعيل بس)
  let ch = false;
  try{
    const list = capRaw();
    list.forEach(function(x){
      if(!x || !x.intDepDone || typeof x.intDepDone !== 'object') return;
      Object.keys(x.intDepDone).forEach(function(k){
        if(k.indexOf('pool') !== 0) return;
        const r = x.intDepDone[k], a = Number(r && r.a) || 0, acc = list.find(function(z){ return z && z.id === (r && r.to); });
        if(acc){ acc.amount = Math.max(0, cgInt((Number(acc.amount) || 0) - a)); if(Array.isArray(acc.chg)) acc.chg = acc.chg.filter(function(c){ return !(c && c.id === 'cd:' + x.id + ':' + k); }); }
        x.intSpent = Math.max(0, cgInt((Number(x.intSpent) || 0) - a)); delete x.intDepDone[k]; ch = true;
      });
    });
  }catch(e){ console.error('certPoolSync', e); }
  return ch;
}
function certIntDepositSync(){
  let ch = false;
  try{
    capRaw().forEach(function(z){ if(z && Array.isArray(z.chg)) z.chg.forEach(function(c){ if(c && c.dep === true && typeof c.id === 'string' && c.id.indexOf('cd:') === 0 && Number(c.e) > Number(c.t)){ c.e = Number(c.t); ch = true; } }); });   // 8310: فوايد اتضافت متأخر كانت متسجّلة بوقت فتح التطبيق فبتتشال من أساس الفايدة، بنرجّعها لميعادها
    const list = capRaw(), now = new Date(), eod = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999), sod = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    list.forEach(function(x){
      if(!x || capCatOf(x) !== 'money' || capSubOf(x) !== 'bank' || (x.isCert !== true && x.isSub !== true && x.isAcc !== true)) return;
      if(!ikEver(x)){ if(certIntUndo(x, list)) ch = true; return; }
      if(x.ik){ if(certIntUndo(x, list, function(k){ const q = k.split('-'); return q.length === 2 && !ikAt(x, +q[0], +q[1]); })) ch = true; }   // شهور اتحوّلت للدخل: رجّع اللي اتحط في الحساب
      try{   // 8310: لو ميعاد الاستحقاق اتغيّر (مثلًا من ٧ لـ ٦ أو العكس): أي فايدة اتضافت على الميعاد القديم بتتشال من الحساب وتتلغى، وبعدها بتتضاف على الميعاد الجديد (لو حل) في نفس اللحظة
        if(x.intDepDone && typeof x.intDepDone === 'object'){
          const okT = {}; certIntDues(x, eod).forEach(function(d){ const q = d.k.split('-'); if(x.ik && !ikAt(x, +q[0], +q[1])) return; okT[d.k] = d.t; }); var okT0 = okT;
          const stale = Object.keys(x.intDepDone).filter(function(k){ const r = x.intDepDone[k]; return r && !r.init && Number(r.a) > 0 && k.indexOf('pool') !== 0 && okT[k] !== Number(r.t); });
          if(stale.length && certIntUndo(x, list, function(k){ return stale.indexOf(k) >= 0; })) ch = true;
        }
        if(x.intDepDone && typeof x.intDepDone === 'object'){ Object.keys(x.intDepDone).forEach(function(k){ const r = x.intDepDone[k]; if(r && r.hold && Number(r.t) !== Number(okT0[k])){ delete x.intDepDone[k]; ch = true; } }); }   // فايدة ملغاة (لسه منزلتش) وميعادها اتغيّر: بتتحسب من الأول على الميعاد الجديد
      }catch(e){ console.error('certIntDepSchedule', e); }
      const acc = certDepTarget(x, list);
      if(!acc) return;
      let dues = certIntDues(x, eod); if(x.ik) dues = dues.filter(function(d){ const q = d.k.split('-'); return ikAt(x, +q[0], +q[1]); });
      if(!dues.length){ if(!x.intDepDone || typeof x.intDepDone !== 'object'){ x.intDepDone = {}; ch = true; } return; }   // 8306: التفعيل بيتسجّل حتى لو أول استحقاق لسه ما جاش — عشان أول فايدة ما تضيعش لو التطبيق اتفتح بعد ميعادها
      if(!Array.isArray(acc.chg)) acc.chg = [];
      if(!x.intDepDone || typeof x.intDepDone !== 'object'){
        x.intDepDone = {}; ch = true;
        if(x.intBack === 'all'){   // ضيف كل اللي استحق قبل كده (بعد خصم اللي اتصرف منه) لرصيد الحساب مرة واحدة
          const total = dues.reduce(function(t, d){ return t + d.a; }, 0), pool = Math.max(0, cgInt(total - (Number(x.intSpent) || 0)));
          dues.forEach(function(d){ x.intDepDone[d.k] = {a: 0, t: d.t, init: 1}; });
          x.intSpent = cgInt(total);
          if(pool > 0){
            const ld = dues[dues.length - 1];
            acc.amount = cgInt((Number(acc.amount) || 0) + pool);
            acc.chg.push({id: 'cd:' + x.id + ':init', t: ld.t, e: ld.t, delta: pool, dep: true});
            x.intDepDone[ld.k] = {a: pool, t: ld.t, to: acc.id, init: 1};
          }
          return;
        }
        const nk = ikKey(now.getFullYear(), now.getMonth());
        dues.forEach(function(d){ const q = d.k.split('-'); if(d.t < sod && !(x.ik && ikKey(+q[0], +q[1]) >= nk)) x.intDepDone[d.k] = {a: 0, t: d.t, init: 1}; });   // اللي استحق قبل النهارده يفضل زي ما هو (إلا شهر اخترت يتحوّل)
      }
      dues.forEach(function(d){
        if(x.intDepDone[d.k] || !(d.a > 0)) return;
        let amt = d.a;   // 8310: فايدة الشهور اللي قبلها (اللي اتضافت في نفس الدفعة) داخلة في أساس الحساب
        if(acc === x){ try{ const r2 = cgInt(bankMonthlyAt(x, new Date(d.t))); if(r2 > 0) amt = r2; }catch(e){} }
        acc.amount = cgInt((Number(acc.amount) || 0) + amt);
        acc.chg.push({id: 'cd:' + x.id + ':' + d.k, t: d.t, e: d.t, delta: amt, dep: true});   // 8310: بتبدأ تتحسب عليها فايدة من ميعاد الفايدة اللي بعد ميعادها هي (مش من لحظة فتح التطبيق)
        x.intSpent = cgInt((Number(x.intSpent) || 0) + amt);
        x.intDepDone[d.k] = {a: amt, t: d.t, to: acc.id}; ch = true;
      });
    });
  }catch(e){ console.error('certIntDepositSync', e); }
  return ch;
}
/* 8303: فايدة اتضافت لرصيد الحساب بمبلغ قديم (النسبة اتغيّرت بعد ما الفايدة اتضافت أو في نفس يوم الاستحقاق): المبلغ المسجّل لازم يطابق اللي التطبيق بيحسبه دلوقتي.
   - من غير opt.id: بيصحّح فايدة الشهر الحالي بس (التشغيل العادي).
   - opt.id (بعد تعديل البند ده): بيصحّح كل الشهور اللي كانت مطابقة للحساب القديم واتغيّر حسابها بالتعديل، وغيرها بيسيبه زي ما هو. */
function certIntDepReconcile(opt){
  let ch = false; opt = opt || {};
  try{
    if(window._depHold && !opt.id) return false;
    const list = capRaw(), now = new Date(), eod = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999), curK = ikKey(now.getFullYear(), now.getMonth());
    list.forEach(function(x){
      if(!x || !x.intDepDone || typeof x.intDepDone !== 'object') return;
      if(opt.id && x.id !== opt.id) return;
      certIntDues(x, eod).forEach(function(d){
        const r = x.intDepDone[d.k]; if(!r || r.init || r.man || !(Number(r.a) > 0) || !(d.a > 0)) return;
        const was = cgInt(Number(r.a) || 0); if(was === d.a) return;
        const q = d.k.split('-'); if(q.length !== 2) return;
        if(opt.id){ if(typeof opt.oldAt === 'function' && cgInt(opt.oldAt(new Date(d.t))) !== was) return; }
        else if(ikKey(+q[0], +q[1]) !== curK) return;
        const acc = list.find(function(z){ return z && z.id === r.to; }); if(!acc) return;
        const diff = cgInt(d.a - was);
        acc.amount = Math.max(0, cgInt((Number(acc.amount) || 0) + diff));
        if(Array.isArray(acc.chg)){ const c = acc.chg.find(function(z){ return z && z.id === 'cd:' + x.id + ':' + d.k; }); if(c) c.delta = d.a; }
        x.intSpent = Math.max(0, cgInt((Number(x.intSpent) || 0) + diff));
        r.a = d.a; ch = true;
      });
    });
  }catch(e){ console.error('certIntDepReconcile', e); }
  return ch;
}
function autoIncSync(){
  let changed = false;
  try{ if(ikPendApply()) changed = true; }catch(e){}
  try{ capRaw().forEach(function(x){ if(x && ikSync(x)) changed = true; }); }catch(e){}
  try{ if(certIntDepReconcile()) changed = true; }catch(e){}
  try{ if(certIntDepositSync()) changed = true; }catch(e){}
  try{ if(certPoolSync()) changed = true; }catch(e){}
  try{ if(penDepositSync()) changed = true; }catch(e){}
  try{
    if(!data || typeof data !== 'object') return false;
    const items = (Array.isArray(data.capital) ? data.capital : []).filter(x=> x && capCatOf(x) === 'money' && (capSubOf(x) === 'pension' || capSubOf(x) === 'bank'));
    const now = new Date(), eod = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999).getTime();
    if(!data.genIncome || typeof data.genIncome !== 'object'){ if(!items.length) return false; data.genIncome = {}; changed = true; }
    Object.keys(data).filter(k=> /^\d{4}$/.test(k) && data[k] && typeof data[k] === 'object').forEach(ys=>{
      const y = Number(ys);
      for(let m = 0; m < 12; m++){
        const want = {};
        items.forEach(x=>{
          const bank = capSubOf(x) === 'bank';
          if(bank ? !bankActive(x, y, m) : !penActive(x, y, m)) return;
          if(bank && ikAt(x, y, m)) return;   // الشهر ده الفايدة بتتضاف لرصيد الحساب مش للدخل
          if(!bank && !penToGen(x, y, m)) return;   // المعاش مش متحوّل للدخل العام (اختيارك، أو بيتحط في رصيد حساب بنكي بدله)
          const due = (bank ? bankDueOf(x, y, m) : penDueOf(x, y, m)).getTime(), amt = bank ? bankMonthlyAt(x, bankDueOf(x, y, m)) : penAmtAt(x, penDueOf(x, y, m));
          if(!(amt > 0)) return;
          want['ai:' + x.id] = {id: 'ai:' + x.id, name: x.name, amount: amt, date: due, counted: due <= eod, auto: bank ? 'bank' : 'pension'};
        });
        let yo = data.genIncome[ys];
        if(!Object.keys(want).length){   // تنظيف فقط
          const r0 = (yo && typeof yo === 'object') ? yo[m] : null;
          if(r0 && typeof r0 === 'object' && Array.isArray(r0.src) && r0.src.some(z=> z && z.auto)){ r0.src = r0.src.filter(z=> !(z && z.auto)); changed = true; }
          continue;
        }
        if(typeof yo === 'number'){ const n = yo; yo = {}; for(let i = 0; i < 12; i++) yo[i] = {src: n > 0 ? [{id: 'lg' + i, name: 'دخل عام', amount: n}] : [], out: []}; data.genIncome[ys] = yo; changed = true; }
        if(!yo || typeof yo !== 'object'){ yo = {}; data.genIncome[ys] = yo; changed = true; }
        let r = yo[m];
        if(typeof r === 'number'){ r = {src: r > 0 ? [{id: 'lg', name: 'دخل عام', amount: r}] : [], out: []}; changed = true; }
        if(!r || typeof r !== 'object'){ r = {src: [], out: []}; changed = true; }
        if(!Array.isArray(r.src)){ r.src = []; changed = true; }
        if(!Array.isArray(r.out)){ r.out = []; changed = true; }
        yo[m] = r;
        const have = {};
        r.src = r.src.filter(z=>{
          if(!(z && z.auto)) return true;
          if(!want[z.id] || have[z.id]){ changed = true; return false; }
          have[z.id] = z; return true;
        });
        Object.keys(want).forEach(id=>{
          const w = want[id], z = have[id];
          if(!z){ r.src.push(w); changed = true; }
          else if(z.name !== w.name || z.amount !== w.amount || z.date !== w.date || z.counted !== w.counted || z.auto !== w.auto){ Object.assign(z, w); changed = true; }
        });
      }
    });
  }catch(e){ console.error('autoIncSync', e); }
  return changed;
}
function autoIncRefresh(){
  try{
    if(!autoIncSync()) return;
    save();
    if(typeof renderMonths === 'function' && currentYear && data[currentYear]) renderMonths();
    if(currentMonth !== null && typeof renderGI === 'function') renderGI();
  }catch(e){}
}
function giRec(){
  if(!data.genIncome || typeof data.genIncome !== 'object') data.genIncome = {};
  let y = data.genIncome[currentYear];
  if(typeof y === 'number'){ const n = y; y = {}; for(let i=0;i<12;i++) y[i] = {src: n>0 ? [{id:'lg'+i, name:'دخل عام', amount:n}] : [], out:[]}; data.genIncome[currentYear] = y; }
  if(!y || typeof y !== 'object'){ y = {}; data.genIncome[currentYear] = y; }
  let r = y[currentMonth];
  if(typeof r === 'number'){ r = {src: r>0 ? [{id:'lg', name:'دخل عام', amount:r}] : [], out:[]}; }
  if(!r || typeof r !== 'object') r = {src:[], out:[]};
  if(!Array.isArray(r.src)) r.src = [];
  if(!Array.isArray(r.out)) r.out = [];
  y[currentMonth] = r;
  return r;
}
function giMonthTotal(i){
  const y = data.genIncome && data.genIncome[currentYear];
  if(typeof y === 'number') return y;
  if(!y || typeof y !== 'object') return 0;
  const r = y[i];
  if(typeof r === 'number') return r;
  return (r && Array.isArray(r.src)) ? giCnt(r.src) : 0;
}
function zmStored(){
  if(!data.zakatMal || typeof data.zakatMal !== 'object') data.zakatMal = {};
  return Number(data.zakatMal[currentYear]) || 0;
}
// ===== تثبيت زكاة كل سنة (Snapshot): أي بيع/خصم/إضافة/تعديل في الذهب بعد التثبيت ما بيغيّرش السنوات المثبّتة =====
function zkSnapInit(){
  if(!data.zakatSnap || typeof data.zakatSnap !== 'object') data.zakatSnap = {};
  if(!data.zakatFrozen || typeof data.zakatFrozen !== 'object') data.zakatFrozen = {};
  if(!data.zakatMal || typeof data.zakatMal !== 'object') data.zakatMal = {};
  const ry = new Date().getFullYear();
  Object.keys(data.zakatSnap).forEach(function(y){   // السنين اللي عدّت بتتثبّت تلقائيًا بآخر حساب
    const sn = data.zakatSnap[y];
    if(Number(y) < ry){ data.zakatFrozen[y] = true; if(!(Number(data.zakatMal[y]) > 0) && sn && sn.c && sn.c.zk > 0) data.zakatMal[y] = sn.c.zk; }
  });
}
function zkIsFrozen(y){ zkSnapInit(); y = Number(y); return y < new Date().getFullYear() || data.zakatFrozen[y] === true; }
// حساب رأس المال كأنه في آخر السنة: بيستبعد اللي اتضاف بعدها (بتاريخ الإضافة). اللي اتباع/اتحذف قبل التثبيت مش بيرجع
function zkComputeAsOf(y){
  const end = new Date(y, 11, 31, 23, 59, 59, 999).getTime(), all = capList(), bak = data.capital;
  try{ data.capital = all.filter(function(x){ return !(Number(x.date) > end); }); return zkcCompute(); }
  finally{ data.capital = bak; }
}
function zkSnapTake(y, est){
  zkSnapInit(); const c = est ? zkComputeAsOf(y) : zkcCompute();
  data.zakatSnap[y] = {c: JSON.parse(JSON.stringify(c)), ts: Date.now(), est: !!est};
  return data.zakatSnap[y];
}
function zkFreeze(y, est){
  zkSnapInit(); y = Number(y);
  if(!data.zakatSnap[y]) zkSnapTake(y, est);
  data.zakatFrozen[y] = true;
  if(!(Number(data.zakatMal[y]) > 0)) data.zakatMal[y] = data.zakatSnap[y].c.zk;
}
function zkUnfreeze(){
  const y = currentYear, ry = new Date().getFullYear();
  if(y < ry){
    if(!confirm('إعادة تقدير زكاة ' + toArabicDigits(y) + ' من تواريخ إضافة الذهب والفلوس؟ القيمة الحالية هتتبدّل.')) return;
    zkSnapInit(); delete data.zakatMal[y]; delete data.zakatSnap[y]; zkFreeze(y, true);
  } else {
    if(!confirm('إلغاء تثبيت زكاة ' + toArabicDigits(y) + '؟ هترجع تتحسب تلقائيًا من رأس المال الحالي.')) return;
    zkSnapInit(); delete data.zakatFrozen[y]; delete data.zakatSnap[y]; delete data.zakatMal[y]; data.zakatMalAuto = true; { const di = zkDueInfo(); if(di.key) data.zakatDueHandled = di.key; }
  }
  save(); renderZM(); try{ renderZkCalc(); }catch(e){}
}
// تلقائي: القيمة بتتحسب من رأس المال (للسنة الحالية بس). لو مفيش اختيار محفوظ: تلقائي لو مفيش قيمة يدوية للسنة.
function zmAuto(){
  if(currentYear !== new Date().getFullYear()) return false;
  if(zkIsFrozen(currentYear)) return false;
  if(!(zmStored() > 0)) return true;   // سنة جديدة من غير قيمة محفوظة: تلقائي
  if(typeof data.zakatMalAuto === 'boolean') return data.zakatMalAuto;
  return false;
}
function zmGet(){
  try{
    zkSnapInit();
    if(currentYear <= new Date().getFullYear() && zkIsFrozen(currentYear) && !data.zakatSnap[currentYear] && !(zmStored() > 0)){ zkFreeze(currentYear, true); save(); }   // سنة عدّت من غير تثبيت: نثبّتها بتقدير آخر السنة
    if(zmAuto()){
      const c = zkcCompute(), prev = data.zakatSnap[currentYear], di = zkDueInfo();
      if((di.state === 'due' || di.state === 'paid') && di.key){
        if(data.zakatDueHandled === undefined){ data.zakatDueHandled = di.key; save(); }   // موعد عدّى قبل التحديث: ما نثبّتش عليه، القيمة تفضل حيّة
        else if(data.zakatDueHandled !== di.key){
          data.zakatDueHandled = di.key;
          if(di.due && di.due.getFullYear() === currentYear){ zkSnapTake(currentYear, false); zkFreeze(currentYear); save(); return zmStored(); }   // ميعاد الاستحقاق جه: القيمة بتتثبّت لوحدها
          save();
        }
      }
      if(!prev || !prev.c || prev.c.zk !== c.zk){ data.zakatSnap[currentYear] = {c: JSON.parse(JSON.stringify(c)), ts: Date.now(), est: false}; save(); }   // آخر حساب حي (بيتحفظ عشان يتثبّت لوحده في آخر السنة)
      return c.zk;
    }
  }catch(e){}
  return zmStored();
}
// موعد استحقاق زكاة سنة معيّنة (الموعد اللي بيقع في السنة دي) وحالتها: لم يحن / تم استحقاقها
function zkYearDue(y){
  const iso = data.zakatStart; if(!iso) return null;
  const start = new Date(iso + 'T12:00:00'); if(isNaN(start)) return null;
  for(let k = -80; k <= 80; k++){ const d = zkDueAt(start, k); if(d && d.getFullYear() === Number(y)) return zkDay0(d); }
  return null;
}
function zkYearStatus(y, zm){
  if(!data.zakatStart) return '📅 لسه ما اتحدّدش تاريخ استحقاق الزكاة (من علامة + )';
  const d = zkYearDue(y); if(!d) return '';
  const now = new Date(), when = zkBoth(d);
  if(now < d){ const days = Math.max(1, Math.ceil((d - now) / 864e5)); return '⏳ لم يحن موعد استحقاقها — تاريخ الاستحقاق: ' + when + ' (باقي ' + zkRemainShort(d, days) + ')'; }
  const paidAll = zm > 0 && zmPaidFor(y) >= zm;
  return '🔔 تم استحقاقها بتاريخ ' + when + (paidAll ? ' — ✅ وتم إخراجها بالكامل' : '');
}
/* 8516: خطة سداد الزكاة — المتبقي ÷ عدد الشهور لحد قبل الاستحقاق الجاي بشهر (ميلادي/هجري حسب إعداد الزكاة) */
function zkPlan(){
  try{
    const i = zkDueInfo(); if(!i || i.state === 'unset' || !i.next) return null;
    if(zpNormPays()) save();
    const now = new Date(), y = now.getFullYear(), m = now.getMonth();
    // 8608: نفس سياسة ٢٠٢٦ — الأقساط على الزكاة اللي استحقت لحد ما تتسدّد (حتى بعد ما السنة تتغيّر)، وأي صرف في السنة الجديدة بيتحسب عليها الأول
    const dy = i.due ? i.due.getFullYear() : y;
    let left = dy < y ? zpDueTotal(dy) - zmPaidFor(dy) : 0;
    if(left <= 0.5) left = zpDueTotal(y) - zmPaidFor(y);
    let paidNow = 0; try{ paidNow = zkSum(zkGetAt(y, m).payments); }catch(e){}
    if(left <= 0.5 && paidNow <= 0) return null;
    const end = i.winEnd, next = i.next;
    const months = Math.max(1, (end.getFullYear() * 12 + end.getMonth()) - (y * 12 + m) + 1);
    const inst = Math.max(0, left) / months;   // 8579: القسط لحظي = المتبقي ÷ الشهور (شاملة الشهر الحالي) — أي صرف زكاة بينقّصه فورًا
    const remMonth = inst;
    const instNext = inst;
    return {left: Math.max(0, left), months: months, inst: inst, instNext: instNext, paidNow: paidNow, remMonth: remMonth, end: end, next: next, hij: zkMode() === 'hij'};
  }catch(e){ return null; }
}
function zkPlanHtml(pl, short){
  const r = Math.round;
  let h = '📅 قسط الزكاة الشهري: <b>' + fmt(r(pl.inst)) + '</b><small>المتبقي ' + fmt(r(pl.left)) + ' ÷ ' + toArabicDigits(pl.months) + ' شهر — لحد ' + zkBoth(pl.end) + ' (قبل الاستحقاق الجاي بشهر) · بيتغيّر لحظيًا مع كل صرف</small>';
  h += '<small>' + (pl.left <= 0.5 ? '✅ الزكاة اتسدّدت بالكامل' : 'اتصرف الشهر ده ' + fmt(r(pl.paidNow))) + '</small>';
  return h;
}
function renderZkPlan(){
  const pl = zkPlan(), a = document.getElementById('zmPlan'), b = document.getElementById('zkPlanM');
  [a, b].forEach(function(e){ if(!e) return; if(pl){ e.innerHTML = zkPlanHtml(pl); e.style.display = ''; } else e.style.display = 'none'; });
}
function renderZM(){
  const t = document.getElementById('zmTitle'); if(!t || !data[currentYear]) return;
  zfNormAdds();
  t.textContent = 'زكاة المال ' + toArabicDigits(currentYear);
  const zm = zmGet() + zmExtraFor(currentYear), paid = zmPaidTotal(), left = zm - paid, bad = left < 0;
  document.getElementById('zmAmt').textContent = fmt(zm);
  try{ const bx = document.getElementById('zmBrk'), ex = zmExtraList(currentYear); bx.innerHTML = '';
    if(ex.length){ bx.classList.add('on');
      const r0 = document.createElement('div'); r0.innerHTML = '<span>⚖️ الزكاة المستحقة</span><b></b>'; r0.children[1].textContent = fmt(zmGet()); bx.appendChild(r0);
      ex.forEach(function(x){ const r = document.createElement('div'); r.innerHTML = '<span></span><b></b>'; r.children[0].textContent = '📝 ' + (x.p.note || x.p.name || 'إضافة'); r.children[1].textContent = fmt(x.p.amount); bx.appendChild(r); });
    } else bx.classList.remove('on'); }catch(e){}
  try{ const av = zmAvailFor(currentYear), ab = document.getElementById('zmAvailBox');
    document.getElementById('zmAvail').textContent = fmt(av);
    ab.classList.toggle('neg', av < -0.5);
    document.getElementById('zmAvailLbl').textContent = av < -0.5 ? '⚠️ عجز في الرصيد' : '💳 الرصيد المتاح';
  }catch(e){}
  try{ const st = document.getElementById('zmStatus'); if(st) st.textContent = zkYearStatus(currentYear, zm); }catch(e){}
  document.getElementById('zmPaid').textContent = fmt(paid);
  document.getElementById('zmLeftSq').classList.toggle('bad', bad);
  document.getElementById('zmLeftIco').textContent = bad ? '⚠️' : '⏳';
  document.getElementById('zmLeftLbl').textContent = bad ? 'العجز' : 'المتبقي';
  document.getElementById('zmLeft').textContent = fmt(Math.abs(left));
  try{ renderZmDue(); }catch(e){}
  try{ renderZkPlan(); }catch(e){}
  try{ zkYrChipRefresh(); }catch(e){}
}
function zmPaidTotal(){ return zmPaidFor(currentYear); }
// الرصيد المتاح للزكاة لسنة = كل الوارد للزكاة في السنة (تحويلات/دخل/إضافات) − المنصرف
function zmAddedFor(y){
  y = Number(y); let s = 0; const z = data.zakat; if(!z || typeof z !== 'object') return 0;
  Object.keys(z).forEach(function(k){
    const yr = z[k]; if(!yr || typeof yr !== 'object') return;
    if('payments' in yr || 'total' in yr){ if(Number(k) === y) s += Number(yr.total) || 0; return; }   // بيانات قديمة على مستوى السنة
    Object.keys(yr).forEach(function(mk){
      const mo = yr[mk]; if(!mo || typeof mo !== 'object') return;
      (Array.isArray(mo.adds) ? mo.adds : []).forEach(function(a){ const zy = (a && a.zy !== undefined) ? Number(a.zy) : Number(k); if(zy === y && !(a && a.na)) s += Number(a && a.amount) || 0; });
      if(Number(k) === y) s += Number(mo.total) || 0;
    });
  });
  return s;
}
// كل مبلغ داخل للزكاة ليه «سنة زكاة» (zy). اللي اتسجّل في السنة الحالية من غير سنة بيروح لزكاة السنة اللي فاتت لو لسه ما اتغطّتش (الأقدم الأول)، وإلا بيفضل للسنة الحالية
function zfNormAdds(){
  try{
    if(!data.zakat || typeof data.zakat !== 'object') return;
    const ry = new Date().getFullYear(), py = ry - 1, yr = data.zakat[String(ry)];
    if(!yr || typeof yr !== 'object' || 'payments' in yr || 'total' in yr) return;
    const un = [];
    Object.keys(yr).forEach(function(mk){ const mo = yr[mk]; if(mo && typeof mo === 'object' && Array.isArray(mo.adds)) mo.adds.forEach(function(a){ if(a && a.zy === undefined) un.push(a); }); });
    if(!un.length) return;
    un.sort(function(a, b){ return String(a.date || '').localeCompare(String(b.date || '')); });
    let funded = zmAddedFor(py), moved = 0; const due = Math.max(Number(zpZmOf(py)) || 0, zmPaidFor(py));
    un.forEach(function(a){ if(funded < due - 0.5){ a.zy = py; a.auto = true; funded += Number(a.amount) || 0; moved += Number(a.amount) || 0; } else a.zy = ry; });
    save();
    if(moved > 0) showToast('🔁 اتنقل ' + fmt(moved) + ' لرصيد زكاة ' + toArabicDigits(py) + ' لأنها لسه ما اتغطّتش — تقدر تغيّر السنة من 🗓 في صفحة الصرف', true);
  }catch(e){ console.error(e); }
}
function zmAvailFor(y){ return zmAddedFor(y) - zmPaidFor(y); }
function zmPaidFor(y){ return zpYearPays(y).reduce(function(s, x){ return s + (Number(x.p.amount) || 0); }, 0); }
/* 8609: أي زكاة تتصرف في السنة الحالية بتتحسب على زكاة السنة اللي فاتت لحد ما تتسدّد (p.zy = سنة الزكاة) */
var _zpNorming = false;
function zpNormPays(){
  if(_zpNorming) return false;
  _zpNorming = true;
  try{
    const ry = new Date().getFullYear(), py = ry - 1, yr = data.zakat && data.zakat[String(ry)];
    if(!yr || typeof yr !== 'object' || 'payments' in yr || 'total' in yr) return false;
    const un = [], zyOf = {};
    Object.keys(yr).forEach(function(mk){ const mo = yr[mk]; if(!mo || typeof mo !== 'object') return;
      (Array.isArray(mo.adds) ? mo.adds : []).forEach(function(a){ if(a && a.zy !== undefined) zyOf[a.id + 'p'] = Number(a.zy); });
      (Array.isArray(mo.payments) ? mo.payments : []).forEach(function(p){ if(p && p.zy === undefined) un.push(p); }); });
    if(!un.length) return false;
    un.sort(function(a, b){ return String(a.date || '').localeCompare(String(b.date || '')); });
    const due = zpDueTotal(py); let paid = zmPaidFor(py) ;
    un.forEach(function(p){
      if(zyOf[p.id] !== undefined) p.zy = zyOf[p.id];
      else if(paid < due - 0.5) p.zy = py;
      else p.zy = ry;
      if(p.zy === py) paid += Number(p.amount) || 0;
    });
    return true;
  }catch(e){ console.error(e); return false; }
  finally{ _zpNorming = false; }
}
function toggleZMCards(){ document.getElementById('yrZM').classList.toggle('open'); }
function openZM(){
  document.getElementById('zmModalTitle').textContent = '🕌 زكاة المال ' + toArabicDigits(currentYear);
  document.getElementById('zmLbl').textContent = 'قيمة زكاة المال لسنة ' + toArabicDigits(currentYear);
  document.getElementById('zmIn').value = zmGet() || '';
  document.getElementById('zmOverlay').classList.add('open');
}
function closeZM(){ document.getElementById('zmOverlay').classList.remove('open'); }
function saveZM(){
  zmStored(); data.zakatMal[currentYear] = Math.max(0, Number(document.getElementById('zmIn').value) || 0); data.zakatMalAuto = false;
  save(); renderZM(); closeZM(); showToast('تم حفظ زكاة المال ✅', true);
}

// ===== حساب زكاة المال من «إجمالي أموالي + الذهب» =====
var _zkc = {jewel: true, save: true, other: true};
try{ Object.assign(_zkc, JSON.parse(localStorage.getItem('masrofati_zkc_v1')) || {}); }catch(e){}
var _zkcResult = 0;
function zkcBucket(x){ return x.use === 'jewel' ? 'jewel' : ((x.use && x.use !== 'save') ? 'other' : 'save'); }
function openZkCalc(){
  document.getElementById('zkcTitle').innerHTML = '🕌 زكاة المال ' + toArabicDigits(currentYear) + '<small>حساب الزكاة وموعد الاستحقاق</small>';
  { const zb = document.getElementById('zkcBody'); if(zb) zb.scrollTop = 0; }
  renderZkCalc();
  document.getElementById('zkcOverlay').classList.add('open');
}
function closeZkCalc(){ document.getElementById('zkcOverlay').classList.remove('open'); }
function zkcToggle(k){ if(zkIsFrozen(currentYear)){ showToast('زكاة السنة دي مثبّتة 🔒 — إلغي التثبيت الأول لو عايز تغيّر', false); return; } _zkc[k] = !_zkc[k]; try{ localStorage.setItem('masrofati_zkc_v1', JSON.stringify(_zkc)); }catch(e){} renderZkCalc(); }

// ===== موعد وجوب الزكاة (الحول الهجري) بالميلادي والهجري =====
var HJ_NATIVE = (function(){   // هل المتصفح بيدعم التقويم الهجري فعلًا؟ (بعض الأجهزة بترجع للميلادي بصمت فتطلع ٣٦٥ يوم)
  try{
    const f = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', {year: 'numeric'});
    if(!/islamic/.test(f.resolvedOptions().calendar || '')) return false;
    const y = parseInt(f.formatToParts(new Date(2026, 9, 25)).find(q=> q.type === 'year').value, 10);
    return y > 1400 && y < 1500;
  }catch(e){ return false; }
})();
var HJ_NAMES = ['محرم','صفر','ربيع الأول','ربيع الآخر','جمادى الأولى','جمادى الآخرة','رجب','شعبان','رمضان','شوال','ذو القعدة','ذو الحجة'];
function hjIslamicToJD(y, m, d){ return d + Math.ceil(29.5 * (m - 1)) + (y - 1) * 354 + Math.floor((3 + 11 * y) / 30) + 1948439.5 - 1; }
function hjTabular(d){   // تقويم هجري حسابي (مدني) — فرق ±يوم عن أم القرى
  const jd = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000 + 2440587.5) + 0.5;
  const year = Math.floor(((30 * (jd - 1948439.5)) + 10646) / 10631);
  const month = Math.min(12, Math.ceil((jd - (29 + hjIslamicToJD(year, 1, 1))) / 29.5) + 1);
  const day = Math.floor(jd - hjIslamicToJD(year, month, 1)) + 1;
  return {year, month, day};
}
function hjParts(d){
  if(!HJ_NATIVE) return hjTabular(d);
  try{
    const o = {}; new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', {year: 'numeric', month: 'numeric', day: 'numeric'}).formatToParts(d).forEach(q=>{ if(q.type === 'year' || q.type === 'month' || q.type === 'day') o[q.type] = parseInt(q.value, 10); });
    return (o.year && o.month && o.day) ? o : hjTabular(d);
  }catch(e){ return hjTabular(d); }
}
function hjFmt(d){
  if(HJ_NATIVE){ try{ return new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura-nu-' + (DIGITS_MODE === 'en' ? 'latn' : 'arab'), {day: 'numeric', month: 'long', year: 'numeric'}).format(d); }catch(e){} }
  const q = hjTabular(d); return yFmt(q.day) + ' ' + HJ_NAMES[q.month - 1] + ' ' + yFmt(q.year) + ' هـ';
}
function gFmt(d){ try{ return d.toLocaleDateString('ar-EG-u-ca-gregory-nu-' + (DIGITS_MODE === 'en' ? 'latn' : 'arab'), {day: 'numeric', month: 'long', year: 'numeric'}); }catch(e){ return d.toDateString(); } }
function yFmt(n){ return DIGITS_MODE === 'en' ? String(n) : toArabicDigits(n); }
function hjAnniv(start, hy){   // تاريخ ميلادي لنفس يوم وشهر البداية الهجريين في سنة هجرية hy
  const sp = hjParts(start); if(!sp) return null;
  const approx = new Date(start.getTime() + (hy - sp.year) * 354.367 * 86400000);
  for(const dayWanted of [sp.day, Math.min(sp.day, 29)]){
    for(let off = -6; off <= 6; off++){ const c = new Date(approx.getTime() + off * 86400000), q = hjParts(c); if(q && q.year === hy && q.month === sp.month && q.day === dayWanted) return c; }
  }
  return approx;
}
function zkMode(){ return data.zakatMode === 'hij' ? 'hij' : 'greg'; }   // greg: موعد ثابت بالميلادي كل سنة (٢٫٥٧٧٪) | hij: الحول الهجري (٢٫٥٪)
function zkRate(){ return zkMode() === 'greg' ? 0.02577 : 0.025; }
function zkRateTxt(){ return zkMode() === 'greg' ? '٢٫٥٧٧٪' : '٢٫٥٪'; }
function zkDay0(d){ return d ? new Date(d.getFullYear(), d.getMonth(), d.getDate()) : d; }   // 8472: الموعد دايمًا من أول يوم الاستحقاق (12 بالليل) زي البطاقة البرتقالية
function zkIso(d){ return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function zkDueAt(start, k){   // موعد الاستحقاق رقم k بعد التاريخ المُدخل (k=0 هو التاريخ نفسه)
  if(k === 0) return new Date(start.getTime());
  if(zkMode() === 'greg'){ const d = new Date(start.getTime()); d.setFullYear(start.getFullYear() + k); if(d.getMonth() !== start.getMonth()) d.setDate(0); return d; }
  const sp = hjParts(start); return hjAnniv(start, sp.year + k) || new Date(start.getTime() + k * 354.367 * 864e5);
}
function zkWinEnd(next){ const d = new Date(next.getTime()); if(zkMode() === 'greg') d.setMonth(d.getMonth() - 1); else d.setDate(d.getDate() - 30); return d; }   // آخر يوم للتعجيل: قبل الموعد بشهر
function zkDueInfo(){
  const iso = data.zakatStart; if(!iso) return {state: 'unset'};
  const start0 = new Date(iso + 'T12:00:00'); if(isNaN(start0)) return {state: 'unset'};
  const now = new Date(), start = zkDay0(start0), D = function(n){ return zkDay0(zkDueAt(start0, n)); };
  if(now < start){ const prev = D(-1), winEnd = zkDay0(zkWinEnd(start)); return {state: 'wait', next: start, prev, winEnd, days: Math.max(0, Math.ceil((start - now) / 864e5)), winOpen: now >= prev && now <= winEnd}; }
  let k = 0; while(k < 400 && D(k + 1) <= now) k++;
  const due = D(k), next = D(k + 1), winEnd = zkDay0(zkWinEnd(next)), key = zkIso(due), paid = !!(data.zakatPaidD && data.zakatPaidD[key]);
  return {state: paid ? 'paid' : 'due', due, next, winEnd, key, days: Math.max(0, Math.ceil((winEnd - now) / 864e5)), winOpen: now <= winEnd};
}
function zkBoth(d){ return gFmt(d) + ' م = ' + hjFmt(d); }
function zkYear(d){ return yFmt(d.getFullYear()) + 'م' + (zkMode() === 'hij' ? ' · ' + yFmt(hjParts(d).year) + 'هـ' : ''); }
// زكاة السنة الماضية: القيمة والمُخرَج والمتبقي اللي لازم يتخرج قبل استحقاق السنة الحالية
function zkPrevLines(i){
  try{
    zkSnapInit();
    const py = currentYear - 1, sn = data.zakatSnap[py], val = Number(data.zakatMal[py]) || (sn && sn.c ? Number(sn.c.zk) || 0 : 0), paid = zmPaidFor(py);
    if(!(val > 0) && !(paid > 0)) return [];
    const left = Math.max(0, val - paid), yy = toArabicDigits(py), cy = toArabicDigits(currentYear), L = [];
    L.push('📜 زكاة ' + yy + ' الماضية: القيمة ' + fmt(val) + ' · المُخرَج ' + fmt(paid) + ' · المتبقي ' + fmt(left));
    if(left > 0){
      let dd = null;
      if(i && i.state === 'wait') dd = i.next;
      else if(i && (i.state === 'due' || i.state === 'paid')) dd = (i.due && i.due.getFullYear() === currentYear) ? i.due : i.next;
      if(dd){ const days = Math.ceil((dd - new Date()) / 864e5); L.push('⚠️ المتبقي ' + fmt(left) + ' لازم يتخرج ' + (days >= 0 ? 'قبل استحقاق ' + cy + ' (' + zkBoth(dd) + ') — باقي ' + yFmt(days) + ' يوم' : 'فورًا — موعد استحقاق ' + cy + ' عدّى (' + zkBoth(dd) + ')')); }
      else L.push('⚠️ المتبقي ' + fmt(left) + ' لازم يتخرج قبل استحقاق ' + cy);
    } else L.push('✅ زكاة ' + yy + ' اتخرجت بالكامل' + (paid > val ? ' (زيادة ' + fmt(paid - val) + ')' : ''));
    return L;
  }catch(e){ return []; }
}
function zkHM(ms){   // مدة بالساعات والدقايق
  const m = Math.max(1, Math.round(ms / 6e4)), h = Math.floor(m / 60), mm = m % 60;
  const hs = h === 1 ? 'ساعة' : (h === 2 ? 'ساعتين' : yFmt(h) + (h <= 10 ? ' ساعات' : ' ساعة'));
  const ms2 = mm === 1 ? 'دقيقة' : (mm === 2 ? 'دقيقتين' : yFmt(mm) + (mm <= 10 ? ' دقايق' : ' دقيقة'));
  if(h < 1) return ms2;
  return hs + (mm ? ' و' + ms2 : '');
}
function zkMsToDue(due){   // الوقت لحد أول يوم الاستحقاق (12 بالليل)
  try{ if(!due) return null; return new Date(due.getFullYear(), due.getMonth(), due.getDate()).getTime() - Date.now(); }catch(e){ return null; }
}
function zkRemainShort(due, days){   // «٣ ساعات» لو أقل من يوم، غير كده «N يوم»
  const ms = zkMsToDue(due);
  if(ms !== null && ms > 0 && ms < 864e5) return zkHM(ms);
  return yFmt(days) + ' يوم';
}
function zkLeftTxt(days, due){   // نص الوقت المتبقي على الموعد حسب الأيام/الساعات الفعلية
  const ms = zkMsToDue(due);
  if(ms !== null){
    if(ms <= 0) return '🔴 حلّ الموعد — راجع مالك وأخرجها';
    if(ms < 864e5) return '🔔 فاضل حوالي ' + zkHM(ms) + ' على بداية يوم الاستحقاق (بعد منتصف الليل) — راجع مالك وأخرجها';
    days = Math.ceil(ms / 864e5);
  }
  const d = Number(days) || 0;
  if(d <= 0) return '🔴 حلّ الموعد — راجع مالك وأخرجها';
  const w = d === 1 ? 'يوم واحد' : (d === 2 ? 'يومين' : yFmt(d) + (d <= 10 ? ' أيام' : ' يوم'));
  return '🔔 فاضل ' + w + ' على الموعد — راجع مالك وأخرجها';
}
function zkDueText(i){ return zkDueText0(i).concat(zkPrevLines(i)); }
function zkDueText0(i){   // مصفوفة سطور
  if(i.state === 'due') return ['🔔 وجب موعد زكاة ' + zkYear(i.due), 'تاريخ الاستحقاق: ' + zkBoth(i.due), '⚠️ تُخرج فور الوجوب — لا يجوز التأخير ولا التقسيط بعد الموعد بدون عذر', 'وبعد إخراجها تقدر تعجّل زكاة ' + zkYear(i.next) + ' (استحقاقها ' + zkBoth(i.next) + ')'];
  if(i.state === 'paid') return ['✅ تم إخراج زكاة ' + zkYear(i.due),
    i.winOpen ? '🟢 تعجيل زكاة ' + zkYear(i.next) + ' متاح من ' + gFmt(i.due) + ' م حتى قبل ' + zkBoth(i.winEnd) + ' — باقي ' + yFmt(i.days) + ' يوم' : zkLeftTxt(Math.ceil((i.next - new Date()) / 864e5), i.next).replace('على الموعد', 'على موعد زكاة ' + zkYear(i.next)),
    'موعد استحقاقها: ' + zkBoth(i.next)];
  if(i.state === 'wait') return ['⏳ باقي ' + yFmt(i.days) + ' يوم على موعد زكاة ' + zkYear(i.next), 'تاريخ الاستحقاق: ' + zkBoth(i.next), i.winOpen ? '🟢 تعجيل الزكاة متاح الآن حتى قبل ' + zkBoth(i.winEnd) : ''];
  return ['📅 حدّد تاريخ استحقاق الزكاة عشان يظهر لك تنبيه'];
}
// حالة زكاة سنة معيّنة: paid (أخضر) / due (أحمر) / wait / none
function zkYearPay(y, zm){
  const paid = zmPaidFor(y), z = Number(zm) || 0, left = Math.max(0, Math.round((z - paid) * 100) / 100);
  const full = z > 0 && paid >= z - 0.5;
  return {paid, zm: z, left, full};
}
function zkPrevCard(){
  try{
    zkSnapInit();
    const py = currentYear - 1, sn = data.zakatSnap[py], val = Number(data.zakatMal[py]) || (sn && sn.c ? Number(sn.c.zk) || 0 : 0), paid = zmPaidFor(py);
    if(!(val > 0) && !(paid > 0)) return null;
    const yy = toArabicDigits(py), left = Math.max(0, Math.round((val - paid) * 100) / 100);
    if(val > 0 && paid >= val - 0.5) return {cls: 'paid', txt: '✅ زكاة ' + yy + ' تم سدادها بالكامل\nالقيمة ' + fmt(val) + ' · المُخرَج ' + fmt(paid) + (paid > val + 0.5 ? ' (زيادة ' + fmt(paid - val) + ')' : '')};
    return {cls: 'due', txt: '🔴 زكاة ' + yy + ' لم تُسدَّد بالكامل\nالقيمة ' + fmt(val) + ' · المُخرَج ' + fmt(paid) + ' · المتبقي ' + fmt(left)};
  }catch(e){ return null; }
}
function zkCdLines(yd, cy, reqTxt){
  let ms = Math.max(0, yd - new Date()); const d = Math.floor(ms / 864e5); ms -= d * 864e5; const h = Math.floor(ms / 36e5); ms -= h * 36e5; const m = Math.floor(ms / 6e4), sc = Math.floor((ms - m * 6e4) / 1000);
  const ar = function(n){ return yFmt(String(n).padStart(2, '0')); };
  const sh = d < 1 ? zkHM(Math.max(1, yd - new Date())) : yFmt(d) + ' يوم';
  const lines = ['🟠 باقي ' + sh + ' على استحقاق زكاة ' + cy, '⏱️ ' + yFmt(d) + ' يوم · ' + ar(h) + ' ساعة · ' + ar(m) + ' دقيقة · ' + ar(sc) + ' ثانية', 'تاريخ الاستحقاق: ' + zkBoth(yd)];
  if(reqTxt) lines.push(reqTxt);
  return {lines: lines, bell: '⏳ باقي ' + sh + ' على الزكاة'};
}
function renderZmDue(){
  if(window._zkCdT){ clearInterval(window._zkCdT); window._zkCdT = null; }
  const e = document.getElementById('zmDue'); if(!e) return;
  const i = zkDueInfo(), y = currentYear, cy = toArabicDigits(y);
  const zm = zmGet(), yp = zkYearPay(y, zm), yd = (i.state !== 'unset') ? zkYearDue(y) : null;
  const dueReached = !!(yd && yd <= new Date());
  let cls = i.state, lines = zkDueText0(i).filter(Boolean), bellTxt = '', bellCls = 'zk-bell';
  if(yp.zm > 0 && yp.full){   // اتسدّدت بالكامل → أخضر
    cls = 'paid';
    lines = ['✅ زكاة ' + cy + ' تم سدادها بالكامل', 'القيمة ' + fmt(yp.zm) + ' · المُخرَج ' + fmt(yp.paid) + (yp.paid > yp.zm + 0.5 ? ' (زيادة ' + fmt(yp.paid - yp.zm) + ')' : '')];
    if(yd) lines.push('تاريخ الاستحقاق: ' + zkBoth(yd));
    bellTxt = '✅ تم سداد زكاة ' + cy; bellCls += ' show paid';
  } else if(yp.zm > 0 && (dueReached || (i.state === 'due' && y === new Date().getFullYear()))){   // موعدها جه ولسه فيها متبقي → أحمر
    cls = 'due';
    lines = [yp.paid > 0 ? '🔴 وجب استحقاق زكاة ' + cy + ' — لم تُسدَّد بالكامل' : '🔴 وجب استحقاق زكاة ' + cy, 'المطلوب ' + fmt(yp.zm) + ' · المُخرَج ' + fmt(yp.paid) + ' · المتبقي ' + fmt(yp.left)];
    if(yd) lines.push('تاريخ الاستحقاق: ' + zkBoth(yd));
    lines.push('⚠️ تُخرج فور الوجوب — لا يجوز التأخير بدون عذر');
    bellTxt = yp.paid > 0 ? '🔴 متبقي ' + fmt(yp.left) + ' من زكاة ' + cy : '🔴 وجب استحقاق زكاة ' + cy; bellCls += ' show';
  } else if(yd){   // لسه ما حلّش موعدها: مراحل بتدرّج الألوان
    const dl = Math.ceil((yd - new Date()) / 864e5), reqTxt = yp.zm > 0 ? 'المطلوب ' + fmt(yp.zm) + ' · المُخرَج ' + fmt(yp.paid) : '';
    if(dl > 0 && dl <= 30){   // آخر شهر: عدّاد تنازلي
      cls = 'month'; bellCls += ' show month';
      const mk = function(){ return zkCdLines(yd, cy, reqTxt); };
      const r = mk(); lines = r.lines; bellTxt = r.bell;
      window._zkCdT = setInterval(function(){
        const el2 = document.getElementById('zmDue'), b2 = document.getElementById('zmBell');
        if(!el2 || (yd - new Date()) <= 0){ clearInterval(window._zkCdT); window._zkCdT = null; try{ renderZmDue(); }catch(er){} return; }
        const q = mk(); el2.textContent = q.lines.join('\n'); if(b2) b2.textContent = q.bell;
      }, 1000);
    } else if(dl > 30 && dl <= 183){   // من نص السنة: اقترب
      cls = 'near'; bellCls += ' show near'; bellTxt = '🟡 اقترب موعد زكاة ' + cy;
      lines = ['🟡 اقترب موعد زكاة ' + cy, 'باقي ' + yFmt(dl) + ' يوم', 'تاريخ الاستحقاق: ' + zkBoth(yd)]; if(reqTxt) lines.push(reqTxt);
    } else if(dl > 183){   // من أول السنة: استعد
      cls = 'prep'; bellCls += ' show prep'; bellTxt = '🔵 استعد لموعد زكاة ' + cy;
      lines = ['🔵 استعد لموعد زكاة ' + cy, 'باقي ' + yFmt(dl) + ' يوم', 'تاريخ الاستحقاق: ' + zkBoth(yd)]; if(reqTxt) lines.push(reqTxt);
    }
  } else if(i.state === 'wait' && i.days <= 30){ bellTxt = '⏳ باقي ' + yFmt(i.days) + ' يوم على الزكاة'; bellCls += ' show wait'; }
  e.className = 'zk-due-line show ' + cls;
  e.textContent = lines.join('\n');
  const bl = document.getElementById('zmBell'); if(bl){ bl.className = bellCls; bl.textContent = bellTxt; }
  // بطاقة السنة الماضية: أخضر لو اتسدّدت، أحمر لو فيها متبقي
  const pe = document.getElementById('zmPrev');
  if(pe){ const pc = zkPrevCard(); if(pc){ pe.className = 'zk-due-line zm-prev show ' + pc.cls; pe.textContent = pc.txt; } else { pe.className = 'zk-due-line zm-prev'; pe.textContent = ''; } }
}
function zkSetStart(v){ data.zakatStart = v || ''; save(); renderZM(); renderZkCalc(); }
function zkSetMode(m){ data.zakatMode = m; save(); renderZM(); renderZkCalc(); }
function zkMarkPaid(on){ if(!data.zakatPaidD) data.zakatPaidD = {}; const i = zkDueInfo(); if(i.key){ if(on) data.zakatPaidD[i.key] = true; else delete data.zakatPaidD[i.key]; } if(on && currentYear === new Date().getFullYear() && !zkIsFrozen(currentYear)){ zkSnapTake(currentYear, false); zkFreeze(currentYear); if(i.key) data.zakatDueHandled = i.key; } save(); renderZM(); renderZkCalc(); }
function zkcCompute(){
  const t = capTotals(), go = goldPieces(), live = glBase24() > 0, p24 = glSellPpg(24);
  const bk = {jewel: {g: 0, e: 0, v: 0, n: 0}, save: {g: 0, e: 0, v: 0, n: 0}, other: {g: 0, e: 0, v: 0, n: 0}}, kr = {};
  let exGold = 0;
  go.forEach(x=>{
    if(!capZkIn(x)){ exGold += live ? cgInt((Number(x.grams) || 0) * glSellPpg(x.karat)) : cgInt(Number(x.amount) || 0); return; }   // مستبعد من الزكاة
    const k = zkcBucket(x), g = Number(x.grams) || 0, kk = Number(x.karat) || 0, e = g * kk / 24;   // تحويل الجرامات لعيار ٢٤
    bk[k].g += g; bk[k].e += e; bk[k].n++; bk[k].a = (bk[k].a || 0) + (Number(x.amount) || 0);
    kr[kk] = (kr[kk] || 0) + g;
  });
  let goldIn = 0, goldAll = 0, eqAll = 0, eqIn = 0;
  Object.keys(bk).forEach(k=>{
    const b = bk[k]; b.e = Math.round(b.e * 1000) / 1000;
    b.v = live ? cgInt(b.e * p24) : cgInt(b.a || 0);   // القيمة = جرامات عيار ٢٤ المكافئة × سعر بيع جرام ٢٤
    goldAll += b.v; eqAll += b.e; if(_zkc[k]){ goldIn += b.v; eqIn += b.e; }
  });
  const zkMoney = (t.zkMoney !== undefined) ? t.zkMoney : t.money, exMoney = Math.max(0, cgRound(t.money - zkMoney));
  const base = cgRound(zkMoney + goldIn);
  return {t, zkMoney, exMoney, exGold, live, p24, bk, kr, goldAll, goldIn, eqAll, eqIn, base, zk: cgRound(base * zkRate())};
}
function zkcAutoToggle(){
  if(zmAuto()){ zkSnapTake(currentYear, false); zkFreeze(currentYear); }   // تثبيت القيمة الحالية
  else data.zakatMalAuto = true;
  save(); renderZM(); renderZkCalc();
}
function renderZkCalc(){
  const box = document.getElementById('zkcBody'); box.innerHTML = '';
  const frozen = zkIsFrozen(currentYear);
  let c;
  if(frozen){ zkSnapInit(); if(!data.zakatSnap[currentYear]){ zkFreeze(currentYear, true); save(); } c = data.zakatSnap[currentYear].c; const stv = Number(data.zakatMal[currentYear]) || 0; if(stv > 0 && stv !== c.zk) c = Object.assign({}, c, {zk: stv}); }
  else c = zkcCompute();
  const t = c.t, f2 = v => fmt(Math.round(v * 100) / 100);
  const el = (cls, txt, parent)=>{ const e = document.createElement('div'); if(cls) e.className = cls; if(txt !== undefined) e.textContent = txt; (parent || box).appendChild(e); return e; };
  const tile = (parent, cls, ic, label, big, subs, fn)=>{
    const d = el('zkd-tile ' + cls, undefined, parent); if(fn) d.onclick = fn;
    el('ic', ic, d); el('l', label, d); el(cls.indexOf('g3') > -1 ? 'gr' : 'n', big, d); (subs || []).forEach(sx=> el('v', sx, d)); return d;
  };
  const sec = (id, n, ttl, sub)=>{ const w = el('zx-card'); w.id = id; const h = el('zx-h', undefined, w); el('zx-n', yFmt(n), h); const tx = el('zx-ht', undefined, h); el('b', ttl, tx); if(sub) el('s', sub, tx); return el('zx-b', undefined, w); };
  const sub = (txt, small, parent)=>{ const d = el('zx-sub', txt, parent); if(small){ const sm = document.createElement('small'); sm.textContent = small; d.appendChild(sm); } return d; };
  _zkcResult = c.zk;
  const paid = zmPaidTotal(), left = Math.max(0, c.zk - paid), pct = c.zk > 0 ? Math.min(100, Math.round(paid / c.zk * 100)) : 0;
  const auto = zmAuto(), canAuto = currentYear === new Date().getFullYear() && !frozen;
  // شريط التنقل السريع
  { const nv = el('zx-nav'); [['zxS1', '١ · الاستحقاق'], ['zxS2', '٢ · وعاء الزكاة'], ['zxS3', '٣ · النصاب'], ['zxS4', '٤ · الحكم الشرعي']].forEach(([id, lb])=>{ const b = document.createElement('button'); b.type = 'button'; b.textContent = lb; b.onclick = ()=>{ const x = document.getElementById(id); if(x) x.scrollIntoView({behavior: 'smooth', block: 'start'}); }; nv.appendChild(b); }); }
  // البطل: قيمة الزكاة + المطلوب/المُخرَج/المتبقي
  const hero = el('zx-hero');
  el('t', '🕌 زكاة المال ' + toArabicDigits(currentYear), hero); el('big', fmt(c.zk), hero); el('s', 'الوعاء ' + fmt(c.base) + ' × ' + zkRateTxt(), hero);
  const st = el('zx-stats', undefined, hero);
  [['📌', 'المطلوب', fmt(c.zk), ''], ['🤲', 'المُخرَج', fmt(paid), 'ok'], ['⏳', 'المتبقي', fmt(left), left > 0 ? 'bad' : 'ok']].forEach(([ic, lb, v, k])=>{ const d = el('zx-st ' + k, undefined, st); el('i', ic, d); el('l', lb, d); el('v', v, d); });
  const bar = el('zx-bar', undefined, hero); const bi = document.createElement('i'); bi.style.width = pct + '%'; bar.appendChild(bi);
  el('zx-pct', (c.zk > 0 ? 'تم سداد ' + yFmt(pct) + '٪ من الزكاة' : 'لسه مفيش زكاة مطلوبة') + (paid > c.zk && c.zk > 0 ? ' (زيادة ' + fmt(paid - c.zk) + ')' : ''), hero);
  { const ac = el('zx-act', undefined, hero);
    const b1 = document.createElement('button'); b1.type = 'button'; b1.textContent = '🤲 صرف / سداد الزكاة'; b1.onclick = ()=>{ closeZkCalc(); openZmPay(); }; ac.appendChild(b1);
    if(canAuto){ const b2 = document.createElement('button'); b2.type = 'button'; b2.className = auto ? 'on' : ''; b2.textContent = auto ? '🔄 تلقائي: شغال' : '⏸ مثبّتة يدويًا'; b2.onclick = zkcAutoToggle; ac.appendChild(b2); } }
  if(frozen){
    const sn = data.zakatSnap[currentYear], fb = el('zkd-note');
    fb.style.cssText = 'background:rgba(14,138,90,.12);border:1px solid rgba(14,138,90,.4);border-radius:14px;padding:10px;font-weight:800;line-height:1.7;margin:0 2px 16px;color:var(--text);';
    fb.textContent = '🔒 زكاة ' + toArabicDigits(currentYear) + ' مثبّتة' + (sn && sn.est ? ' (تقدير من تواريخ الإضافة — اللي اتباع أو اتحذف قبل كده مش ظاهر، راجع الرقم)' : (sn && sn.ts ? ' بتاريخ ' + gFmt(new Date(sn.ts)) : '')) + ' — أي بيع أو خصم أو إضافة أو تعديل في الذهب بعد كده ما بيغيّرهاش.';
    fb.style.whiteSpace = 'pre-line';
    const ub = document.createElement('button'); ub.type = 'button'; ub.style.cssText = 'display:block;margin-top:8px;padding:8px 12px;border-radius:10px;border:1px solid var(--border,#cdd);background:#fff;color:#1c2430;font-weight:800;font-family:inherit;'; ub.textContent = currentYear < new Date().getFullYear() ? '🔄 إعادة التقدير من تواريخ الإضافة' : '🔓 إلغاء التثبيت وإعادة الحساب'; ub.onclick = zkUnfreeze; fb.appendChild(ub);
  }
  if(currentYear < new Date().getFullYear()){
    const pb = el('zkd-note'), lf = cmoZkLeft(currentYear), ry = new Date().getFullYear();
    pb.style.cssText = 'background:rgba(124,77,219,.10);border:1px solid rgba(124,77,219,.35);border-radius:14px;padding:10px;font-weight:800;line-height:1.7;margin:0 2px 16px;color:var(--text);';
    pb.textContent = '💸 سدّدت أو هتسدّد زكاة ' + toArabicDigits(currentYear) + ' دلوقتي؟ المبلغ بيتخصم من رأس مال ' + toArabicDigits(ry) + ' (الحالي) لأن رأس مال ' + toArabicDigits(currentYear) + ' عدّى، وبيتسجّل كسداد لزكاة ' + toArabicDigits(currentYear) + (c.zk > 0 ? ' — المتبقي: ' + fmt(lf) : '') + '.';
    const bt = document.createElement('button'); bt.type = 'button'; bt.style.cssText = 'display:block;margin-top:8px;padding:9px 14px;border-radius:10px;border:0;background:#7c4ddb;color:#fff;font-weight:900;font-family:inherit;cursor:pointer;';
    bt.textContent = '💸 سدّد زكاة ' + toArabicDigits(currentYear) + ' من رأس مال ' + toArabicDigits(ry); const yy = currentYear; bt.onclick = ()=> openCmOutZk(yy); pb.appendChild(bt);
  }
  // ١) الاستحقاق
  { const s1 = sec('zxS1', 1, 'موعد الاستحقاق', 'متى تجب الزكاة وحالتها');
    const di = zkDueInfo();
    if(di.state === 'unset'){
      const dt = zkDueText(di).filter(Boolean), b = el('zkd-due ' + di.state, undefined, s1);
      dt.forEach((ln, ix)=> el(ix === 0 ? 'h' : 'd', ln, b));
    } else {
      // 8439: كل سنة في مربع مستقل (بلون وإشارة ضوئية حسب حالتها)
      const mkYB = function(cls, d, pill, infoLines, btn, parent){
        const b = el('zkd-yb ' + cls, undefined, parent || s1);
        const top = el('yb-top', undefined, b); el('yb-led', undefined, top); el('yb-yr', 'زكاة ' + zkYear(d), top);
        const pl = document.createElement('div'); pl.className = 'yb-pill'; pl.textContent = pill; b.appendChild(pl);
        const dd = el('yb-date', undefined, b); const sm = document.createElement('small'); sm.textContent = '📅 موعد الاستحقاق'; dd.appendChild(sm); dd.appendChild(document.createTextNode(zkBoth(d)));
        infoLines.filter(Boolean).forEach(function(t){ el('yb-info', t, b); });
        if(btn){ const bt = document.createElement('button'); bt.type = 'button'; bt.textContent = btn[0]; bt.onclick = btn[1]; b.appendChild(bt); }
        return b;
      };
      // مربع السنة الأولى (الموعد الحالي/السابق)
      if(di.state === 'due') mkYB('due', di.due, '🔴 وجب إخراجها الآن', ['⚠️ تُخرج فور الوجوب — لا يجوز التأخير بدون عذر'], ['✅ تم إخراج زكاة هذا الموعد', ()=> zkMarkPaid(true)]);
      else if(di.state === 'paid'){
        const ba = mkYB('paid', di.due, '✅ تم إخراجها', [], ['↩️ تراجع', ()=> zkMarkPaid(false)]);
        try{ if(di.due.getFullYear() === currentYear - 1) zkPrevLines(di).forEach(function(t){ el('yb-info', t, ba); }); }catch(e){}
      }
      // مربع السنة التالية (الموعد القادم)
      const nd = Math.ceil((di.next - new Date()) / 864e5), nl = [];
      let ncls = 'prep', npill = '🔵 استعد — باقي ' + yFmt(nd) + ' يوم';
      if(nd <= 0){ ncls = 'due'; npill = '🔴 حلّ الموعد'; }
      else if(nd <= 30){ ncls = 'month'; npill = '🟠 باقي ' + zkRemainShort(di.next, nd) + ' — اقترب جدًا'; }
      else if(nd <= 183){ ncls = 'near'; npill = '🟡 اقترب — باقي ' + yFmt(nd) + ' يوم'; }
      if(di.state === 'paid'){
        if(di.winOpen) nl.push('🟢 تعجيل الزكاة متاح من ' + gFmt(di.due) + ' م حتى قبل ' + zkBoth(di.winEnd) + ' — باقي ' + yFmt(di.days) + ' يوم');
        else nl.push(zkLeftTxt(nd, di.next));
      } else if(di.state === 'wait'){ if(di.winOpen) nl.push('🟢 تعجيل الزكاة متاح الآن حتى قبل ' + zkBoth(di.winEnd)); }
      else nl.push('بعد إخراج زكاة ' + zkYear(di.due) + ' تقدر تعجّل هذه السنة');
      const bn = mkYB(ncls, di.next, npill, nl);
      if(di.state === 'wait'){ try{ const pl2 = zkPrevLines(di); if(pl2.length) pl2.forEach(function(t){ el('yb-info', t, bn); }); }catch(e){} }
      else if(!(di.state === 'paid' && di.due.getFullYear() === currentYear - 1)){ try{ const pl3 = zkPrevLines(di); if(pl3.length) pl3.forEach(function(t){ el('yb-info', t, bn); }); }catch(e){} }
    }
    const dr = el('zkd-date', undefined, s1); const lb = document.createElement('span'); lb.textContent = '📅 تاريخ استحقاق الزكاة (يتكرر كل سنة)'; dr.appendChild(lb);
    const inp = document.createElement('input'); inp.type = 'date'; inp.value = data.zakatStart || ''; inp.onchange = ()=> zkSetStart(inp.value); dr.appendChild(inp);
    if(data.zakatStart){
      const sdt = new Date(data.zakatStart + 'T12:00:00');
      if(!isNaN(sdt)){ const nx = zkDueAt(sdt, 1), dd = Math.round((nx - sdt) / 86400000);
        el('zkd-dateinfo', '📌 فهمت التاريخ: ' + zkBoth(sdt) + ' — الاستحقاق اللي بعده: ' + zkBoth(nx) + ' (بعد ' + yFmt(dd) + ' يوم)', s1); } }
    const sg = el('zkd-seg', undefined, s1);
    [['greg', '📅 ميلادي — ٢٫٥٧٧٪'], ['hij', '🌙 هجري — ٢٫٥٪']].forEach(([m, lbl])=>{ const bt = document.createElement('button'); bt.type = 'button'; bt.className = zkMode() === m ? 'on' : ''; bt.textContent = lbl; bt.onclick = ()=> zkSetMode(m); sg.appendChild(bt); });
  }
  // ٢) وعاء الزكاة
  { const s2 = sec('zxS2', 2, 'وعاء الزكاة', 'الأموال + الذهب اللي بتتحسب عليه الزكاة');
    sub('💰 أموالي', 'من رأس المال', s2);
    const g1 = el('zkd-grid', undefined, s2);
    const zkM = (c.zkMoney !== undefined) ? c.zkMoney : t.money, zkC = (t.zkCash !== undefined) ? t.zkCash : t.cash, zkB = (t.zkBank !== undefined) ? t.zkBank : t.bank;
    tile(g1, 'x', '💵', 'نقدي', fmt(zkC)); tile(g1, 'x', '🏦', 'بنوك وشهادات', fmt(zkB));
    tile(g1, 'violet zkd-wide', '💼', 'إجمالي أموالي (الداخل في الزكاة)', fmt(zkM), (c.exMoney > 0) ? ['🚫 مستبعد: ' + fmt(c.exMoney)] : []);
    if(c.exMoney > 0 || c.exGold > 0) el('zkd-note', '🚫 مستبعد من حساب الزكاة (حسب اختيارك للمجموعات والبنود): أموال ' + fmt(c.exMoney || 0) + ' · ذهب ' + fmt(c.exGold || 0) + '. تقدر ترجّعه من زرار 🕌 جنب المجموعة أو البند في صفحة أموال/ذهب.', s2);
    sub('⚖️ تحويل الذهب لعيار ٢٤', 'الجرام × العيار ÷ ٢٤', s2);
    const cv = el('zkd-conv', undefined, s2);
    const karats = Object.keys(c.kr).map(Number).filter(k=> c.kr[k] > 0).sort((a, b)=> b - a);
    [24, 21, 18].forEach(k=>{ if(karats.indexOf(k) < 0) karats.push(k); });
    karats.sort((a, b)=> b - a).forEach(k=>{
      const g = c.kr[k] || 0, eq = g * k / 24, r = el('zkd-cr' + (g ? '' : ' z'), undefined, cv);
      el('a', 'عيار ' + toArabicDigits(k || '؟'), r); el('m', k === 24 ? f2(g) + ' جم' : f2(g) + ' جم × ' + toArabicDigits(k) + '/٢٤', r); el('b', f2(eq) + ' جم', r);
    });
    const tr = el('zkd-cr tot', undefined, cv); el('a', 'إجمالي عيار ٢٤ المكافئ', tr); el('m', '', tr); el('b', f2(c.eqAll) + ' جم', tr);
    sub('🪙 الذهب حسب النوع', (c.live ? 'بسعر بيع جرام ٢٤: ' + fmt(c.p24) : 'بسعر الشراء (السعر الحالي غير متاح)') + ' — دوس على النوع لتضمينه أو استبعاده', s2);
    const g2 = el('zkd-grid g3', undefined, s2);
    [['jewel', '💍', 'زينة'], ['save', '💰', 'ادخار'], ['other', '📦', 'خلافه']].forEach(([k, ic, lb])=>{
      const b = c.bk[k];
      tile(g2, 'gold g3 tap ' + (_zkc[k] ? 'on' : 'off'), ic, lb, f2(b.e) + ' جم', ['عيار ٢٤ (فعلي ' + f2(b.g) + ')', fmt(b.v) + (_zkc[k] ? ' ✓' : ' ✗')], ()=> zkcToggle(k));
    });
    const g3 = el('zkd-grid', undefined, s2); g3.style.marginTop = '10px';
    tile(g3, 'gold zkd-wide', '🪙', 'الذهب الداخل في حساب الزكاة', fmt(c.goldIn), [f2(c.eqIn) + ' جم عيار ٢٤' + (c.live ? ' × ' + fmt(c.p24) : ''), 'من إجمالي ذهب ' + fmt(c.goldAll)]);
    sub('🧮 المعادلة النهائية', undefined, s2);
    const eq = el('zx-eq', undefined, s2);
    [['أموال', fmt(zkM), ''], ['+', '', 'op'], ['ذهب', fmt(c.goldIn), ''], ['=', '', 'op'], ['الوعاء', fmt(c.base), 'm'], ['×', '', 'op'], ['النسبة', zkRateTxt(), ''], ['الزكاة = الوعاء × النسبة', fmt(c.zk), 'r']].forEach(([lb, v, k])=>{ const d = el(k === 'op' ? 'op' : 'p ' + k, undefined, eq); if(k === 'op') d.textContent = lb; else { el('l', lb, d); el('v', v, d); } });
  }
  // ٣) النصاب
  { const s3 = sec('zxS3', 3, 'النصاب والحول', 'هل مالك بلغ النصاب؟');
    if(c.live){
      const nis = cgInt(85 * c.p24), ok = c.base >= nis, r = nis > 0 ? Math.min(100, Math.round(c.base / nis * 100)) : 0;
      const nb = el('zx-nis ' + (ok ? 'ok' : 'no'), undefined, s3);
      el('h', ok ? '✅ بلغ النصاب' : '⚠️ أقل من النصاب', nb);
      el('d', 'وعاء الزكاة ' + fmt(c.base) + ' · النصاب ≈ ' + fmt(nis) + ' ج (٨٥ جم عيار ٢٤)', nb);
      const bb = el('zx-bar', undefined, nb); const bj = document.createElement('i'); bj.style.width = r + '%'; bb.appendChild(bj);
      el('d', ok ? 'مالك أعلى من النصاب بـ ' + fmt(c.base - nis) : 'ناقص ' + fmt(nis - c.base) + ' عشان تبلغ النصاب', nb);
    } else el('zkd-note', 'الزكاة تجب لو بلغ المال النصاب (٨٥ جم ذهب عيار ٢٤) ومرّت عليه سنة كاملة. (سعر الذهب الحالي غير متاح لحساب النصاب بالجنيه)', s3);
    if(c.live) el('zx-law', '⏳ الزكاة تجب بعد مرور سنة (حول) كاملة على المال وهو بالغ النصاب.', s3);
  }
  // ٤) الحكم الشرعي
  { const s4 = sec('zxS4', 4, 'الحكم الشرعي', 'حسب فتاوى دار الإفتاء المصرية');
    [['📅', 'الأصل الحول الهجري بنسبة ٢٫٥٪، ويجوز الحول الميلادي بنسبة ٢٫٥٧٧٪ تعويضًا عن فرق ١١ يوم (فتوى ٨١٢٤).'],
     ['🟢', 'تعجيل الزكاة قبل موعدها جائز (حتى على أقساط) إذا بلغ المال النصاب، وتراجع المبلغ عند الموعد وتزيد الفرق لو زاد مالك.'],
     ['🔴', 'لا يجوز تأخير الزكاة بعد حلول موعدها ولا تقسيطها بعده إلا لعذر قاهر، وتُخرج كاملة فورًا.'],
     ['ℹ️', 'هذا حساب تقريبي للمساعدة، ولو عندك حالة خاصة اسأل جهة فتوى.']].forEach(([ic, tx])=>{ const d = el('zx-law', undefined, s4); el('i', ic, d); el('t', tx, d); });
  }
}
function openMsSummary(){
  const box = document.getElementById('msList'); box.innerHTML = '';
  let tot = 0;
  MONTHS.forEach((n, i)=>{
    const v = monthExpenses(i); tot += v;
    const d = document.createElement('div'); d.className = 'gi-row';
    d.innerHTML = '<span>📅</span><b></b><span></span>';
    d.children[1].textContent = n; d.children[2].textContent = v > 0 ? fmt(v) : '—';
    if(v <= 0) d.style.opacity = '.55';
    box.appendChild(d);
  });
  document.getElementById('msSumTotal').textContent = fmt(tot);
  document.getElementById('msTitle').textContent = '🗓️ ملخص المصروفات — ' + toArabicDigits(currentYear);
  document.getElementById('msOverlay').classList.add('open');
}
function closeMsSummary(){ document.getElementById('msOverlay').classList.remove('open'); }
function capRaw(){ if(!Array.isArray(data.capital)) data.capital = []; return data.capital; }
function capIsPast(){ return !!currentYear && currentYear < new Date().getFullYear(); }
// ===== لقطة رأس المال لكل سنة: السنة اللي عدّت بترجع بحساباتها (رأس مال + إجماليات)، للرجوع فقط =====
function capSnapObj(y){
  if(!data.capSnap || typeof data.capSnap !== 'object') data.capSnap = {};
  let sn = data.capSnap[y];
  if(!sn){   // سنة عدّت من غير لقطة: تقدير من تواريخ إضافة البنود (اللي اتباع أو اتحذف قبل كده مش ظاهر) وبيتثبّت
    const end = new Date(y, 11, 31, 23, 59, 59, 999).getTime();
    const list = JSON.parse(JSON.stringify(capRaw().filter(function(x){ return !((opsMs(x.date) || 0) > end); })));
    sn = {list: list, totals: capTotalsCalc(list, end), ts: Date.now(), est: true};
    data.capSnap[y] = sn;
    try{ localStorage.setItem('budget_data_v1', JSON.stringify(data)); }catch(e){}
  }
  return sn;
}
// لقطة السنة الحالية بتتحدّث مع كل حفظ، وهي اللي بتبقى «رأس مال آخر السنة» لما السنة تعدّي
function capSnapLive(){
  const ry = new Date().getFullYear();
  if(!data.capSnap || typeof data.capSnap !== 'object') data.capSnap = {};
  const list = capRaw(), js = JSON.stringify(list), cur = data.capSnap[ry];
  if(cur && !cur.est && cur.list && JSON.stringify(cur.list) === js && Date.now() - cur.ts < 6 * 3600 * 1000) return;
  data.capSnap[ry] = {list: JSON.parse(js), totals: capTotalsCalc(list), ts: Date.now(), est: false};
}
function capList(){ return capIsPast() ? capSnapObj(currentYear).list : capRaw(); }
const capCatOf = x => x.cat === 'gold' ? 'gold' : 'money';
const capSubOf = x => x.sub === 'bank' ? 'bank' : (x.sub === 'pension' ? 'pension' : 'cash');
function capZkIn(x){   // هل البند داخل في حساب الزكاة؟ (يتحكم فيه البند نفسه أو مجموعته)
  if(!x || x.noZk === true) return false;
  if(x.grp){ const g = (Array.isArray(data.capitalGroups) ? data.capitalGroups : []).find(q=> q.id === x.grp); if(g && g.noZk === true) return false; }
  return true;
}
function capTotals(){ return capIsPast() ? capSnapObj(currentYear).totals : capTotalsCalc(capRaw()); }
function capTotalsCalc(arr, asOf){
  const mo = arr.filter(x=> capCatOf(x) === 'money'), go = arr.filter(x=> capCatOf(x) === 'gold');
  const now0 = asOf ? new Date(asOf) : new Date(), eod0 = new Date(now0.getFullYear(), now0.getMonth(), now0.getDate(), 23, 59, 59, 999);
  const bankItems = mo.filter(x=> capSubOf(x) === 'bank'), penItems = mo.filter(x=> capSubOf(x) === 'pension');
  // الفوايد اللي مش بتتحوّل بتتضاف للرصيد، واللي بتتحوّل وتتصرف ما بتتضافش. والمعاش المحوّل بيتخصم
  const bankAdded = cgInt(bankItems.filter(x=> ikEver(x)).reduce((a,x)=> a + bankPoolRaw(x, eod0), 0));   // فوايد ما اتحوّلتش: بتتضاف لرصيد البنك
  const penPaid = cgRound(penItems.reduce((a,x)=> a + (penActive(x, eod0.getFullYear(), eod0.getMonth()) && penDueOf(x, eod0.getFullYear(), eod0.getMonth()) <= eod0 && (penToGen(x, eod0.getFullYear(), eod0.getMonth()) || penDepOn(x, eod0.getFullYear(), eod0.getMonth())) ? (Number(x.amount) || 0) : 0), 0));
  const cash = giSum(mo.filter(x=> capSubOf(x) === 'cash')), bank = giSum(bankItems) + bankAdded;
  const pension = giSum(penItems) - penPaid;   // معاش شهري: مش داخل في إجمالي رأس المال
  const penMonthly = giSum(penItems);           // قيمة المعاش الشهرية كاملة (اللي بتظهر في المربع) حتى بعد ما يتحوّل أو يتحط في الحساب
  const grams = go.reduce((a,x)=> a + (Number(x.grams)||0), 0);
  const goldBuy = cgInt(giSum(go)), goldNow = (typeof glBase24 === 'function' && glBase24() > 0) ? go.reduce((a,x)=> a + cgInt((Number(x.grams) || 0) * glSellPpg(x.karat)), 0) : goldBuy;   // الذهب في رأس المال بسعر البيع الحالي (لو السعر متاح) وإلا بسعر الشراء
  const zi = mo.filter(capZkIn), ziBank = zi.filter(x=> capSubOf(x) === 'bank');
  const zkCash = giSum(zi.filter(x=> capSubOf(x) === 'cash'));
  const zkBank = giSum(ziBank) + cgInt(ziBank.filter(x=> ikEver(x)).reduce((a,x)=> a + bankPoolRaw(x, eod0), 0));
  return {zkCash, zkBank, zkMoney: zkCash + zkBank, money: cash + bank, cash, bank, pension, penMonthly, bankAdded, penPaid, gold: goldNow, goldBuy, grams, all: cash + bank + goldNow};
}
function capPastBar(){
  const wrap = document.querySelector('.zk-wrap.yr-cap'); if(!wrap || !wrap.parentNode) return;
  let bar = document.getElementById('capPastBar');
  if(!capIsPast()){ if(bar) bar.remove(); return; }
  const sn = capSnapObj(currentYear);
  if(!bar){ bar = document.createElement('div'); bar.id = 'capPastBar'; bar.style.cssText = 'max-width:640px;margin:6px auto 10px;padding:10px 14px;border-radius:14px;background:rgba(80,90,110,.12);border:1px solid rgba(80,90,110,.35);font-weight:800;line-height:1.7;text-align:center;font-size:calc(13px * var(--fs,1));'; wrap.parentNode.insertBefore(bar, wrap); }
  else if(bar.nextSibling !== wrap) wrap.parentNode.insertBefore(bar, wrap);
  bar.textContent = '📁 سنة ' + toArabicDigits(currentYear) + ' — رأس المال والزكاة بحساباتها (مثبّت' + (sn.est ? ' — تقدير من تواريخ الإضافة، راجع الأرقام' : ' بتاريخ ' + gFmt(new Date(sn.ts))) + '). أي تعديل في بنود «أموال» (حساب / فايدة / مبلغ) من هنا بيأثر على السنة دي بس، ومن السنة الحالية بيسري من يوم التعديل.';
}
function unitHtml(str){
  str = String(str == null ? '' : str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  return str.replace(/\s*(ج\.م|جم)\s*$/, function(m, u){ return '<small class="cur-u">' + u + '</small>'; });
}
function renderCap(){
  try{ capPastBar(); }catch(e){}
  const el = document.getElementById('capAmt'); if(!el) return;
  const t = capTotals();
  const CUR = ' ج.م';
  el.innerHTML = unitHtml(fmt(t.all) + CUR);
  document.getElementById('capMoney').innerHTML = unitHtml(fmt(t.money) + CUR);
  document.getElementById('capGold').innerHTML = unitHtml(fmt(t.gold) + CUR);
  const rowsInto = (id, arr)=>{ const e = document.getElementById(id); if(!e) return; e.innerHTML = ''; arr.forEach(([l, v])=>{ const r = document.createElement('span'); r.className = 'r'; const a = document.createElement('span'); a.textContent = l; const b = document.createElement('b'); b.innerHTML = unitHtml(v); r.appendChild(a); r.appendChild(b); e.appendChild(r); }); };
  rowsInto('capMoneySplit', (t.cash > 0 || t.bank > 0) ? [['💵 نقدي', fmt(t.cash) + CUR], ['🏦 بنوك', fmt(t.bank) + CUR]] : []);
  rowsInto('capGoldSplit', t.grams > 0 ? [['⚖️ الوزن', fmt(Math.round(t.grams * 100) / 100) + ' جم']] : []);
  { const ks = goldKaratStats(goldPieces()), kb = document.getElementById('capGoldKarat'); kb.innerHTML = '';
    if(t.grams > 0) [24, 21, 18].forEach(k=>{ const c = document.createElement('span'); const a = document.createElement('small'); a.textContent = 'عيار ' + toArabicDigits(k); const b = document.createElement('b'); b.innerHTML = unitHtml(fmt(Math.round(ks[k] * 100) / 100) + ' جم'); c.appendChild(a); c.appendChild(b); kb.appendChild(c); }); }
  const mp = t.all > 0 ? Math.round(t.money / t.all * 100) : 0, lab = ' من رأس المال';
  document.getElementById('capMoneyPct').textContent = t.all > 0 ? toArabicDigits(mp) + '٪' + lab : '';
  document.getElementById('capGoldPct').textContent = t.all > 0 ? toArabicDigits(100 - mp) + '٪' + lab : '';
  { const pe = document.getElementById('capGoldPnl'); if(pe){ const g = goldPnl(); pe.className = 'c2-pnl ' + (g.pnl >= 0 ? 'up' : 'down'); pe.innerHTML = g.ok ? unitHtml('📈 ' + (g.pnl >= 0 ? 'ربح ' : 'خسارة ') + glSigned(g.pnl) + CUR) : ''; } }
  try{ capZigRender(); }catch(e){}
  try{ if(typeof renderZM === 'function') renderZM(); const zo = document.getElementById('zkcOverlay'); if(zo && zo.classList.contains('open')) renderZkCalc(); }catch(e){}   // الزكاة بتتجدد تلقائي مع أي تغيير في رأس المال
}
function toggleCapCards(){ document.getElementById('yrCap').classList.toggle('open'); }
function openCapChoose(){ document.getElementById('capChooseOverlay').classList.add('open'); }
function closeCapChoose(){ document.getElementById('capChooseOverlay').classList.remove('open'); }
// ===== أشهر رأس المال: تصفّح شهر بشهر (أموال + ذهب بحساباتهم) — للعرض فقط، من غير ما يغيّر أي بيانات =====
let _cmvY = null, _cmvM = null, _cmvD = null;

// ===== سياق الشهر: لما تفتح «أموال» أو «ذهب» من شاشة الأشهر، الصفحة الحقيقية بتشتغل على الشهر ده =====
// الشهر الحالي = شغل عادي بالكامل. شهر عدّى = نفس الصفحة بحسابات آخر الشهر (للاطلاع، من غير ما يتغيّر أي بيان).
var _mv = null, _mvPending = null, _mvCache = null;
function mvPast(){
  if(!_mv) return null;
  const n = new Date(), dd = cmvDayOf(_mv.y, _mv.m, _mv.d), sel = new Date(_mv.y, _mv.m, dd), today = new Date(n.getFullYear(), n.getMonth(), n.getDate());
  if(sel >= today) return null;
  const k = _mv.y + '-' + _mv.m + '-' + dd; if(_mvCache && _mvCache.k === k) return _mvCache.s;
  let sn = null; try{ sn = cmvSnap(_mv.y, _mv.m, dd); }catch(e){ console.error(e); }
  _mvCache = {k: k, s: sn}; return sn;
}
// الشهر اللي عدّى في السنة الحالية بقى قابل للتعديل (إضافة / ✏️ / 🗑) — والتعديل على البيانات الحقيقية
function mvEd(){ try{ return !!(mvPast() && _mv && _mv.y === new Date().getFullYear() && !capIsPast()); }catch(e){ return false; } }
function mvInputDate(){   // تاريخ نماذج الإضافة: اليوم المعروض في الشهر القديم، وإلا النهارده
  try{ if(_mv && mvPast()) return dateToInputValue(new Date(_mv.y, _mv.m, cmvDayOf(_mv.y, _mv.m, _mv.d), 12).getTime()); }catch(e){}
  return dateToInputValue(Date.now());
}
function mvRealOf(x){ if(x && _mv && mvPast()){ const r = capRaw().find(function(z){ return z && z.id === x.id; }); if(r) return r; } return x; }   // نسخة الشهر → البند الحقيقي
function mvSetMaxDate(){ const lim = mvEd() ? mvInputDate() : ''; ['cmDate', 'cgDate'].forEach(function(id){ const e = document.getElementById(id); if(e) e.max = lim; }); }
function cmvOpenMoney(){ _mvPending = {y: _cmvY, m: _cmvM, d: _cmvD}; openCapMoney(); }
function cmvOpenGold(){ _mvPending = {y: _cmvY, m: _cmvM, d: _cmvD}; openCapGold(); }
function mvGo(d){
  if(!_mv) return;
  let y = _mv.y, m = _mv.m + d; if(m < 0){ m = 11; y--; } if(m > 11){ m = 0; y++; }
  if(y < cmvMinYear() || cmvIsFuture(y, m)) return;
  _mv = {y: y, m: m, d: null}; _mvCache = null; _cmvY = y; _cmvM = m; _cmvD = null;
  mvRefresh();
}
function mvDayGo(dlt){
  if(!_mv) return;
  const r = cmvStep(_mv.y, _mv.m, _mv.d, dlt); if(!r) return;
  _mv = {y: r.y, m: r.m, d: r.d}; _mvCache = null; _cmvY = r.y; _cmvM = r.m; _cmvD = r.d;
  mvRefresh();
}
function mvRefresh(){
  try{ if(document.getElementById('capMoneyOverlay').classList.contains('open')) renderCapMoney(); }catch(e){ console.error(e); }
  try{ if(document.getElementById('capGoldOverlay').classList.contains('open')) renderCapGold(); }catch(e){ console.error(e); }
}
function mvAfterClose(){
  if(!_mv) return;
  const o = function(id){ const e = document.getElementById(id); return !!(e && e.classList.contains('open')); };
  if(o('capMoneyOverlay') || o('capGoldOverlay')) return;
  _mv = null; _mvCache = null; mvBarRender();
  try{ if(o('capMonthsOverlay')) renderCapMonths(); }catch(e){}
}
function mvLeave(){ closeCapMoney(); closeCapGold(); }
function mvBarRender(){
  [['capMoneyOverlay', 'mvBarM', 'h3'], ['capGoldOverlay', 'mvBarG', '.gd-top']].forEach(function(o){
    const root = document.getElementById(o[0]); if(!root) return;
    let bar = document.getElementById(o[1]);
    if(!_mv){ if(bar) bar.remove(); root.classList.remove('mv-ro'); root.classList.remove('mv-ed'); mvSetMaxDate(); return; }
    const past = !!mvPast(), ed = past && mvEd(); root.classList.toggle('mv-ro', past && !ed); root.classList.toggle('mv-ed', ed); mvSetMaxDate();
    if(!bar){ const a = root.querySelector(o[2]); if(!a) return; bar = document.createElement('div'); bar.id = o[1]; bar.className = 'mv-bar'; a.parentNode.insertBefore(bar, a.nextSibling); }
    bar.innerHTML = '';
    const dd = cmvDayOf(_mv.y, _mv.m, _mv.d), mnY = cmvMinYear(), canPrev = !(_mv.y < mnY || (_mv.y === mnY && _mv.m === 0)), canNext = !cmvIsFuture(_mv.m === 11 ? _mv.y + 1 : _mv.y, (_mv.m + 1) % 12);
    const r1 = cmvEl('div', 'r'), r2 = cmvEl('div', 'r r2');
    const pv = cmvEl('button', '', '▸'); pv.type = 'button'; pv.disabled = !canPrev; pv.onclick = function(){ mvGo(-1); };
    const nx = cmvEl('button', '', '◂'); nx.type = 'button'; nx.disabled = !canNext; nx.onclick = function(){ mvGo(1); };
    const tt = cmvEl('div', 't'); tt.appendChild(cmvEl('small', '', past ? (ed ? '✏️ شهر عدّى — تضيف وتعدّل وتحذف (الأرقام في آخر اليوم ده)' : '🔒 للاطلاع — الأرقام في آخر اليوم ده') : '✏️ النهارده — شغل عادي'));
    const bk = cmvEl('button', '', '▦ الأشهر'); bk.type = 'button'; bk.onclick = mvLeave;
    r1.appendChild(tt);
    const dp = cmvEl('button', '', '▸ قبله'); dp.type = 'button'; dp.disabled = !cmvStep(_mv.y, _mv.m, dd, -1); dp.onclick = function(){ mvDayGo(-1); };
    const dn = cmvEl('button', '', 'بعده ◂'); dn.type = 'button'; dn.disabled = !cmvStep(_mv.y, _mv.m, dd, 1); dn.onclick = function(){ mvDayGo(1); };
    { const bd = cmvEl('b', 'cmv-bigd'); bd.appendChild(cmvEl('span', 'n', toArabicDigits(dd))); bd.appendChild(cmvEl('span', 'mn2', MONTHS[_mv.m] + ' ' + toArabicDigits(_mv.y))); r2.appendChild(dp); r2.appendChild(bd); r2.appendChild(dn); }
    bar.appendChild(r1); bar.appendChild(r2);
  });
}
function cmvRY(){ return new Date().getFullYear(); }
function cmvMinYear(){
  let mn = cmvRY();
  try{ capRaw().forEach(function(x){ const d = opsMs(x && x.date); if(d){ const yy = new Date(d).getFullYear(); if(yy > 1990 && yy < mn) mn = yy; } }); }catch(e){}
  try{ Object.keys(data.capSnap || {}).forEach(function(k){ const yy = Number(k); if(yy > 1990 && yy < mn) mn = yy; }); }catch(e){}
  return mn;
}
function cmvSrc(y){ return y < cmvRY() ? cmSnapAt(y).list : capRaw(); }
function cmvDim(y, m){ return new Date(y, m + 1, 0).getDate(); }
function cmvDefDay(y, m){ const n = new Date(); return (y === n.getFullYear() && m === n.getMonth()) ? n.getDate() : cmvDim(y, m); }
function cmvDayOf(y, m, d){ const df = cmvDefDay(y, m); return d != null ? Math.max(1, Math.min(d, df)) : df; }
function cmvEnd(y, m, d){ return new Date(y, m, cmvDayOf(y, m, d), 23, 59, 59, 999); }
// يوم قبل/بعد: بيرجّع {y,m,d} أو null لو برّه المدى (قبل أول بيانات أو بعد النهارده)
function cmvStep(y, m, d, dlt){
  const t = new Date(y, m, cmvDayOf(y, m, d) + dlt), n = new Date(), today = new Date(n.getFullYear(), n.getMonth(), n.getDate());
  if(t > today || t.getFullYear() < cmvMinYear()) return null;
  return {y: t.getFullYear(), m: t.getMonth(), d: t.getDate()};
}
function cmvIsFuture(y, m){ const n = new Date(); return y > n.getFullYear() || (y === n.getFullYear() && m > n.getMonth()); }
// صورة رأس المال آخر الشهر: البنود اللي اتضافت لحد آخره، وأرصدة الحسابات من غير الإيداعات اللي جت بعده
function cmvSnap(y, m, d){
  const E = cmvEnd(y, m, d), et = E.getTime();
  const list = cmvSrc(y).filter(function(x){ return x && !((opsMs(x.date) || 0) > et); }).map(function(x){
    if(capCatOf(x) === 'money' && capSubOf(x) === 'bank' && Array.isArray(x.chg) && x.chg.length){
      const c = Object.assign({}, x); c.amount = Math.round(bankAmtAt(x, E) * 100) / 100;
      c.chg = x.chg.filter(function(q){ const eff = (q && typeof q.id === 'string' && q.id.indexOf('cd:') === 0) ? (Number(q.e) || q.t) : q.t; return !(eff > et); });   // بنشيل الإيداعات اللي بعد الشهر عشان الفايدة ما تتخصمش مرتين
      return c;
    }
    if(capCatOf(x) === 'money' && capSubOf(x) === 'pension' && Array.isArray(x.rv) && x.rv.length){ const c = Object.assign({}, x); c.amount = penAmtAt(x, penDueOf(x, E.getFullYear(), E.getMonth())); return c; }   // المعاش بمبلغ الشهر ده مش المبلغ الحالي
    return x;
  });
  let t; try{ t = capTotalsCalc(list, et); }catch(e){ console.error(e); t = {all: 0, money: 0, cash: 0, bank: 0, bankAdded: 0, gold: 0, goldBuy: 0, grams: 0, pension: 0, penMonthly: 0}; }
  return {y: y, m: m, d: E.getDate(), E: E, list: list, t: t};
}
function cmvIntOf(x, y, m, E){
  try{
    if(capSubOf(x) !== 'bank' || !bankActive(x, y, m)) return null;
    const due = bankDueOf(x, y, m), amt = bankMonthlyAt(x, due);
    if(!(amt > 0)) return null;
    return {amt: amt, due: due, got: due <= E};
  }catch(e){ return null; }
}
function cmvEl(tag, cls, txt){ const e = document.createElement(tag); if(cls) e.className = cls; if(txt !== undefined) e.textContent = txt; return e; }
function cmvK(n){ n = Math.abs(Number(n) || 0); let s; if(n >= 1e6) s = (n / 1e6).toFixed(n >= 1e7 ? 0 : 1).replace(/\.0$/, '') + 'م'; else if(n >= 1e3) s = Math.round(n / 1e3) + 'ك'; else s = String(Math.round(n)); return toArabicDigits(s); }
function cmvTop(){ try{ document.querySelector('#capMonthsOverlay .modal-box').scrollTop = 0; }catch(e){} }
function openCapMonths(){
  const ry = cmvRY(); let y = Math.min(Number(currentYear) || ry, ry); const mn = cmvMinYear(); if(y < mn) y = mn;
  _cmvY = y; _cmvM = null; _cmvD = null; renderCapMonths();
  document.getElementById('capMonthsOverlay').classList.add('open'); cmvTop();
}
function closeCapMonths(){ document.getElementById('capMonthsOverlay').classList.remove('open'); }
function cmvShiftYear(d){ const y = _cmvY + d; if(y < cmvMinYear() || y > cmvRY()) return; _cmvY = y; renderCapMonths(); }
function cmvOpenMonth(m){ _cmvM = m; _cmvD = null; renderCapMonths(); cmvTop(); }
function cmvBackGrid(){ _cmvM = null; renderCapMonths(); cmvTop(); }
function cmvGo(d){
  let y = _cmvY, m = _cmvM + d; if(m < 0){ m = 11; y--; } if(m > 11){ m = 0; y++; }
  if(y < cmvMinYear() || cmvIsFuture(y, m)) return;
  _cmvY = y; _cmvM = m; _cmvD = null; renderCapMonths(); cmvTop();
}
function cmvDayGo(dlt){ const r = cmvStep(_cmvY, _cmvM, _cmvD, dlt); if(!r) return; _cmvY = r.y; _cmvM = r.m; _cmvD = r.d; renderCapMonths(); }
function cmvDaySet(d){ _cmvD = d; renderCapMonths(); }
function renderCapMonths(){
  const box = document.getElementById('cmvBody'); if(!box) return; box.innerHTML = '';
  const wrap = cmvEl('div', 'cmv-wrap'); box.appendChild(wrap);
  try{ if(_cmvM === null) cmvRenderGrid(wrap); else cmvRenderMonth(wrap); }
  catch(e){ console.error(e); wrap.appendChild(cmvEl('div', 'cmv-empty', 'حصل خطأ في عرض الشهر — جرّب تاني')); }
}
function cmvRenderGrid(wrap){
  const y = _cmvY, mnY = cmvMinYear(), ry = cmvRY(), now = new Date();
  const ttl = cmvEl('h3', 'cmv-title', '💼 رأس المال — أشهر السنة'); ttl.appendChild(cmvEl('small', '', 'دوس على أي شهر تفتح أمواله وذهبه وتعدّل فيهم'));
  wrap.appendChild(ttl);
  const bar = cmvEl('div', 'cmv-bar');
  const older = cmvEl('button', 'cmv-btn', '▸ ' + toArabicDigits(y - 1)); older.type = 'button'; older.disabled = y <= mnY; older.onclick = function(){ cmvShiftYear(-1); };
  const newer = cmvEl('button', 'cmv-btn', toArabicDigits(y + 1) + ' ◂'); newer.type = 'button'; newer.disabled = y >= ry; newer.onclick = function(){ cmvShiftYear(1); };
  bar.appendChild(older); bar.appendChild(cmvEl('b', '', toArabicDigits(y))); bar.appendChild(newer); wrap.appendChild(bar);
  const grid = cmvEl('div', 'cmv-grid');
  for(let m = 0; m < 12; m++){
    const fut = cmvIsFuture(y, m), s = fut ? null : cmvSnap(y, m), has = !!(s && (s.t.all > 0 || s.t.money > 0));
    const c = cmvEl('button', 'cmv-card' + (fut ? ' off' : '') + (y === now.getFullYear() && m === now.getMonth() ? ' now' : '') + (!fut && !has ? ' nod' : '')); c.type = 'button';
    c.style.setProperty('--i', m); c.style.setProperty('--h', (m * 30 + 200) % 360);
    c.appendChild(cmvEl('span', 'mn', MONTHS[m]));
    c.appendChild(cmvEl('b', 'am', fut ? '—' : (has ? fmt(cgInt(s.t.all)) : '—')));
    c.appendChild(cmvEl('span', 'sm', fut ? 'لسه' : (has ? '💵 ' + cmvK(s.t.money) + ' · 🪙 ' + cmvK(s.t.gold) : 'مفيش بنود')));
    if(!fut) c.onclick = (function(mm){ return function(){ cmvOpenMonth(mm); }; })(m);
    grid.appendChild(c);
  }
  wrap.appendChild(grid);
  wrap.appendChild(cmvEl('div', 'cmv-note', '📅 رأس المال كل شهر = البنود اللي اتضافت لحد آخره وأرصدة الحسابات في نهايته. اللي اتباع أو اتحذف قبل كده مش بيظهر، والذهب بسعر البيع الحالي. دوس على أي شهر تفتحه وتعدّل فيه (إضافة / ✏️ / 🗑) — التعديل على البيانات الحقيقية وبيتحسب في الشهور اللي بعده.'));
}
function cmvRow(x, s, nested){
  const sub = capSubOf(x), r = cmvEl('div', 'cmv-row' + (nested ? ' nested' : '')), tp = cmvEl('div', 'tp');
  tp.appendChild(cmvEl('span', '', sub === 'bank' ? (x.isCert ? '📜' : (x.isSub ? '🗂' : '🏦')) : (sub === 'pension' ? '💳' : '💵')));
  tp.appendChild(cmvEl('span', 'nm', x.name || '—'));
  tp.appendChild(cmvEl('b', 'vl', fmt(x.amount))); r.appendChild(tp);
  const tags = [];
  if(sub === 'bank'){ tags.push(x.isCert ? 'شهادة' : (x.isSub ? 'حساب فرعي' : (x.isAcc ? (x.accType === 'current' ? 'حساب جاري' : 'حساب توفير') : 'بنك'))); if(Number(x.rate) > 0) tags.push('فايدة ' + toArabicDigits(Number(x.rate)) + '٪ سنويًا'); }
  else if(sub === 'pension') tags.push('معاش شهري — مش داخل في الإجمالي');
  else tags.push('نقدي');
  try{ if(x.grp){ const g = capGroups().find(function(q){ return q.id === x.grp; }); if(g) tags.push('📁 ' + g.name); } }catch(e){}
  const d = opsMs(x.date); if(d) tags.push((sub === 'bank' ? 'من ' : 'بتاريخ ') + gFmt(new Date(d)));
  r.appendChild(cmvEl('div', 'tg', tags.join(' · ')));
  if(sub === 'bank'){
    const ie = cmvIntOf(x, s.y, s.m, s.E);
    if(ie) r.appendChild(cmvEl('div', 'it' + (ie.got ? '' : ' wait'), (ie.got ? '✅ فايدة ' : '⏳ فايدة ') + MONTHS[s.m] + ': ' + fmt(cgInt(ie.amt)) + ' · يوم ' + toArabicDigits(ie.due.getDate())));
  }
  return r;
}
function cmvRenderMonth(wrap){
  const y = _cmvY, m = _cmvM, s = cmvSnap(y, m, _cmvD), t = s.t, now = new Date(), isNow = y === now.getFullYear() && m === now.getMonth() && s.d === now.getDate();
  const mnY = cmvMinYear(), canPrev = !(y < mnY || (y === mnY && m === 0)), canNext = !cmvIsFuture(m === 11 ? y + 1 : y, (m + 1) % 12);
  const ttl = cmvEl('h3', 'cmv-title', '🗓 ' + MONTHS[m] + ' ' + toArabicDigits(y));
  ttl.appendChild(cmvEl('small', '', isNow ? 'النهارده (' + gFmt(s.E) + ')' : 'الأرقام في آخر يوم ' + toArabicDigits(s.d) + ' (' + gFmt(s.E) + ')'));
  wrap.appendChild(ttl);
  const bar = cmvEl('div', 'cmv-bar');
  const pv = cmvEl('button', 'cmv-btn', '▸ الشهر اللي قبله'); pv.type = 'button'; pv.disabled = !canPrev; pv.onclick = function(){ cmvGo(-1); };
  const gr = cmvEl('button', 'cmv-btn', '▦ كل الأشهر'); gr.type = 'button'; gr.onclick = cmvBackGrid;
  const nx = cmvEl('button', 'cmv-btn', 'اللي بعده ◂'); nx.type = 'button'; nx.disabled = !canNext; nx.onclick = function(){ cmvGo(1); };
  // التنقل يوم يوم بس
  { const db = cmvEl('div', 'cmv-bar cmv-dbar');
    const dp = cmvEl('button', 'cmv-btn', '▸ قبله'); dp.type = 'button'; dp.disabled = !cmvStep(y, m, s.d, -1); dp.onclick = function(){ cmvDayGo(-1); };
    const dn = cmvEl('button', 'cmv-btn', 'بعده ◂'); dn.type = 'button'; dn.disabled = !cmvStep(y, m, s.d, 1); dn.onclick = function(){ cmvDayGo(1); };
    db.appendChild(dp); { const bd = cmvEl('b', 'cmv-bigd'); bd.appendChild(cmvEl('span', 'n', toArabicDigits(s.d))); bd.appendChild(cmvEl('span', 'mn2', MONTHS[m] + ' ' + toArabicDigits(y))); if(isNow) bd.appendChild(cmvEl('span', 'td', 'النهارده')); db.appendChild(bd); } db.appendChild(dn); wrap.appendChild(db);
    const strip = cmvEl('div', 'cmv-days'), last = cmvDefDay(y, m);
    for(let dd = 1; dd <= last; dd++){ const c = cmvEl('button', 'cmv-day' + (dd === s.d ? ' on' : ''), toArabicDigits(dd)); c.type = 'button'; c.onclick = (function(x){ return function(){ cmvDaySet(x); }; })(dd); strip.appendChild(c); }
    wrap.appendChild(strip);
    setTimeout(function(){ try{ const on = strip.querySelector('.on'); if(on) strip.scrollLeft = on.offsetLeft - strip.clientWidth / 2 + on.clientWidth / 2; }catch(e){} }, 0); }
  // الإجمالي + الفرق عن الشهر اللي قبله
  const hero = cmvEl('div', 'cmv-hero'); hero.appendChild(cmvEl('small', '', '💼 رأس المال')); hero.appendChild(cmvEl('b', '', fmt(cgInt(t.all))));
  let prev = null, prevLbl = 'الشهر اللي قبله'; try{ if(_cmvD != null){ const ps = cmvStep(y, m, s.d, -1); if(ps){ prev = cmvSnap(ps.y, ps.m, ps.d); prevLbl = 'اليوم اللي قبله'; } } else if(m > 0) prev = cmvSnap(y, m - 1); else if(y > mnY) prev = cmvSnap(y - 1, 11); }catch(e){}
  if(prev && prev.t.all > 0){ const dlt = cgInt(t.all - prev.t.all); hero.appendChild(cmvEl('span', 'dl', dlt === 0 ? '■ بدون تغيير عن ' + prevLbl : (dlt > 0 ? '▲ +' : '▼ −') + fmt(Math.abs(dlt)) + ' عن ' + prevLbl)); }
  wrap.appendChild(hero);
  // بطاقتين زي بطاقة رأس المال في الرئيسية: دوس على أي واحدة تفتح صفحتها الحقيقية بحسابات الشهر ده
  const holder = cmvEl('div', 'zk-wrap yr-cap open cmv-tiles'), trow = cmvEl('div', 'zk-row'); holder.appendChild(trow);
  const mkRows = function(arr){ const e = cmvEl('span', 'c2-rows'); arr.forEach(function(p){ const r = cmvEl('span', 'r'); r.appendChild(cmvEl('span', '', p[0])); r.appendChild(cmvEl('b', '', p[1])); e.appendChild(r); }); return e; };
  const mp = t.all > 0 ? Math.round(t.money / t.all * 100) : 0, lab = ' من رأس المال';
  const tm = cmvEl('div', 'zk-sq cap-sq cap2 money'); tm.setAttribute('role', 'button'); tm.appendChild(cmvEl('span', 'plus-badge'));
  { const h = cmvEl('span', 'c2-head'); h.appendChild(cmvEl('span', 'c2-ic', '💵')); h.appendChild(cmvEl('span', 'c2-l', 'أموال')); tm.appendChild(h); }
  tm.appendChild(cmvEl('span', 'c2-v', fmt(t.money)));
  tm.appendChild(cmvEl('span', 'c2-pill', t.all > 0 ? toArabicDigits(mp) + '٪' + lab : ''));
  tm.appendChild(mkRows((t.cash > 0 || t.bank > 0) ? [['💵 نقدي', fmt(t.cash)], ['🏦 بنوك', fmt(t.bank)]] : []));
  tm.onclick = cmvOpenMoney;
  const tg = cmvEl('div', 'zk-sq cap-sq cap2 gold'); tg.setAttribute('role', 'button'); tg.appendChild(cmvEl('span', 'plus-badge'));
  { const h = cmvEl('span', 'c2-head'); h.appendChild(cmvEl('span', 'c2-ic', '🪙')); h.appendChild(cmvEl('span', 'c2-l', 'ذهب')); tg.appendChild(h); }
  tg.appendChild(cmvEl('span', 'c2-v', fmt(t.gold)));
  tg.appendChild(cmvEl('span', 'c2-pill', t.all > 0 ? toArabicDigits(100 - mp) + '٪' + lab : ''));
  tg.appendChild(mkRows(t.grams > 0 ? [['⚖️ الوزن', fmt(Math.round(t.grams * 100) / 100) + ' جم']] : []));
  { const kb = cmvEl('span', 'c2-karat'); if(t.grams > 0){ const ks = goldKaratStats(s.list.filter(function(x){ return capCatOf(x) === 'gold'; })); [24, 21, 18].forEach(function(kk){ const c = cmvEl('span'); c.appendChild(cmvEl('small', '', 'عيار ' + toArabicDigits(kk))); c.appendChild(cmvEl('b', '', fmt(Math.round(ks[kk] * 100) / 100) + ' جم')); kb.appendChild(c); }); } tg.appendChild(kb); }
  { const live = (typeof glBase24 === 'function' && glBase24() > 0), pl = cgInt(t.gold - t.goldBuy);
    const pe = cmvEl('span', 'c2-pnl ' + (pl >= 0 ? 'up' : 'down'), (live && t.grams > 0) ? '📈 ' + (pl >= 0 ? 'ربح ' : 'خسارة ') + glSigned(pl) : ''); tg.appendChild(pe); }
  tg.onclick = cmvOpenGold;
  trow.appendChild(tm); trow.appendChild(tg); wrap.appendChild(holder);
  // فوايد الشهر (لو فيه)
  { let intTot = 0, intGot = 0;
    s.list.filter(function(x){ return capCatOf(x) === 'money'; }).forEach(function(x){ const ie = cmvIntOf(x, y, m, s.E); if(ie){ intTot += ie.amt; if(ie.got) intGot += ie.amt; } });
    if(intTot > 0) wrap.appendChild(cmvEl('div', 'cmv-sub', '🏦 فوائد ' + MONTHS[m] + ': ' + fmt(cgInt(intGot)) + ' استحقت' + (intTot - intGot > 0.5 ? ' · ' + fmt(cgInt(intTot - intGot)) + ' لسه' : ''))); }
  wrap.appendChild(cmvEl('div', 'cmv-note', isNow
    ? '📅 ده الشهر الحالي — دوس على «أموال» أو «ذهب» تفتح الصفحة كاملة وتشتغل عليها عادي (إضافة / تعديل / صرف / إيداع).'
    : '📅 دوس على «أموال» أو «ذهب» تفتح صفحة ' + MONTHS[m] + ' ' + toArabicDigits(y) + ' بكل حاجة فيها بحسابات آخر الشهر. الشهور اللي عدّت في السنة الحالية تقدر تضيف فيها وتعدّل ✏️ وتحذف 🗑 (التعديل على البيانات الحقيقية). اللي اتباع أو اتحذف قبل كده مش بيظهر، والذهب بسعر البيع الحالي.'));
}

function capDel(id){ data.capital = capRaw().filter(z=> z.id !== id); save(); renderCap(); }
window.addEventListener('load', function(){
  ['capDel', 'capGrpZkToggle', 'capItemZkToggle', 'saveCapGold', 'openCmOut', 'deleteCapGrp', 'saveCapGrp', 'addGroup'].forEach(function(n){
    const f = window[n]; if(typeof f !== 'function') return;
    window[n] = function(){ if(capIsPast()){ showToast('سنة ' + toArabicDigits(currentYear) + ' للرجوع فقط 🔒 — التعديل من السنة الحالية', false); return; } return f.apply(this, arguments); };
  });
});

// ---- مجموعات رأس المال
let _capGrpId = null;
function capGroups(cat){ if(!Array.isArray(data.capitalGroups)) data.capitalGroups = []; return cat ? data.capitalGroups.filter(g=> g.cat === cat) : data.capitalGroups; }
function fillGrpSel(selId, cat, val){
  const el = document.getElementById(selId); if(!el) return;
  el.innerHTML = '';
  const o0 = document.createElement('option'); o0.value = ''; o0.textContent = 'بدون مجموعة'; el.appendChild(o0);
  capGroups(cat).forEach(g=>{ const o = document.createElement('option'); o.value = g.id; o.textContent = g.name; el.appendChild(o); });
  el.value = val || '';
}
function createCapGroup(cat){
  const inp = document.getElementById(cat === 'gold' ? 'cgGrpName' : 'cmGrpName'), n = inp.value.trim();
  if(!n){ showToast('اكتب اسم المجموعة', false); return; }
  const g = {id: uid(), name: n, cat, date: Date.now()};
  if(cat === 'gold' && window._cgNewIco) g.ico = window._cgNewIco;   // الأيقونة اللي اتختارت جوه «مجموعة جديدة»
  capGroups().push(g); inp.value = '';
  try{ if(cat === 'gold' && window.gdGrpNewReset) window.gdGrpNewReset(); }catch(e){}
  save(); fillGrpSel(cat === 'gold' ? 'cgGrp' : 'cmGrp', cat, g.id);
  if(cat === 'gold') renderCapGold(); else renderCapMoney();
  showToast('تم إنشاء المجموعة «' + n + '»', true);
}
function openCapGrp(id){
  const g = capGroups().find(x=> x.id === id); if(!g) return;
  _capGrpId = id; document.getElementById('capGrpEditName').value = g.name; ensureGrpColors(); document.getElementById('capGrpColor').value = g.color || '#7c4ddb'; document.getElementById('capGrpZk').checked = g.noZk !== true;
  document.getElementById('capGrpOverlay').classList.add('open');
}
function capGrpZkToggle(id){ const g = capGroups().find(x=> x.id === id); if(!g) return; if(g.noZk === true) delete g.noZk; else g.noZk = true; save(); capRerender(); showToast(g.noZk === true ? '🚫 «' + g.name + '» خرجت من حساب الزكاة' : '🕌 «' + g.name + '» داخلة في حساب الزكاة', true); }
function capItemZkToggle(id){ const x = capList().find(z=> z.id === id); if(!x) return;
  if(x.noZk !== true && !capZkIn(x)){ showToast('المجموعة مستبعدة من الزكاة — غيّرها من زرار 🚫 جنب اسم المجموعة', false); return; } if(x.noZk === true) delete x.noZk; else x.noZk = true; save(); capRerender(); showToast(x.noZk === true ? '🚫 «' + x.name + '» خرج من حساب الزكاة' : '🕌 «' + x.name + '» داخل في حساب الزكاة', true); }
function closeCapGrp(){ document.getElementById('capGrpOverlay').classList.remove('open'); _capGrpId = null; }
function capRerender(){ fillGrpSel('cmGrp','money', document.getElementById('cmGrp').value); fillGrpSel('cgGrp','gold', document.getElementById('cgGrp').value); renderCapMoney(); renderCapGold(); renderCap(); }
function saveCapGrp(){
  const g = capGroups().find(x=> x.id === _capGrpId), n = document.getElementById('capGrpEditName').value.trim();
  if(g && n){ g.name = n; g.color = document.getElementById('capGrpColor').value || g.color; if(document.getElementById('capGrpZk').checked) delete g.noZk; else g.noZk = true; save(); }
  closeCapGrp(); capRerender();
}
function deleteCapGrp(){
  const id = _capGrpId, g = capGroups().find(x=> x.id === id); if(!g) return;
  openConfirm('حذف المجموعة', 'هتتحذف المجموعة «' + g.name + '» وبنودها هتفضل بدون مجموعة. متأكد؟', ()=>{
    data.capitalGroups = capGroups().filter(x=> x.id !== id);
    capList().forEach(x=>{ if(x.grp === id) delete x.grp; });
    save(); closeCapGrp(); capRerender();
  });
}

// ---- ألوان المجموعات + فوائد كل مجموعة/بنك (بتتجمع في موعدها كل شهر)
var GRP_COLORS = ['#7c4ddb','#0ea5a4','#e8596c','#2f9e44','#d6336c','#1971c2','#f08c00','#5f3dc4','#c2255c','#087f5b'];
function ensureGrpColors(){
  let ch = false; const gs = capGroups(), used = new Set(gs.map(g=> g.color).filter(Boolean));
  gs.forEach((g, i)=>{ if(!g.color){ g.color = GRP_COLORS.find(c=> !used.has(c)) || GRP_COLORS[i % GRP_COLORS.length]; used.add(g.color); ch = true; } });
  if(ch) save();
}
function hexA(hex, a){ const h = String(hex || '#7c4ddb').replace('#', ''), n = parseInt(h.length === 3 ? h.split('').map(c=> c + c).join('') : h, 16) || 0; return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')'; }
function bankIntMonth(x, y, m, now){ if(!bankActive(x, y, m)) return {exp: 0, got: 0, due: null}; const due = bankDueOf(x, y, m), amt = bankMonthlyAt(x, due); return {exp: amt, got: due <= now ? amt : 0, due}; }
function bankIntSince(x, now, pred){   // كل الفوائد اللي استحقت من أول فائدة لحد النهاردة (pred: شهور معيّنة بس)
  let tot = 0; const f = bankFirstDue(x); let y = f.getFullYear(), m = f.getMonth();
  for(let i = 0; i < 1200; i++){ const due = bankDueOf(x, y, m); if(due > now) break; if(bankActive(x, y, m) && (!pred || pred(y, m))) tot += bankMonthlyAt(x, due); if(++m > 11){ m = 0; y++; } }
  return tot;
}
function grpIntStats(items, now){
  const y = now.getFullYear(), m = now.getMonth(); let exp = 0, got = 0, since = 0, yGot = 0, yExp = 0;
  items.forEach(x=>{
    const r = bankIntMonth(x, y, m, now); exp += r.exp; got += r.got; since += bankIntSince(x, now);
    for(let mm = 0; mm < 12; mm++){ const q = bankIntMonth(x, y, mm, now); yExp += q.exp; yGot += q.got; }
  });
  return {exp: cgInt(exp), got: cgInt(got), since: cgInt(since), yGot: cgInt(yGot), yExp: cgInt(yExp)};
}
// ترتيب الصفوف تحت عناوين المجموعات
const _capCollapsed = new Set();
function capGroupize(box, cat){
  const groups = capGroups(cat); if(!groups.length) return;
  try{ ensureGrpColors(); }catch(e){}
  const rows = Array.from(box.querySelectorAll(':scope > .gi-row')), items = cat === 'money' ? cmSrcList() : goldPieces();
  const byId = id => items.find(x=> x.id === id);
  box.innerHTML = '';
  const bucket = {}; rows.forEach(r=>{ const k = groups.some(g=> g.id === r.dataset.grp) ? r.dataset.grp : ''; (bucket[k] = bucket[k] || []).push(r); });
  const section = (key, title, rs, gid)=>{
    if(!gid){   // البنود اللي من غير مجموعة بتظهر مباشرة من غير بطاقة «بدون مجموعة»
      const w0 = document.createElement('div'); w0.className = 'cap-grp-wrap'; w0.dataset.gkey = '';
      rs.forEach(r=> w0.appendChild(r)); box.appendChild(w0); return;
    }
    const sumA = rs.reduce((t,r)=> t + (Number((byId(r.dataset.id) || {}).amount) || 0), 0), sumG = rs.reduce((t,r)=> t + (Number((byId(r.dataset.id) || {}).grams) || 0), 0);
    const ck = cat + ':' + (gid || '_none'), closed = _capCollapsed.has(ck);
    const h = document.createElement('div'); h.className = 'cap-grp'; h.style.cursor = 'pointer';
    h.innerHTML = '<span class="plus-badge pb-blue pb-sm in-card"></span><span>📁</span><b></b><small></small>' + (gid ? '<button type="button">✏️</button><button type="button" class="zk-tg"></button>' + (cat === 'gold' ? '<button type="button" class="gp-del" title="حذف المجموعة" aria-label="حذف المجموعة">🗑</button>' : '') : '');
    setBadgeState(h.children[0], !closed);
    let intTxt = '', gcol = null;
    const gObj = gid ? groups.find(g=> g.id === gid) : null, zkOut = !!(gObj && gObj.noZk === true);
    if(cat === 'gold') gcol = gObj ? gObj.color : null;
    if(cat === 'money'){
      const g0 = gid ? groups.find(g=> g.id === gid) : null; gcol = g0 ? g0.color : null;
      const bks = rs.map(r=> byId(r.dataset.id)).filter(x=> x && capSubOf(x) === 'bank' && bankMonthly(x) > 0);
      if(bks.length){ const now0 = new Date(), st = grpIntStats(bks, now0); intTxt = ' · فوائد ' + MONTHS[now0.getMonth()] + ': ' + fmt(st.got) + (st.got < st.exp ? ' من ' + fmt(st.exp) : ''); }
    }
    if(true){   // عنوان من سطرين: الاسم، وتحته الإجمالي والفوائد
      const tb = h.children[2]; tb.innerHTML = '<span class="gt"></span><span class="gs"><span class="ga"></span><span class="gi"></span></span>';
      tb.querySelector('.gt').textContent = title;
      if(cat !== 'gold') tb.querySelector('.ga').textContent = fmt(sumA);
      tb.querySelector('.gi').textContent = cat === 'gold' ? ('🪙 إجمالي الذهب: ' + fmt(Math.round(sumG * 100) / 100) + ' جم' + (zkOut ? ' · 🚫 خارج الزكاة' : '')) : (intTxt + (zkOut ? ' · 🚫 خارج الزكاة' : ''));
    }
    if(gcol){ h.style.background = cat === 'gold' ? 'linear-gradient(160deg,' + hexA(gcol, .10) + ',' + hexA(gcol, .34) + ')' : hexA(gcol, .2); h.style.borderInlineStart = '6px solid ' + gcol; }
    if(zkOut) h.style.opacity = '.92';
    h.children[3].textContent = toArabicDigits(rs.length) + ' بند';
    if(gid){ h.children[4].onclick = (e)=>{ e.stopPropagation(); openCapGrp(gid); };
      const zb = h.children[5]; zb.textContent = zkOut ? '🚫' : '🕌'; zb.title = zkOut ? 'مستبعدة من الزكاة — دوس لإدخالها' : 'داخلة في الزكاة — دوس لاستبعادها'; zb.onclick = (e)=>{ e.stopPropagation(); capGrpZkToggle(gid); };
      const db = h.querySelector('.gp-del'); if(db) db.onclick = (e)=>{ e.stopPropagation(); _capGrpId = gid; deleteCapGrp(); }; }
    if(cat === 'gold'){   // إجمالي الشراء / الآن / الربح للمجموعة (نفس شكل بطاقة القطعة)
      let buyT = 0, nowT = 0, live = false;
      rs.forEach(r=>{ const x = byId(r.dataset.id); if(!x) return; const b = cgInt(x.amount); buyT += b; const cp = glSellPpg(x.karat); if(cp > 0){ live = true; nowT += cgInt((Number(x.grams) || 0) * cp); } else nowT += b; });
      const sm = document.createElement('div'); sm.className = 'gd-pc gp-sum'; const gr = document.createElement('div'); gr.className = 'pc-grid'; sm.appendChild(gr);
      const cell = (cls, lb, big, sub)=>{ const c = document.createElement('div'); c.className = 'pc-c ' + cls; const l = document.createElement('small'); l.textContent = lb; const bb = document.createElement('b'); bb.textContent = big; c.appendChild(l); c.appendChild(bb); if(sub){ const em = document.createElement('em'); em.textContent = sub; c.appendChild(em); } gr.appendChild(c); };
      const gTxt = sumG > 0 ? fmt(Math.round(sumG * 100) / 100) + ' جم' : '';
      cell('buy', '🛒 الشراء', fmt(buyT), gTxt);
      if(live){ const pl = nowT - buyT, pc = buyT > 0 ? pl / buyT * 100 : 0;
        cell('now', '📈 الآن', fmt(nowT), gTxt);
        cell('pl ' + (pl >= 0 ? 'gl-pos' : 'gl-neg'), pl >= 0 ? '✅ الربح' : '🔻 الخسارة', glSigned(pl), (pl >= 0 ? '+' : '−') + fmt(Math.abs(Math.round(pc * 10) / 10)) + '٪');
      } else gr.classList.add('one');
      h.appendChild(sm);
      { const ga = h.children[2].querySelector('.ga'); if(ga) ga.textContent = '💰 إجمالي القيمة الآن: ' + fmt(live ? nowT : buyT); }
    }
    const body = document.createElement('div'); body.className = 'cap-grp-body'; body.style.display = closed ? 'none' : 'block';
    if(gcol){ body.style.borderInlineStart = '4px solid ' + hexA(gcol, .6); body.style.paddingInlineStart = '4px'; }
    if(!rs.length){ const e = document.createElement('div'); e.style.cssText = 'color:var(--muted);font-size:12px;text-align:center;padding:4px;'; e.textContent = 'لا توجد بنود في المجموعة'; body.appendChild(e); }
    rs.forEach(r=> body.appendChild(r));
    h.onclick = ()=>{ const nowClosed = body.style.display !== 'none'; body.style.display = nowClosed ? 'none' : 'block'; setBadgeState(h.children[0], !nowClosed); if(nowClosed) _capCollapsed.add(ck); else _capCollapsed.delete(ck); };
    const wrap = document.createElement('div'); wrap.className = 'cap-grp-wrap'; wrap.dataset.gkey = gid || ''; if(gid) wrap.dataset.id = gid;
    wrap.appendChild(h); wrap.appendChild(body); box.appendChild(wrap);
  };
  groups.forEach(g=>{ if(cat === 'gold' && window._cgIco && !(bucket[g.id] || []).length) return; section(g.id, g.name, bucket[g.id] || [], g.id); });
  const rest = bucket[''] || [];
  if(rest.length) section('_none', 'بدون مجموعة', rest, null);
}

// ---- أموال: نقدي / بنوك
let _cmTbl = {bank:false, pension:false, bankgrp:false, bankacc:false, penacc:false};
var _cmMonthOpen = new Set();
var _cmGrpOpen = {bank: true, pension: true};   // مجموعتا «الفوائد البنكية» و«المعاشات» (الرأس + التفاصيل): مفتوحة = true / مطويّة = false
function cmTblToggle(h, list, key){
  h.style.cursor = 'pointer';
  const ar = document.createElement('span'); ar.className = 'plus-badge pb-teal pb-sm in-card'; ar.style.marginInlineStart = 'auto'; h.appendChild(ar);
  const upd = ()=>{ list.style.display = _cmTbl[key] ? '' : 'none'; setBadgeState(ar, _cmTbl[key]); };
  h.onclick = ()=>{ _cmTbl[key] = !_cmTbl[key]; upd(); };
  upd();
}
let _cmSub = 'cash', _cmFormOpen = false, _cmFilter = null, _cmEditId = null, _cmRemTouched = false, _cmYear = null;
function cmYear(){ return _cmYear || currentYear; }
function cmShiftYear(d){ _cmYear = cmYear() + d; renderCapMoney(); }
// بنود وإجماليات صفحة «أموال» بتتبع السنة اللي بتتصفحها: سنة قديمة = اللي كان موجود فيها بس (لقطة السنة)، مش بنود ٢٠٢٦
function cmPastView(){ if(mvPast()) return true; const ry = new Date().getFullYear(); return !!_cmYear && _cmYear !== currentYear && _cmYear < ry; }
function cmSnapAt(y){   // لقطة سنة قديمة للتصفح: المثبّتة لو موجودة، وإلا تقدير من تواريخ الإضافة (من غير ما يتثبّت ولا يتحفظ)
  const sn = data.capSnap && data.capSnap[y]; if(sn && Array.isArray(sn.list)) return sn;
  const end = new Date(y, 11, 31, 23, 59, 59, 999).getTime(), list = JSON.parse(JSON.stringify(capRaw().filter(function(x){ return !((opsMs(x.date) || 0) > end); })));
  return {list: list, totals: capTotalsCalc(list, end), est: true};
}
function cmSrcList(){ { const mv = mvPast(); if(mv) return mv.list; } const y = cmYear(), ry = new Date().getFullYear(); if(!_cmYear || _cmYear === currentYear) return capList(); return y < ry ? cmSnapAt(y).list : capRaw(); }
function cmSrcTotals(){ { const mv = mvPast(); if(mv) return mv.t; } const y = cmYear(), ry = new Date().getFullYear(); if(!_cmYear || _cmYear === currentYear) return capTotals(); return y < ry ? cmSnapAt(y).totals : capTotalsCalc(capRaw()); }
// عنوان الجدول مع التنقل بين السنين (البيانات بتستمر لكل سنة لحد ما تعدلها)
function cmYearHeader(icon, title, yr){
  const d = document.createElement('div'); d.className = 'cap-grp'; d.style.cursor = 'default';
  d.innerHTML = '<span></span><b></b><button type="button" style="font-size:12px;font-weight:800;"></button><button type="button" style="font-size:12px;font-weight:800;"></button>';
  d.children[0].textContent = icon; d.children[1].textContent = title + ' — ' + toArabicDigits(yr);
  d.children[2].textContent = '◂ ' + toArabicDigits(yr - 1); d.children[2].onclick = ()=> cmShiftYear(-1);
  d.children[3].textContent = toArabicDigits(yr + 1) + ' ▸'; d.children[3].onclick = ()=> cmShiftYear(1);
  return d;
}
function cmPastNote(box, yr){   // بتشوف سنة غير الحالية: الأرقام من جدول الشهور بتاعها مش من أرصدة النهارده
  const ny = new Date().getFullYear(); if(yr === currentYear) return;
  const n = cmNote((yr < ny ? '📅 دي فوائد سنة ' : '📅 دي المتوقع لسنة ') + toArabicDigits(yr) + ' من جدول الشهور تحت (مش أرصدة النهارده). ');
  const b = document.createElement('button'); b.type = 'button'; b.textContent = '↩ رجوع لسنة ' + toArabicDigits(currentYear || ny); b.style.cssText = 'margin-inline-start:8px; font-weight:800; font-size:12px; cursor:pointer;';
  b.onclick = function(){ _cmYear = null; renderCapMoney(); }; n.appendChild(b); box.appendChild(n);
}
function cmNote(txt){ const n = document.createElement('div'); n.className = 'hint'; n.style.cssText = 'font-size:12px;color:var(--muted);font-weight:700;margin:4px 6px 8px;'; n.textContent = txt; return n; }
// أقرب موعد قادم (بيبص لقدام حتى السنة الجاية)
function nextDueOf(kind){
  const now = new Date(); let best = null;
  const items = capList().filter(x=> capCatOf(x) === 'money' && capSubOf(x) === kind);
  for(let k = 0; k < 26; k++){
    const dt = new Date(now.getFullYear(), now.getMonth() + k, 1), y = dt.getFullYear(), m = dt.getMonth();
    items.forEach(x=>{
      const act = kind === 'bank' ? bankActive(x, y, m) : penActive(x, y, m); if(!act) return;
      const due = kind === 'bank' ? bankDueOf(x, y, m) : penDueOf(x, y, m);
      if(due > now && (!best || due < best.due)) best = {due, name: x.name, amt: kind === 'bank' ? bankMonthlyAt(x, due) : (Number(x.amount) || 0)};
    });
    if(best) break;
  }
  return best;
}
// ===== قرب الاستحقاق: بيوم أو يومين (الشهادات / الفوائد / المعاش) =====
function dueLead(){ return Number(settings && settings.nfLead) === 1 ? 1 : 2; }
function dueSoonOf(x){
  try{
    const sub = capSubOf(x); if(capCatOf(x) !== 'money' || (sub !== 'bank' && sub !== 'pension')) return null;
    const now = new Date(), t0 = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime(), lead = dueLead(), bank = sub === 'bank'; let best = null;
    for(let k = 0; k <= 1; k++){
      const dt = new Date(now.getFullYear(), now.getMonth() + k, 1), y = dt.getFullYear(), m = dt.getMonth();
      if(bank ? !bankActive(x, y, m) : !penActive(x, y, m)) continue;
      const due = bank ? bankDueOf(x, y, m) : penDueOf(x, y, m), days = Math.round((due.getTime() - t0) / 864e5);
      if(days < 0 || days > lead) continue;
      const amt = bank ? bankMonthlyAt(x, due) : (Number(x.amount) || 0); if(!(amt > 0)) continue;
      if(!best || days < best.days) best = {x: x, sub: sub, days: days, due: due, amt: amt, key: y + '-' + m};
    }
    return best;
  }catch(e){ return null; }
}
function dueSoonTxt(o){
  const when = o.days === 0 ? 'اليوم' : (o.days === 1 ? 'غدًا' : 'بعد غد');
  const ds = o.due.toLocaleDateString(dateLocale(), {weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'});
  return when + ' استحقاق ' + (o.sub === 'bank' ? (o.x.isAcc ? 'فايدة حساب «' : (o.x.isSub ? 'فايدة حساب فرعي «' : 'فايدة شهادة «')) : 'معاش «') + o.x.name + '» بتاريخ ' + ds + ' — ' + fmt(cgRound(o.amt));
}
function nextDueTxt(kind){
  const n = nextDueOf(kind);
  return n ? '⏭ أقرب موعد قادم: ' + n.due.toLocaleDateString(dateLocale(), {day:'numeric', month:'long', year:'numeric'}) + ' — ' + n.name + ' ' + fmt(cgRound(n.amt)) : '';
}
function bankAnnual(x){ return cgInt((Number(x.amount) || 0) * (Number(x.rate) || 0) / 100); }
function bankPer(x){ return x && x.payFreq === 'annual' ? 12 : (x && x.payFreq === 'quarterly' ? 3 : 1); }   // كل كام شهر بتتصرف الفايدة
function bankAnnualPay(x){ return bankPer(x) > 1; }   // فايدة بتتصرف أقل من شهريًا (كل 3 شهور أو سنويًا)
// تاريخ رصيد الحساب: كل صرف من الحساب بيتسجّل (x.chg) وبيأثر على الفوايد اللي لسه ما استحقتش بس، مش على اللي استحقت قبله
function bankAmtAt(x, due){
  let p = Number(x.amount) || 0; const t = (due instanceof Date) ? due.getTime() : Number(due);
  (Array.isArray(x.chg) ? x.chg : []).forEach(function(c){
    // فايدة شهادة اتضافت للحساب (id بيبدأ بـ cd:): بتبدأ تتحسب عليها فايدة من ميعاد الفايدة «الجاي» بعد وقت إضافتها (c.e)، مش في نفس لحظتها ولا في ميعاد فات
    if(c && typeof c.id === 'string' && c.id.indexOf('cd:') === 0){ if((Number(c.e) || c.t) >= t) p -= Number(c.delta) || 0; }
    else if(c.t > t) p -= Number(c.delta) || 0;
  });
  return p;
}
// ===== تعديل بند في «أموال»: بيسري من يوم التعديل (اللي فات يفضل زي ما هو)، وتعديل سنة عدّت بيأثر على السنة دي بس =====
// x.rv = سجل نسخ: {f, u, p, it}  → «it» = البند بقيمه (فايدة/مبلغ/صرف) في الفترة [f, u). p=1: قيم قبل تعديل (لحد يوم التعديل)، p=2: تعديل خاص بسنة معيّنة.
function capVerAt(x, due){
  const rv = (x && Array.isArray(x.rv)) ? x.rv : []; if(!rv.length) return null;
  const t = (due instanceof Date) ? due.getTime() : Number(due); let y = null, h = null;
  rv.forEach(function(v){
    if(!v || !v.it || !(t >= (Number(v.f) || 0) && t < Number(v.u))) return;
    if(Number(v.p) === 2){ y = v; }                                           // تعديل سنة بعينها: الأحدث يكسب
    else if(!h || Number(v.u) < Number(h.u)) h = v;                           // قبل أقرب تعديل
  });
  return y || h;
}
function intOvAt(x, due){   // 8316: قيمة فايدة/معاش الشهر ده مكتوبة يدويًا (البنك بينزّل مبلغ مختلف شوية)
  try{ const o = x && x.intAmtOv; if(!o || typeof o !== 'object') return null; const d = new Date(due), v = o[d.getFullYear() + '-' + d.getMonth()]; return (v === undefined || v === null || v === '' || !isFinite(Number(v)) || Number(v) <= 0) ? null : cgInt(Number(v)); }catch(e){ return null; }
}
function bankMonthlyAt(x, due){ const ov = intOvAt(x, due); if(ov !== null) return ov; const v = capVerAt(x, due); return bankMonthlyAtCore(v ? v.it : x, due); }
function penAmtAt(x, due){ const ov = intOvAt(x, due); if(ov !== null) return ov; const v = capVerAt(x, due); return Number((v ? v.it : x).amount) || 0; }
function bankMonthlyAtCore(x, due){
  if(bankAnnualPay(x)) return Number(x.rate) > 0 ? cgInt(bankAmtAt(x, due) * Number(x.rate) / 100 * bankPer(x) / 12) : 0;   // فايدة كل 3 شهور / سنوية: المبلغ المستحق في كل موعد
  const ch = Array.isArray(x.chg) ? x.chg : [], cur = Number(x.amount) || 0;
  if(!ch.length) return bankMonthly(x);
  const p = bankAmtAt(x, due);
  if(Math.abs(p - cur) < 0.005) return bankMonthly(x);
  const manual = x.monthlyInt !== undefined && x.monthlyInt !== null && x.monthlyInt !== '';
  if(Number(x.rate) > 0 && !manual) return cgInt(p * Number(x.rate) / 100 / 12);
  const amt0 = cur - ch.reduce(function(a, c){ return a + (Number(c.delta) || 0); }, 0);   // المبلغ قبل أول صرف
  const base = manual ? cgInt(Number(x.monthlyInt) || 0) : cgInt((Number(x.remInt) || 0) / 12);
  return amt0 > 0 ? cgInt(base * p / amt0) : 0;
}
function bankMonthly(x){
  if(bankAnnualPay(x)) return 0;   // حساب فايدته سنوية: مفيش فايدة شهرية، فمش بتتضاف لمجموع الفوائد الشهرية
  if(x.monthlyInt !== undefined && x.monthlyInt !== null && x.monthlyInt !== '') return cgInt(Number(x.monthlyInt) || 0);
  if(Number(x.rate) > 0) return cgInt(bankAnnual(x) / 12);
  if(x.remInt !== undefined && x.remInt !== null && x.remInt !== '') return cgInt((Number(x.remInt) || 0) / 12);   // بيانات قديمة
  return 0;
}
function bankAnnualAny(x){ return Number(x.rate) > 0 ? bankAnnual(x) : cgInt(bankMonthly(x) * 12); }
function bankDay(x){ return new Date(x.date || Date.now()).getDate(); }
function bankDueOf(x, y, m){
  const nat = new Date(y, m, Math.min(bankDay(x), new Date(y, m + 1, 0).getDate()));
  const o = x && x.dueOv && typeof x.dueOv === 'object' ? Number(x.dueOv[y + '-' + m]) : 0;   // 8313: «نزّل الفايدة النهارده» — البنك نزّلها قبل ميعادها
  return (o > 0 && o < nat.getTime()) ? new Date(o) : nat;
}
function bankNextDueEarly(x){   // أقرب فايدة لسه ما جاش ميعادها الأصلي (فايدة واحدة بس) + هل اتنزّلت بدري ولا لأ، ولازم تكون خلال ٧ أيام
  const now = new Date(), eod = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999).getTime();
  const f = bankFirstDue(x); let y = f.getFullYear(), m = f.getMonth();
  for(let i = 0; i < 1200; i++){
    const nat = new Date(y, m, Math.min(bankDay(x), new Date(y, m + 1, 0).getDate()));
    if(nat.getTime() > eod){
      if(!bankActive(x, y, m)) return null;
      if(nat.getTime() - eod > 7 * 86400000) return null;
      const k = y + '-' + m, ov = !!(x.dueOv && Number(x.dueOv[k]) > 0 && Number(x.dueOv[k]) <= eod);
      return {y: y, m: m, k: k, nat: nat, done: ov};
    }
    if(++m > 11){ m = 0; y++; }
  }
  return null;
}
function bankDropToday(id){
  if(capIsPast()){ showToast('سنة ' + toArabicDigits(currentYear) + ' للرجوع فقط 🔒', false); return; }
  const x = capRaw().find(function(z){ return z && z.id === id; }); if(!x) return;
  const nd = bankNextDueEarly(x); if(!nd){ showToast('مفيش فايدة جاية تتنزّل', false); return; }
  if(nd.done){ showToast('تم تنزيل الفايدة بالفعل ✅', true); return; }
  const now = new Date(), t0 = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const amt = cgInt(bankMonthlyAt(x, new Date(t0)));
  if(!(amt > 0)){ showToast('مفيش فايدة متوقعة للموعد ده', false); return; }
  openConfirm('⚡ نزّل الفايدة النهارده', 'فايدة ' + MONTHS[nd.m] + ' (' + fmt(amt) + ') ميعادها الأصلي ' + toArabicDigits(nd.nat.getDate()) + ' ' + MONTHS[nd.m] + ' — هتتسجّل النهارده كأن البنك نزّلها بدري.', function(){
    if(!x.dueOv || typeof x.dueOv !== 'object') x.dueOv = {};
    x.dueOv[nd.k] = t0;
    try{ autoIncSync(); }catch(e){} try{ save(); }catch(e){}
    try{ renderCapMoney(); }catch(e){} try{ renderCap(); }catch(e){} try{ renderZakat(); }catch(e){}
    try{ if(typeof renderMonths === 'function' && currentYear && data[currentYear]) renderMonths(); }catch(e){}
    showToast('اتنزّلت الفايدة النهارده ✅ ' + fmt(amt), true);
  }, 'نزّلها');
}
// ===== مدة الشهادة وتجديدها: x.term (شهور) · x.autoRenew (تجديد تلقائي) · x.ext (عدد مرات التجديد اليدوي) =====
// شهادة من غير مدة = مفتوحة زي ما كانت. شهادة بمدة وبدون تجديد تلقائي: الفوائد بتقف بعد يوم الانتهاء (وآخر فايدة بتتصرف يوم الانتهاء نفسه).
function certTermM(x){ const t = Math.round(Number(x && x.term) || 0); return x && x.isCert && t > 0 ? t : 0; }
function certAddM(d0, n){ const t = new Date(d0.getFullYear(), d0.getMonth() + n + 1, 0).getDate(); return new Date(d0.getFullYear(), d0.getMonth() + n, Math.min(d0.getDate(), t)); }
function certStart(x){ const d = new Date(x.date || Date.now()); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
function certCycleEnd(x, k){ return certAddM(certStart(x), certTermM(x) * k); }
function certExt(x){ return Math.max(0, Math.round(Number(x && x.ext) || 0)); }
function certEndStop(x){ const t = certTermM(x); if(!t || x.autoRenew === true) return null; return certCycleEnd(x, 1 + certExt(x)); }
function certMatInfo(x, now){
  const t = certTermM(x); if(!t) return null; now = now || new Date();
  const t0 = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime(), auto = x.autoRenew === true; let k = 1 + (auto ? 0 : certExt(x)), end;
  if(auto){ for(let i = 0; i < 600; i++){ end = certCycleEnd(x, k); if(end.getTime() >= t0) break; k++; } }
  else end = certCycleEnd(x, k);
  const days = Math.round((end.getTime() - t0) / 864e5);
  return {x: x, end: end, days: days, ended: days < 0, auto: auto, cycle: k, term: t};
}
function certAlertOf(x){ try{ const i = certMatInfo(x); if(!i || i.auto) return null; return (i.days <= 30 && i.days >= -30) ? i : null; }catch(e){ return null; } }
function certLeftTxt(n){
  if(n <= 0) return n === 0 ? 'اليوم' : 'عدّى ' + toArabicDigits(-n) + ' يوم';
  if(n === 1) return 'غدًا'; if(n === 2) return 'بعد غد'; if(n < 60) return 'باقي ' + toArabicDigits(n) + ' يوم';
  const mo = Math.round(n / 30.44); if(mo < 24) return 'باقي حوالي ' + toArabicDigits(mo) + ' شهر';
  const yr = Math.floor(mo / 12), rm = mo % 12; return 'باقي حوالي ' + toArabicDigits(yr) + ' سنة' + (rm ? ' و' + toArabicDigits(rm) + ' شهر' : '');
}
function certTermTxt(t){ if(t % 12 === 0){ const y = t / 12; return y === 1 ? 'سنة' : (y === 2 ? 'سنتين' : toArabicDigits(y) + ' سنين'); } return toArabicDigits(t) + ' شهر'; }
function certDateTxt(d){ return d.toLocaleDateString(dateLocale(), {weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'}); }
function certMatTxt(i){
  const ds = certDateTxt(i.end);
  if(i.ended) return '⌛ انتهت الشهادة يوم ' + ds + ' — الفوائد وقفت. جدّدها لو عايزها تكمل';
  if(i.auto) return '🔄 تجديد تلقائي — الدورة ' + toArabicDigits(i.cycle) + ' (' + certTermTxt(i.term) + ') بتنتهي ' + ds + ' (' + certLeftTxt(i.days) + ') وبعدها بتتجدد لنفس المدة';
  return '📅 بتنتهي ' + ds + ' (' + certLeftTxt(i.days) + ') — بعدها الفوائد بتقف' + (i.cycle > 1 ? ' · اتجدّدت ' + toArabicDigits(i.cycle - 1) + (i.cycle === 2 ? ' مرة' : ' مرات') : '');
}
function certAlertTxt(i){
  const nm = i.x.certName || i.x.name, ds = certDateTxt(i.end), amt = fmt(cgRound(Number(i.x.amount) || 0));
  if(i.ended) return '⌛ انتهت شهادة «' + nm + '» يوم ' + ds + ' — الفوائد وقفت. جدّدها أو اسحب قيمتها (' + amt + ')';
  const when = i.days === 0 ? 'اليوم' : (i.days === 1 ? 'غدًا' : (i.days === 2 ? 'بعد غد' : 'بعد ' + toArabicDigits(i.days) + ' يوم'));
  return '📜 ' + when + ' بتنتهي شهادة «' + nm + '» (' + ds + ') — قيمتها ' + amt + '. جدّدها أو اسحبها';
}
function certRenew(id){
  const x = capRaw().find(z=> z.id === id); if(!x || !x.isCert || !certTermM(x)) return;
  const t = certTermM(x), i = certMatInfo(x); if(!i) return;
  if(!confirm('تجديد شهادة «' + (x.certName || x.name) + '» لمدة جديدة (' + certTermTxt(t) + ')؟ الفوائد هتكمل بنفس القيمة والنسبة.')) return;
  x.autoRenew = false; x.ext = certExt(x) + 1;
  for(let n = 0; n < 600 && certMatInfo(x).ended; n++) x.ext++;
  save(); capRerender();
  showToast('🔄 اتجدّدت «' + (x.certName || x.name) + '» — بتنتهي ' + certMatInfo(x).end.toLocaleDateString(dateLocale(), {day: 'numeric', month: 'long', year: 'numeric'}), true);
}
function bankFirstDue(x){ const d0 = new Date(x.date || Date.now()), nx = new Date(d0.getFullYear(), d0.getMonth() + bankPer(x), 1); return bankDueOf(x, nx.getFullYear(), nx.getMonth()); }
function bankActive(x, y, m){ const d = bankDueOf(x, y, m); if(x.isCert){ const es = certEndStop(x); if(es && d > es) return false; } if(bankAnnualPay(x)){ const d0 = new Date(x.date || Date.now()); if((((y - d0.getFullYear()) * 12 + (m - d0.getMonth())) % bankPer(x)) !== 0) return false; } return d >= bankFirstDue(x) && bankMonthlyAt(x, d) > 0; }
function bankRemain(x){ return bankMonthly(x) * 12; }
// ===== إنشاء حساب بنكي: اسم الحساب + البنك + توفير/جاري + نسبة الفائدة + شهرية/سنوية =====
let _accEditId = null, _accType = 'savings', _accFreq = 'monthly', _accSub = false;
function accPick(k, v){
  if(k === 'type') _accType = v; else _accFreq = v;
  const box = document.getElementById(k === 'type' ? 'accType' : 'accFreq');
  Array.prototype.forEach.call(box.children, function(b){ b.classList.toggle('active', b.dataset.v === v); });
  accCalc();
}
function accCalc(){
  const amt = Number(document.getElementById('accAmt').value) || 0, rate = Number(document.getElementById('accRate').value) || 0, el = document.getElementById('accSum');
  const dv = document.getElementById('accDate').value, d0 = new Date(dv ? dv + 'T12:00:00' : Date.now()), day = toArabicDigits(d0.getDate());
  if(!(rate > 0)){ el.textContent = _accType === 'current' ? '🧾 حساب جاري بدون فوائد' : 'اكتب نسبة الفائدة عشان تظهر الفايدة المتوقعة'; return; }
  const annual = cgInt(amt * rate / 100);
  if(_accFreq === 'annual'){ el.textContent = '📆 فايدة سنوية متوقعة: ' + fmt(annual) + ' — بتتصرف مرة كل سنة يوم ' + day + ' ' + MONTHS[d0.getMonth()] + '، وأول فايدة بعد سنة من الفتح'; }
  else { el.textContent = '🗓 فايدة شهرية متوقعة: ' + fmt(cgInt(annual / 12)) + ' (سنويًا ' + fmt(annual) + ') — بتتصرف كل يوم ' + day + ' من الشهر، وأول فايدة بعد شهر من الفتح'; }
}
function openCapSub(parentId){
  if(!capList().some(z=> z.isAcc)){ showToast('اعمل حساب بنكي الأول وبعدين الحساب الفرعي', false); return; }
  openCapAcc(null, {sub: true, parent: parentId || ''});
}
function openCapAcc(x, opt){
  if(x) x = mvRealOf(x);
  _accEditId = x ? x.id : null; _accSub = !!((x && x.isSub) || (opt && opt.sub));
  try{ document.getElementById('capAccOverlay').classList.toggle('sub3d', _accSub); document.getElementById('capAccOverlay').classList.toggle('bank3d', !_accSub); const _ti = document.getElementById('accTitleIc'); if(_ti) _ti.textContent = _accSub ? '🗂' : '🏦'; }catch(e){}
  document.getElementById('accTitle').textContent = _accSub ? (x ? 'تعديل الحساب الفرعي' : 'إنشاء حساب فرعي') : (x ? 'تعديل الحساب البنكي' : 'إنشاء حساب بنكي');
  document.getElementById('accSubTitle').textContent = _accSub ? 'حساب تابع لحساب بنكي — بفايدته ومبلغه' : 'كأنك بتفتح حساب في البنك';
  document.getElementById('accNameLbl').textContent = _accSub ? 'اسم الحساب الفرعي' : 'اسم الحساب';
  document.getElementById('accBankRow').style.display = _accSub ? 'none' : '';
  document.getElementById('accParentRow').style.display = _accSub ? '' : 'none';
  if(_accSub){
    const sel = document.getElementById('accParent'); sel.innerHTML = '';
    capList().filter(z=> z.isAcc).forEach(function(a){ const o = document.createElement('option'); o.value = a.id; o.textContent = '🏦 ' + a.name; sel.appendChild(o); });
    const pid = x ? x.accId : (opt && opt.parent); if(pid) sel.value = pid;
  }
  document.getElementById('accName').value = x ? (x.accName || x.name || '') : '';
  document.getElementById('accBank').value = x ? (x.bank || '') : '';
  document.getElementById('accRate').value = x && x.rate ? x.rate : '';
  document.getElementById('accAmt').value = x && x.amount ? x.amount : '';
  document.getElementById('accDate').value = dateToInputValue(x && x.date ? x.date : Date.now());
  document.getElementById('accIntOut').checked = !(x && x.intKeep === true);
  { const il = document.getElementById('accIntOutLbl'); if(il) il.textContent = _accSub ? 'تحويل الفايدة وصرفها من الدخل العام الشهري (لو شلت العلامة: الفايدة بتتضاف كل شهر لرصيد الحساب الأساسي)' : 'تحويل الفايدة وصرفها من الدخل العام الشهري (لو شلت العلامة: الفايدة بتتضاف كل شهر لرصيد الحساب)'; }
  document.getElementById('accZk').checked = !(x && x.noZk === true);
  try{ ovFormFill('accNextOv', x); }catch(e){}
  document.getElementById('accSaveBtn').textContent = x ? '💾 حفظ التعديل' : (_accSub ? '🗂 إنشاء الحساب الفرعي' : '🏦 فتح الحساب');
  accPick('type', x && x.accType === 'current' ? 'current' : 'savings');
  accPick('freq', x && x.payFreq === 'annual' ? 'annual' : 'monthly');
  document.getElementById('capAccOverlay').classList.add('open');
  try{ document.querySelector('#capAccOverlay .modal-box').scrollTop = 0; }catch(e){}
}
function closeCapAcc(){ document.getElementById('capAccOverlay').classList.remove('open', 'sub3d', 'bank3d'); _accEditId = null; _accSub = false; }
function saveCapAcc(backChoice){
  const an = document.getElementById('accName').value.trim(), par = _accSub ? capList().find(z=> z.id === document.getElementById('accParent').value) : null;
  const bk = _accSub ? (par ? par.bank || '' : '') : document.getElementById('accBank').value.trim();
  const amt = Number(document.getElementById('accAmt').value) || 0, rate = Number(document.getElementById('accRate').value) || 0;
  if(!an){ showToast(_accSub ? 'اكتب اسم الحساب الفرعي' : 'اكتب اسم الحساب', false); return; }
  if(_accSub && !par){ showToast('اختار الحساب البنكي الرئيسي', false); return; }
  if(!_accSub && !bk){ showToast('اكتب اسم البنك', false); return; }
  if(amt < 0 || rate < 0){ showToast('القيم لازم تكون صحيحة', false); return; }
  const rec = {name: an + ' · ' + (_accSub ? (par.accName || par.name) : bk), accName: an, bank: bk, accType: _accType, payFreq: _accFreq, rate: rate, amount: amt, cat: 'money', sub: 'bank',
    date: inputValueToDate(document.getElementById('accDate').value, Date.now())};
  if(_accSub){ rec.isSub = true; rec.accId = par.id; } else rec.isAcc = true;
  if(!document.getElementById('accIntOut').checked) rec.intKeep = true;
  if(!document.getElementById('accZk').checked) rec.noZk = true;
  const edit = !!_accEditId;
  if(rec.intKeep === true){   // لو لسه معلّم إن الفايدة بتتضاف للحساب (الأساسي أو التابع له) نسأل عن الفوايد اللي استحقت قبل كده
    const oldA = edit ? capList().find(z=> z.id === _accEditId) : null, newlyKeep = !(oldA && oldA.intKeep === true && (!_accSub || oldA.accId === par.id));
    if(newlyKeep && backChoice === undefined && !window._ikPend){
      const tmp = Object.assign({}, oldA || {}, rec); let dues = [];
      try{ const n0 = new Date(), sod0 = new Date(n0.getFullYear(), n0.getMonth(), n0.getDate()).getTime(); dues = certIntDues(tmp, new Date(n0.getFullYear(), n0.getMonth(), n0.getDate(), 23, 59, 59, 999)).filter(d=> d.t < sod0 && d.a > 0); }catch(e){}
      if(dues.length){
        const sum = dues.reduce((t, d)=> t + d.a, 0);
        openConfirm('فوايد استحقت قبل كده', (_accSub ? 'الحساب الفرعي ده' : 'الحساب ده') + ' استحق له قبل النهارده ' + toArabicDigits(dues.length) + (dues.length === 1 ? ' فايدة' : ' فوايد') + ' = ' + fmt(sum) + '. تضيفهم كمان ' + (_accSub ? 'لرصيد الحساب الأساسي' : 'لرصيد الحساب') + '؟ (لو لأ، الفايدة هتتضاف من النهارده بس وللشهور الجاية)',
          ()=> saveCapAcc('all'), 'ضيفهم كلهم', 'لا، من النهارده بس', ()=> saveCapAcc('none'));
        return;
      }
    }
  }
  let savedX = null;
  if(edit){ const x = capList().find(z=> z.id === _accEditId); if(x){ delete x.intKeep; delete x.noZk; rec.edAt = Date.now(); Object.assign(x, rec); savedX = x; } }
  else { capList().push(Object.assign({id: uid()}, rec)); savedX = capList()[capList().length - 1]; }
  if(savedX && (savedX.isSub === true || savedX.isAcc === true) && rec.intKeep === true && savedX.intBack === undefined) savedX.intBack = (backChoice === 'all') ? 'all' : 'none';
  if(savedX && (savedX.isSub === true || savedX.isAcc === true) && rec.intKeep === true && backChoice !== undefined && !savedX.intDepDone) savedX.intBack = (backChoice === 'all') ? 'all' : 'none';
  try{ ovFormApply('accNextOv', savedX, edit); }catch(e){}
  try{ autoIncSync(); }catch(e){}
  save(); closeCapAcc(); _cmFilter = 'bank'; renderCapMoney(); renderCap();
  showToast(edit ? 'تم حفظ التعديل' : (par ? 'تم إنشاء الحساب الفرعي تحت «' + (par.accName || par.name) + '»' : 'تم فتح الحساب في ' + bk), true);
}
// ===== إنشاء شهادة بنكية: اسم الشهادة + حساب البنك + الفوائد + استحقاق شهري / كل 3 شهور / سنوي =====
let _certEditId = null, _certFreq = 'monthly';
function certPick(v){
  _certFreq = v;
  Array.prototype.forEach.call(document.getElementById('certFreq').children, function(b){ b.classList.toggle('active', b.dataset.v === v); });
  certCalc();
}
function certTermVal(){ const sel = document.getElementById('certTerm'); if(!sel) return 0; if(sel.value === 'custom') return Math.max(0, Math.round(Number(document.getElementById('certTermCustom').value) || 0)); return Number(sel.value) || 0; }
function certTermChange(){
  const sel = document.getElementById('certTerm'), cu = document.getElementById('certTermCustom');
  cu.style.display = sel.value === 'custom' ? '' : 'none';
  if(sel.value === 'custom'){ try{ cu.focus(); }catch(e){} }
  certCalc();
}
function certTermUI(){
  const t = certTermVal(), hint = document.getElementById('certEndHint'), row = document.getElementById('certRenewRow');
  row.style.display = t > 0 ? '' : 'none';
  if(!(t > 0)){ hint.textContent = 'من غير مدة: الشهادة مفتوحة والفوائد بتفضل مستمرة لحد ما تعدّلها أو تحذفها.'; return; }
  const dv = document.getElementById('certDate').value, d0 = new Date(dv ? dv + 'T12:00:00' : Date.now()), end = certAddM(new Date(d0.getFullYear(), d0.getMonth(), d0.getDate()), t);
  const amt = Number(document.getElementById('certAmt').value) || 0, rate = Number(document.getElementById('certRate').value) || 0, tot = amt > 0 && rate > 0 ? cgInt(amt * rate / 100 * t / 12) : 0;
  const ren = document.getElementById('certRenew').checked;
  hint.textContent = '📅 بتنتهي يوم ' + certDateTxt(end) + (ren ? ' — وبعدها بتتجدد تلقائيًا لنفس المدة.' : ' — بعدها الفوائد بتقف وهتتنبّه قبلها بـ ٣٠ و٧ و١ يوم.') + (tot > 0 ? ' · فوائد المدة (' + certTermTxt(t) + '): ' + fmt(tot) : '');
}
function certCalc(){
  try{ certTermUI(); }catch(e){}
  const amt = Number(document.getElementById('certAmt').value) || 0, rate = Number(document.getElementById('certRate').value) || 0, el = document.getElementById('certSum');
  const dv = document.getElementById('certDate').value, d0 = new Date(dv ? dv + 'T12:00:00' : Date.now()), day = toArabicDigits(d0.getDate());
  if(!(rate > 0)){ el.textContent = 'اكتب نسبة الفائدة عشان تظهر الفايدة المتوقعة'; return; }
  const annual = cgInt(amt * rate / 100);
  if(_certFreq === 'annual') el.textContent = '📆 فايدة سنوية: ' + fmt(annual) + ' — بتتصرف مرة كل سنة يوم ' + day + ' ' + MONTHS[d0.getMonth()] + '، وأول فايدة بعد سنة';
  else if(_certFreq === 'quarterly') el.textContent = '🧾 فايدة كل ٣ شهور: ' + fmt(cgInt(annual / 4)) + ' (سنويًا ' + fmt(annual) + ') — بتتصرف يوم ' + day + '، وأول فايدة بعد ٣ شهور';
  else el.textContent = '🗓 فايدة شهرية: ' + fmt(cgInt(annual / 12)) + ' (سنويًا ' + fmt(annual) + ') — بتتصرف كل يوم ' + day + ' من الشهر، وأول فايدة بعد شهر';
}
function openCapCert(x){
  if(x) x = mvRealOf(x);
  _certEditId = x ? x.id : null;
  document.getElementById('certTitle').textContent = x ? 'تعديل الشهادة' : 'إنشاء شهادة بنكية';
  const accs = capList().filter(z=> z.isAcc), sel = document.getElementById('certAcc'); sel.innerHTML = '';
  const o0 = document.createElement('option'); o0.value = ''; o0.textContent = accs.length ? '— من غير ربط بحساب —' : '— مفيش حسابات لسه —'; sel.appendChild(o0);
  accs.forEach(function(a){ const o = document.createElement('option'); o.value = a.id; o.textContent = '🏦 ' + a.name; sel.appendChild(o); });
  sel.value = x && x.accId ? x.accId : ''; if(sel.value !== (x && x.accId ? x.accId : '')) sel.value = '';
  document.getElementById('certAccHint').textContent = accs.length ? 'اختار الحساب اللي الشهادة تابعة له.' : 'اعمل «إنشاء حساب بنكي» الأول عشان تقدر تربط الشهادة بحساب.';
  document.getElementById('certName').value = x ? (x.certName || x.name || '') : '';
  document.getElementById('certAmt').value = x && x.amount ? x.amount : '';
  document.getElementById('certRate').value = x && x.rate ? x.rate : '';
  document.getElementById('certDate').value = dateToInputValue(x && x.date ? x.date : Date.now());
  document.getElementById('certIntOut').checked = !(x && x.intKeep === true);
  document.getElementById('certZk').checked = !(x && x.noZk === true);
  try{ ovFormFill('certNextOv', x); }catch(e){}
  { const tm = x ? certTermM(x) : 0, ts = document.getElementById('certTerm'), tc = document.getElementById('certTermCustom');
    ts.value = String(tm); if(ts.value !== String(tm)){ ts.value = 'custom'; tc.value = tm; } else tc.value = '';
    tc.style.display = ts.value === 'custom' ? '' : 'none';
    document.getElementById('certRenew').checked = !!(x && tm > 0 && x.autoRenew === true); }
  document.getElementById('certSaveBtn').textContent = x ? '💾 حفظ التعديل' : '📜 إنشاء الشهادة';
  certPick(x && (x.payFreq === 'annual' || x.payFreq === 'quarterly') ? x.payFreq : 'monthly');
  document.getElementById('capCertOverlay').classList.add('open');
  try{ document.querySelector('#capCertOverlay .modal-box').scrollTop = 0; }catch(e){}
}
function closeCapCert(){ document.getElementById('capCertOverlay').classList.remove('open'); _certEditId = null; }
function saveCapCert(backChoice){
  const cn = document.getElementById('certName').value.trim(), amt = Number(document.getElementById('certAmt').value) || 0, rate = Number(document.getElementById('certRate').value) || 0;
  if(!cn){ showToast('اكتب اسم الشهادة', false); return; }
  if(amt <= 0){ showToast('اكتب قيمة الشهادة', false); return; }
  if(rate <= 0){ showToast('اكتب نسبة الفائدة', false); return; }
  const term = certTermVal(); if(document.getElementById('certTerm').value === 'custom' && !(term >= 1 && term <= 600)){ showToast('اكتب مدة الشهادة بالشهور (من ١ لـ ٦٠٠)', false); return; }
  const accId = document.getElementById('certAcc').value, acc = capList().find(z=> z.id === accId);
  const rec = {name: acc && acc.bank ? cn + ' · ' + acc.bank : cn, certName: cn, accId: accId || undefined, payFreq: _certFreq, rate: rate, amount: amt, cat: 'money', sub: 'bank', isCert: true,
    date: inputValueToDate(document.getElementById('certDate').value, Date.now())};
  if(!document.getElementById('certIntOut').checked) rec.intKeep = true;
  if(!document.getElementById('certZk').checked) rec.noZk = true;
  if(term > 0){ rec.term = term; if(document.getElementById('certRenew').checked) rec.autoRenew = true; }
  const edit = !!_certEditId;
  { // لو لسه معلّم إن الفايدة بتتضاف للحساب: نسأل عن الفوايد اللي استحقت قبل كده
    const oldC = edit ? capList().find(z=> z.id === _certEditId) : null, newlyKeep = rec.intKeep === true && !(oldC && oldC.intKeep === true);
    if(newlyKeep && acc && backChoice === undefined && !window._ikPend){
      const tmp = Object.assign({}, oldC || {}, rec); if(rec.term === undefined) delete tmp.term; if(rec.autoRenew === undefined) delete tmp.autoRenew;
      let dues = []; try{ const n0 = new Date(), sod0 = new Date(n0.getFullYear(), n0.getMonth(), n0.getDate()).getTime(); dues = certIntDues(tmp, new Date(n0.getFullYear(), n0.getMonth(), n0.getDate(), 23, 59, 59, 999)).filter(d=> d.t < sod0 && d.a > 0); }catch(e){}
      if(dues.length){
        const sum = dues.reduce((t, d)=> t + d.a, 0);
        openConfirm('فوايد استحقت قبل كده', 'الشهادة دي استحق لها قبل النهارده ' + toArabicDigits(dues.length) + (dues.length === 1 ? ' فايدة' : ' فوايد') + ' = ' + fmt(sum) + '. تضيفهم كمان لرصيد الحساب؟ (لو لأ، الفايدة هتتضاف من النهارده بس وللشهور الجاية)',
          ()=> saveCapCert('all'), 'ضيفهم كلهم', 'لا، من النهارده بس', ()=> saveCapCert('none'));
        return;
      }
    }
  }
  if(edit){ const x = capList().find(z=> z.id === _certEditId); if(x){
    const pt = certTermM(x), pd = new Date(x.date || Date.now()).toDateString(); let ext0 = certExt(x);
    if(pt && x.autoRenew === true){ const i0 = certMatInfo(x); if(i0) ext0 = i0.cycle - 1; }   // كانت بتتجدد تلقائيًا: الدورات اللي عدّت بتتحسب كتجديدات
    delete x.intKeep; delete x.noZk; delete x.accId; delete x.term; delete x.autoRenew; delete x.ext; rec.edAt = Date.now(); Object.assign(x, rec);
    if(rec.term && !rec.autoRenew && rec.term === pt && new Date(rec.date).toDateString() === pd && ext0 > 0) x.ext = ext0;
  } }
  else capList().push(Object.assign({id: uid()}, rec));
  try{ const cx = edit ? capList().find(z=> z.id === _certEditId) : capList()[capList().length - 1]; if(cx && rec.intKeep === true){ cx.intBack = (backChoice === 'all') ? 'all' : 'none'; } }catch(e){}
  try{ const cx2 = edit ? capList().find(z=> z.id === _certEditId) : capList()[capList().length - 1]; ovFormApply('certNextOv', cx2, edit); }catch(e){}
  try{ autoIncSync(); }catch(e){}
  save(); closeCapCert(); _cmFilter = 'bank'; renderCapMoney(); renderCap();
  showToast(edit ? 'تم حفظ التعديل' : 'تم إنشاء الشهادة', true);
}
function cmCalcInt(){
  const amt = Number(document.getElementById('cmAmt').value) || 0, rate = Number(document.getElementById('cmRate').value) || 0, annual = cgInt(amt * rate / 100);
  document.getElementById('cmAnnual').textContent = fmt(annual);
  const rem = document.getElementById('cmRem'), auto = cgInt(annual / 12);
  rem.placeholder = auto > 0 ? 'تلقائي: ' + auto : 'تلقائي';
  document.getElementById('cmMonthly').textContent = fmt(_cmRemTouched ? (Number(rem.value) || 0) : auto);
}
function penDay(x){ return new Date(x.date || Date.now()).getDate(); }
function penDueOf(x, y, m){ return new Date(y, m, Math.min(penDay(x), new Date(y, m + 1, 0).getDate())); }
function penStart(x){ const d = new Date(x.date || Date.now()); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
function penActive(x, y, m){ return (Number(x.amount) || 0) > 0 && penDueOf(x, y, m) >= penStart(x); }
function pensionDue(y, m, d){
  return capList().filter(x=> capCatOf(x) === 'money' && capSubOf(x) === 'pension' && penActive(x, y, m) && penDueOf(x, y, m).getDate() === d)
    .map(x=> ({name: x.name, amt: penAmtAt(x, penDueOf(x, y, m))}));
}
// المعاش القادم: نفس فكرة تنبيه الفوائد — للشهر الحالي بس، وبيختفي أول ما المعاش يستحق (يجي يومه)، ويرجع مع الشهر الجديد.
// استثناء: معاش الشهر الجاي لو موعده خلال ٣ أيام (مثلاً يوم ١) بيظهر قبله.
function penNextInfo(){
  const now = new Date(), t0 = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime(), pens = capList().filter(x=> capCatOf(x) === 'money' && capSubOf(x) === 'pension');
  for(let k = 0; k <= 1; k++){
    const dt = new Date(now.getFullYear(), now.getMonth() + k, 1), y = dt.getFullYear(), m = dt.getMonth(); let rows = [];
    pens.forEach(function(x){ if(!penActive(x, y, m)) return; const due = penDueOf(x, y, m), amt = penAmtAt(x, due); if(due > now && amt > 0) rows.push({name: x.name, due: due, amt: amt}); });
    if(k === 1) rows = rows.filter(function(r){ return (r.due.getTime() - t0) / 864e5 <= 3; });
    if(rows.length){ rows.sort(function(a, b){ return a.due - b.due; }); return {y: y, m: m, rows: rows, total: rows.reduce(function(t, r){ return t + r.amt; }, 0), first: rows[0].due}; }
  }
  return null;
}
function penNextCard(){
  if(capIsPast() || mvPast()) return null;
  const info = penNextInfo(); if(!info) return null;
  const now = new Date(), days = Math.max(0, Math.ceil((info.first - now) / 864e5));
  const c = document.createElement('div'); c.className = 'bn-card pn' + (days <= dueLead() ? ' soon' : '');
  const add = function(cls, txt){ const d = document.createElement('div'); d.className = cls; d.textContent = txt; c.appendChild(d); return d; };
  add('t', '🔔 المعاش القادم — ' + MONTHS[info.m] + ' ' + toArabicDigits(info.y));
  add('a', fmt(cgRound(info.total)) + ' ج');
  const lines = info.rows.map(function(r){ return r.name + ' ' + fmt(cgRound(r.amt)) + ' (' + toArabicDigits(r.due.getDate()) + ')'; });
  add('r', '⏳ ' + gFmt(info.first) + ' · ' + bkDaysTxt(days) + (info.rows.length > 1 ? '\n💳 ' + lines.join(' · ') : '')).style.whiteSpace = 'pre-line';
  return c;
}
function renderPensionPanel(){
  if(_cmFilter !== 'pension') return;
  const box = document.getElementById('cmInterest');
  const pens = cmSrcList().filter(x=> capCatOf(x) === 'money' && capSubOf(x) === 'pension');
  box.style.display = 'block'; box.innerHTML = '';
  const yr = cmYear(), now = new Date(), monthlyAll = pens.reduce((t,x)=> t + (Number(x.amount) || 0), 0);
  const months = MONTHS.map((mn, m)=> ({mn, m, items: pens.filter(x=> penActive(x, yr, m)).map(x=>{ const due = penDueOf(x, yr, m); return {x, day: due.getDate(), amt: penAmtAt(x, due), reached: due <= now}; }).sort((a,b)=> a.day - b.day)}));
  const received = months.reduce((t,mo)=> t + mo.items.filter(e=> e.reached).reduce((a,e)=> a + e.amt, 0), 0);
  const expectedYear = months.reduce((t,mo)=> t + mo.items.reduce((a,e)=> a + e.amt, 0), 0);
  const isCur = yr === now.getFullYear();
  let monthlyY = 0; for(let m = 11; m >= 0; m--){ if(months[m].items.length){ monthlyY = months[m].items.reduce((t,e)=> t + e.amt, 0); break; } }
  const mk = (icon, txt, cls)=>{ const d = document.createElement('div'); d.className = 'bk-sub ' + cls; d.innerHTML = '<span class="bk-si"></span><b></b>'; d.children[0].textContent = icon; d.children[1].textContent = txt; return d; };

  // ١) تنبيه المعاش القادم: خارج المجموعة (فوقها)، وبيختفي أول ما المعاش يستحق
  if(isCur){ try{ const nc = penNextCard(); if(nc) box.appendChild(nc); }catch(e){ console.error(e); } }

  // ٢) المجموعة القابلة للطي: الرأس = «المعاشات — السنة»
  const grp = document.createElement('div'); grp.className = 'bk-grp';
  const body = document.createElement('div'); body.className = 'bk-body';
  const pills = isCur ? [['💳 الشهري', fmt(cgRound(monthlyAll))], ['📆 السنة', fmt(cgRound(expectedYear))]] : [['💳 آخر شهر', fmt(cgRound(monthlyY))], ['📆 السنة', fmt(cgRound(expectedYear))]];
  grp.appendChild(bkGroupHead(grp, body, yr, pens.length, pills, {key: 'pension', icon: '💳', title: 'المعاشات'}));
  grp.appendChild(body); box.appendChild(grp);

  body.appendChild(bkYearNav(yr));
  const sum = (a, b, ca, cb)=>{ const r = document.createElement('div'); r.className = 'gi-sumrow t3d'; r.innerHTML = '<span><small></small><b></b></span><span><small></small><b></b></span>'; [a, b].forEach((p, i)=>{ r.children[i].children[0].textContent = p[0]; r.children[i].children[1].textContent = p[1]; r.children[i].classList.add(i ? cb : ca); }); body.appendChild(r); };
  if(isCur) sum(['💳 المعاش الشهري', fmt(cgRound(monthlyAll))], ['📆 السنة المتوقعة', fmt(cgRound(expectedYear))], 'v-gold', 'v-green');
  else sum(['💳 المعاش الشهري (آخر شهر)', fmt(cgRound(monthlyY))], ['📆 معاشات سنة ' + toArabicDigits(yr), fmt(cgRound(expectedYear))], 'v-gold', 'v-green');
  cmPastNote(body, yr);
  if(isCur){ const nt = nextDueTxt('pension'); if(nt){ const n = document.createElement('div'); n.className = 'bk-note'; n.textContent = nt; body.appendChild(n); } }
  if(pens.length && isCur){
    const pH = mk('💳', 'المعاشات المسجلة', 'sc-y'); body.appendChild(pH);
    const acc = document.createElement('div'); acc.className = 'gi-rows'; acc.style.cssText = 'max-height:none; overflow:visible;'; cmTblToggle(pH, acc, 'penacc');
    pens.forEach(x=> acc.appendChild(mcCard(x, {})));
    body.appendChild(acc);
  }
  const tblH = mk('🗓', 'جدول استحقاق المعاشات', 'sc-b'); body.appendChild(tblH);
  const list = document.createElement('div'); list.className = 'gi-rows'; list.style.cssText = 'max-height:none; overflow:visible;';
  cmTblToggle(tblH, list, 'pension');
  months.forEach(mo=>{
    const got = mo.items.filter(e=> e.reached).reduce((t,e)=> t + e.amt, 0), exp = mo.items.reduce((t,e)=> t + e.amt, 0);
    const d = document.createElement('div'); d.className = 'gi-row'; d.innerHTML = '<span></span><b></b><span></span>';
    d.children[0].textContent = !mo.items.length ? '➖' : (mo.items.every(e=> e.reached) ? '✅' : '⏳');
    d.children[1].textContent = mo.mn;
    if(mo.items.length && got < exp){ const det = document.createElement('span'); det.className = 'cg-det'; det.textContent = 'المتوقع ' + fmt(cgRound(exp)); d.children[1].appendChild(det); }
    d.children[2].textContent = mo.items.length ? fmt(cgRound(got)) : '—';
    if(!mo.items.length) d.style.opacity = '.5';
    list.appendChild(d);
    mo.items.forEach(e=>{
      const r = document.createElement('div'); r.className = 'gi-row int-item'; r.innerHTML = '<span></span><b></b><span></span>';
      r.children[0].textContent = e.reached ? '✅' : '⏳';
      r.children[1].textContent = toArabicDigits(e.day) + ' ' + mo.mn + ' — ' + e.x.name;
      r.children[2].textContent = fmt(e.amt);
      { const mk2 = document.createElement('span'); mk2.className = 'cg-det'; mk2.textContent = e.reached ? (e.x.intKeep === true ? '✅ أُضيفت لرصيد البنك' : '✅ تم التحويل والصرف') : '⏳ لسه ما جاش موعده'; r.children[1].appendChild(mk2); }
      if(!e.reached) r.style.opacity = '.6';
      list.appendChild(r);
    });
  });
  const tot = document.createElement('div'); tot.className = 'gi-row gi-tot'; tot.innerHTML = '<span>Σ</span><b></b><span></span>';
  tot.children[1].textContent = 'استُلم حتى الآن (من ' + fmt(cgRound(expectedYear)) + ' متوقعة)'; tot.children[2].textContent = fmt(cgRound(received)); list.appendChild(tot);
  body.appendChild(list);
  if(!pens.length){ const e = document.createElement('div'); e.className = 'mc-empty'; e.textContent = 'مفيش معاشات مسجلة لسه'; body.appendChild(e); }
  { const f = document.createElement('div'); f.className = 'bk-note foot'; f.textContent = '↻ المعاشات بتستمر تلقائيًا كل سنة بنفس المبلغ والموعد لحد ما تعدّلها أو تحذفها.'; body.appendChild(f); }
}
function bankInterestDue(y, m, d){
  return capList().filter(x=> capCatOf(x) === 'money' && capSubOf(x) === 'bank' && bankActive(x, y, m) && bankDueOf(x, y, m).getDate() === d)
    .map(x=> ({name: x.name, amt: bankMonthlyAt(x, bankDueOf(x, y, m))}));
}
// الفائدة الشهرية القادمة: أقرب شهر فيه فوايد لسه ما استحقتش، بإجمالي البنوك وتفصيل كل بنك (وممكن تكتب المبلغ بنفسك)
// التنبيه بيخص الشهر الحالي بس: أول ما الفايدة تستحق (يجي يومها) بيختفي، وبيرجع مع بداية الشهر الجديد.
// استثناء واحد: فايدة الشهر الجاي لو موعدها خلال ٣ أيام (مثلاً يوم ١) بتظهر قبلها عشان ما تعدّيش من غير تنبيه.
function bankNextMonthInfo(){
  const now = new Date(), banks = capList().filter(x=> capCatOf(x) === 'money' && capSubOf(x) === 'bank'), t0 = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  for(let k = 0; k <= 1; k++){
    const dt = new Date(now.getFullYear(), now.getMonth() + k, 1), y = dt.getFullYear(), m = dt.getMonth(); let rows = [];
    banks.forEach(function(x){ if(!bankActive(x, y, m)) return; const due = bankDueOf(x, y, m); if(due > now) rows.push({name: x.name, due: due, amt: bankMonthlyAt(x, due)}); });
    if(k === 1) rows = rows.filter(function(r){ return (r.due.getTime() - t0) / 864e5 <= 3; });
    if(rows.length){ rows.sort(function(a, b){ return a.due - b.due; }); return {y: y, m: m, rows: rows, total: rows.reduce(function(t, r){ return t + r.amt; }, 0), first: rows[0].due}; }
  }
  return null;
}
function bkDaysTxt(n){ return n <= 0 ? 'النهاردة' : (n === 1 ? 'غدًا' : (n === 2 ? 'باقي يومين' : 'باقي ' + toArabicDigits(n) + (n <= 10 ? ' أيام' : ' يوم'))); }
function bankNextCard(){
  if(capIsPast() || mvPast()) return null;
  const info = bankNextMonthInfo(); if(!info) return null;
  const key = info.y + '-' + info.m, man = data.bankNextManual && data.bankNextManual.key === key ? Number(data.bankNextManual.amt) : null;
  const total = man !== null && !isNaN(man) ? man : info.total, now = new Date();
  const c = document.createElement('div'); c.className = 'bn-card'; c.setAttribute('role', 'button');
  { const dl = Math.max(0, Math.ceil((info.first - now) / 864e5)); if(dl <= dueLead()) c.classList.add('soon'); }   // يوم / يومين قبل الاستحقاق: الكارت بيلمع
  const add = function(cls, txt){ const d = document.createElement('div'); d.className = cls; d.textContent = txt; c.appendChild(d); return d; };
  add('t', '🔔 الفائدة الشهرية القادمة — ' + MONTHS[info.m] + ' ' + toArabicDigits(info.y));
  add('a', fmt(cgInt(total)) + ' ج');
  const days = Math.max(0, Math.ceil((info.first - now) / 864e5));
  const lines = info.rows.map(function(r){ return r.name + ' ' + fmt(cgInt(r.amt)) + ' (' + toArabicDigits(r.due.getDate()) + ')'; });
  add('r', '⏳ ' + gFmt(info.first) + ' · ' + bkDaysTxt(days) + (info.rows.length > 1 ? '\n🏦 ' + lines.join(' · ') : ''));
  c.lastChild.style.whiteSpace = 'pre-line';
  add('e', man !== null && !isNaN(man) ? '✍️ مكتوب بإيدك (التلقائي: ' + fmt(cgInt(info.total)) + ') — اضغط للتعديل' : '✏️ اضغط لكتابة المبلغ بنفسك');
  c.onclick = function(){
    if(c.querySelector('.ed')) return;
    const ed = document.createElement('div'); ed.className = 'ed';
    const inp = document.createElement('input'); inp.type = 'number'; inp.step = 'any'; inp.inputMode = 'decimal'; inp.placeholder = 'المبلغ'; inp.value = man !== null && !isNaN(man) ? man : '';
    const ok = document.createElement('button'); ok.type = 'button'; ok.textContent = 'حفظ';
    const rs = document.createElement('button'); rs.type = 'button'; rs.textContent = 'تلقائي';
    ed.onclick = function(e){ e.stopPropagation(); };
    ok.onclick = function(e){ e.stopPropagation(); const v = Number(inp.value); if(inp.value !== '' && !isNaN(v) && v >= 0) data.bankNextManual = {key: key, amt: v}; else delete data.bankNextManual; save(); renderBankInterest(); };
    rs.onclick = function(e){ e.stopPropagation(); delete data.bankNextManual; save(); renderBankInterest(); };
    ed.appendChild(inp); ed.appendChild(ok); ed.appendChild(rs); c.appendChild(ed); inp.focus();
  };
  return c;
}
// ===== مجموعة «الفوائد البنكية» القابلة للطي: الرأس = بطاقة الفوائد بالتاريخ (السنة)، والتفاصيل جواها =====
function bkGroupHead(grp, body, yr, count, pills, o){
  o = o || {key: 'bank', icon: '📆', title: 'الفوائد البنكية'};
  const h = document.createElement('div'); h.className = 'bk-hd'; h.setAttribute('role', 'button'); h.tabIndex = 0;
  h.innerHTML = '<span class="bk-ic"></span><span class="bk-tt"><b class="bk-ttl"></b><small class="bk-cnt"></small><span class="bk-pills"></span></span><span class="plus-badge in-card"></span>';
  h.querySelector('.bk-ic').textContent = o.icon;
  h.querySelector('.bk-ttl').textContent = o.title + ' — ' + toArabicDigits(yr);
  h.querySelector('.bk-cnt').textContent = count ? toArabicDigits(count) + (count === 1 ? ' بند' : (count <= 10 ? ' بنود' : ' بند')) + ' · دوس للطي والفتح' : 'مفيش حسابات أو شهادات لسه';
  const pl = h.querySelector('.bk-pills');
  pills.forEach(function(p){ const s = document.createElement('span'), v = document.createElement('b'); s.textContent = p[0] + ' '; v.textContent = p[1]; s.appendChild(v); pl.appendChild(s); });
  const badge = h.querySelector('.plus-badge');
  const upd = function(anim){
    const open = _cmGrpOpen[o.key] !== false; grp.classList.toggle('open', open); body.style.display = open ? '' : 'none'; h.setAttribute('aria-expanded', open ? 'true' : 'false');
    if(anim) setBadgeState(badge, open); else { badge.textContent = open ? '−' : '+'; badge.classList.toggle('is-open', open); }
  };
  h.onclick = function(){ _cmGrpOpen[o.key] = !(_cmGrpOpen[o.key] !== false); upd(true); };
  h.onkeydown = function(e){ if(e.key === 'Enter' || e.key === ' '){ e.preventDefault(); h.click(); } };
  upd(false);
  return h;
}
function bkYearNav(yr){
  const r = document.createElement('div'); r.className = 'bk-yrnav';
  const btn = function(txt, d){ const b = document.createElement('button'); b.type = 'button'; b.className = 'bk-yb'; b.textContent = txt; b.onclick = function(){ cmShiftYear(d); }; return b; };
  r.appendChild(btn('▸ ' + toArabicDigits(yr - 1), -1));
  const mid = document.createElement('span'); mid.className = 'bk-ymid'; mid.textContent = '📅 ' + toArabicDigits(yr); r.appendChild(mid);
  r.appendChild(btn(toArabicDigits(yr + 1) + ' ◂', 1));
  return r;
}
function renderBankInterest(){
  const box = document.getElementById('cmInterest');
  const banks = cmSrcList().filter(x=> capCatOf(x) === 'money' && capSubOf(x) === 'bank');
  if(_cmFilter !== 'bank'){ box.style.display = 'none'; return; }
  box.style.display = 'block'; box.innerHTML = '';
  const yr = cmYear(), now = new Date();
  const annualAll = banks.reduce((t,x)=> t + bankAnnualAny(x), 0), monthlyAll = banks.reduce((t,x)=> t + bankMonthly(x), 0);
  // جدول السنة: كل فائدة في موعدها، وبتتحسب من أول يوم استحقاقها
  const months = MONTHS.map((mn, m)=> ({mn, m, items: banks.filter(x=> bankActive(x, yr, m)).map(x=>{ const due = bankDueOf(x, yr, m); return {x, day: due.getDate(), amt: bankMonthlyAt(x, due), reached: due <= now}; }).sort((a,b)=> a.day - b.day)}));
  const received = months.reduce((t,mo)=> t + mo.items.filter(e=> e.reached).reduce((a,e)=> a + e.amt, 0), 0);
  const expectedYear = months.reduce((t,mo)=> t + mo.items.reduce((a,e)=> a + e.amt, 0), 0);
  const isCur = yr === now.getFullYear();   // الكروت اللي بتبص للنهارده (القادمة / الشهر الحالي / الأرصدة) بتظهر في السنة الحالية بس
  let monthlyY = 0; for(let m = 11; m >= 0; m--){ const its = months[m].items.filter(e=> bankPer(e.x) === 1); if(its.length){ monthlyY = its.reduce((t,e)=> t + e.amt, 0); break; } }
  // عنوان فرعي جوه المجموعة (بيتطوي بنفس cmTblToggle): أيقونة ملوّنة + عنوان
  const mk = (icon, txt, cls)=>{ const d = document.createElement('div'); d.className = 'bk-sub ' + cls; d.innerHTML = '<span class="bk-si"></span><b></b>'; d.children[0].textContent = icon; d.children[1].textContent = txt; return d; };

  // ١) التنبيه بالفائدة القادمة: خارج المجموعة (فوقها)، وبيختفي أول ما الفايدة تستحق
  if(isCur){ try{ const nc = bankNextCard(); if(nc) box.appendChild(nc); }catch(e){ console.error(e); } }

  // ٢) المجموعة القابلة للطي: الرأس = «الفوائد البنكية — السنة»، وتحته كل التفاصيل
  const grp = document.createElement('div'); grp.className = 'bk-grp';
  const body = document.createElement('div'); body.className = 'bk-body';
  const pills = isCur ? [['🗓 الشهرية', fmt(cgInt(monthlyAll))], ['📆 السنوية', fmt(cgInt(annualAll))]] : [['🗓 آخر شهر', fmt(cgInt(monthlyY))], ['📆 السنة', fmt(cgInt(expectedYear))]];
  grp.appendChild(bkGroupHead(grp, body, yr, banks.length, pills));
  grp.appendChild(body); box.appendChild(grp);

  body.appendChild(bkYearNav(yr));
  const sum = (a, b, ca, cb)=>{ const r = document.createElement('div'); r.className = 'gi-sumrow t3d'; r.innerHTML = '<span><small></small><b></b></span><span><small></small><b></b></span>'; [a, b].forEach((p, i)=>{ r.children[i].children[0].textContent = p[0]; r.children[i].children[1].textContent = p[1]; r.children[i].classList.add(i ? cb : ca); }); body.appendChild(r); };
  if(isCur) sum(['📆 الفائدة السنوية', fmt(cgInt(annualAll))], ['🗓 الفائدة الشهرية', fmt(cgInt(monthlyAll))], 'v-blue', 'v-green');
  else sum(['📆 فوائد سنة ' + toArabicDigits(yr), fmt(cgInt(expectedYear))], ['🗓 الفائدة الشهرية (آخر شهر)', fmt(cgInt(monthlyY))], 'v-blue', 'v-green');
  cmPastNote(body, yr);
  if(isCur){ const nt = nextDueTxt('bank'); if(nt){ const n = document.createElement('div'); n.className = 'bk-note'; n.textContent = nt; body.appendChild(n); } }

  // فوائد كل مجموعة / بنك على حدة (بتزيد في موعد كل فائدة من الشهر)
  {
    const nowC = new Date(), yC = nowC.getFullYear(), mC = nowC.getMonth(), grps = capGroups('money');
    const sets = grps.map(g=> ({name: g.name, color: g.color || '#7c4ddb', items: banks.filter(b=> b.grp === g.id && bankMonthly(b) > 0)}));
    const loose = banks.filter(b=> !grps.some(g=> g.id === b.grp) && bankMonthly(b) > 0);
    if(loose.length) sets.push({name: 'بدون مجموعة', color: '#6b7280', items: loose});
    const act = sets.filter(z=> z.items.length);
    if(act.length && isCur){
      const totGot = cgInt(act.reduce((t, z)=> t + grpIntStats(z.items, nowC).got, 0));
      const gH = mk('🏦', 'فوائد البنوك لشهر ' + MONTHS[mC] + ' — ' + fmt(totGot), 'sc-g'); body.appendChild(gH);
      const gWrap = document.createElement('div'); cmTblToggle(gH, gWrap, 'bankgrp');
      act.forEach(z=>{
        const st = grpIntStats(z.items, nowC);
        const c = document.createElement('div'); c.className = 'gl-gcard mc-gc';
        c.style.setProperty('--gc', z.color); c.style.setProperty('--gcs', hexA(z.color, .16)); c.style.setProperty('--gcl', hexA(z.color, .45));
        const hd = document.createElement('div'); hd.className = 'gc-hd';
        const nm = document.createElement('span'); nm.className = 'gc-n'; nm.textContent = '📁 ' + z.name; hd.appendChild(nm);
        const big = document.createElement('b'); big.className = 'gc-v'; big.textContent = fmt(st.got); hd.appendChild(big); c.appendChild(hd);
        const ln = (t)=>{ const e = document.createElement('div'); e.className = 'gc-ln'; e.textContent = t; c.appendChild(e); };
        ln('فوائد شهر ' + MONTHS[mC] + ' (وصل حتى الآن)' + (st.got < st.exp ? ' — المتوقع ' + fmt(st.exp) : ' ✅'));
        ln('وصل في ' + toArabicDigits(yC) + ': ' + fmt(st.yGot) + ' من ' + fmt(st.yExp) + ' متوقعة');
        ln('إجمالي الفوائد منذ البداية: ' + fmt(st.since));
        z.items.slice().sort((a, b)=> bankDay(a) - bankDay(b)).forEach(x=>{
          const r = bankIntMonth(x, yC, mC, nowC), row = document.createElement('div');
          row.className = 'gc-it' + (r.got > 0 || !r.exp ? '' : ' wait');
          const a = document.createElement('span'); a.textContent = (r.got > 0 ? (x.intKeep === true ? '✅ أُضيفت للرصيد · ' : '✅ تم التحويل والصرف · ') : '⏳ ') + '🏦 ' + x.name + (r.due ? ' · يوم ' + toArabicDigits(r.due.getDate()) : '');
          const b = document.createElement('b'); b.textContent = r.exp ? fmt(r.exp) : '—'; row.appendChild(a); row.appendChild(b); c.appendChild(row);
        });
        gWrap.appendChild(c);
      });
      body.appendChild(gWrap);
    }
  }
  // الحسابات
  if(banks.length && isCur){
    const aH = mk('📜', 'الشهادات', 'sc-v'); body.appendChild(aH);
    const acc = document.createElement('div'); acc.className = 'gi-rows'; acc.style.cssText = 'max-height:none; overflow:visible;'; cmTblToggle(aH, acc, 'bankacc');
    banks.forEach(x=> acc.appendChild(mcCard(x, {})));
    body.appendChild(acc);
  }
  // الجدول
  const tblH = mk('🗓', 'جدول الفوائد الشهرية', 'sc-b'); body.appendChild(tblH);
  const list = document.createElement('div'); list.className = 'gi-rows'; list.style.cssText = 'max-height:none; overflow:visible;';
  cmTblToggle(tblH, list, 'bank');
  months.forEach(mo=>{
    const got = mo.items.filter(e=> e.reached).reduce((t,e)=> t + e.amt, 0), exp = mo.items.reduce((t,e)=> t + e.amt, 0);
    const d = document.createElement('div'); d.className = 'gi-row'; d.innerHTML = '<span></span><b></b><span></span>';
    d.children[0].textContent = !mo.items.length ? '➖' : (mo.items.every(e=> e.reached) ? '✅' : '⏳');
    d.children[1].textContent = mo.mn;
    if(mo.items.length && got < exp){ const det = document.createElement('span'); det.className = 'cg-det'; det.textContent = 'المتوقع ' + fmt(cgInt(exp)); d.children[1].appendChild(det); }
    d.children[2].textContent = mo.items.length ? fmt(cgInt(got)) : '—';
    if(!mo.items.length) d.style.opacity = '.5';
    list.appendChild(d);
    const kids = [];
    mo.items.forEach(e=>{
      const r = document.createElement('div'); r.className = 'gi-row int-item'; r.innerHTML = '<span></span><b></b><span></span>'; kids.push(r);
      r.children[0].textContent = e.reached ? '✅' : '⏳';
      r.children[1].textContent = toArabicDigits(e.day) + ' ' + mo.mn + ' — ' + e.x.name + (e.x.rate ? ' (' + toArabicDigits(Number(e.x.rate)) + '٪)' : '');
      r.children[2].textContent = fmt(e.amt);
      { const mk2 = document.createElement('span'); mk2.className = 'cg-det'; mk2.textContent = e.reached ? (e.x.intKeep === true ? '✅ أُضيفت لرصيد البنك' : '✅ تم التحويل والصرف') : '⏳ لسه ما جاش موعده'; r.children[1].appendChild(mk2); }
      if(!e.reached) r.style.opacity = '.6';
      list.appendChild(r);
    });
    if(mo.items.length){   // دوس على الشهر يظهر ويخفي فوايده
      const mkey = 'bank:' + yr + ':' + mo.m, bd = document.createElement('span'); bd.className = 'plus-badge pb-teal pb-sm in-card'; d.appendChild(bd); d.style.cursor = 'pointer';
      const upd = ()=>{ const open = _cmMonthOpen.has(mkey); kids.forEach(k=> k.style.display = open ? '' : 'none'); setBadgeState(bd, open); };
      d.onclick = ()=>{ if(_cmMonthOpen.has(mkey)) _cmMonthOpen.delete(mkey); else _cmMonthOpen.add(mkey); upd(); };
      upd();
    }
  });
  const tot = document.createElement('div'); tot.className = 'gi-row gi-tot'; tot.innerHTML = '<span>Σ</span><b></b><span></span>';
  tot.children[1].textContent = 'وصل حتى الآن (من ' + fmt(cgInt(expectedYear)) + ' متوقعة)'; tot.children[2].textContent = fmt(cgInt(received)); list.appendChild(tot);
  body.appendChild(list);
  if(!banks.length){ const e = document.createElement('div'); e.className = 'mc-empty'; e.textContent = 'مفيش شهادات بنكية لسه'; body.appendChild(e); }
  { const f = document.createElement('div'); f.className = 'bk-note foot'; f.textContent = '↻ الفوائد بتستمر تلقائيًا كل سنة بنفس النسبة والمواعيد لحد ما تعدّلها أو تحذفها.'; body.appendChild(f); }
}
// ===== المعاش بيتحط في رصيد حساب بنكي: كل شهر في يوم الاستحقاق بيزيد رصيد الحساب (بدل ما يتحول للدخل العام) =====
function penDepFrom(x){ return x && x.payFrom ? new Date(x.payFrom) : null; }
function penDepAcc(x){ if(!x || !x.payAcc) return null; return capRaw().find(function(z){ return z && z.id === x.payAcc && z.isAcc && capCatOf(z) === 'money'; }) || null; }
function penDepOn(x, y, m){ const f = penDepFrom(x); return !!(f && penDepAcc(x) && penDueOf(x, y, m).getTime() >= f.getTime()); }
// الاستحقاقات من أول موعد المعاش لحد النهارده (كل واحدة {y, m, due})
function penBackList(dateMs){
  const x = {date: dateMs}, st = penStart(x), now = new Date(), eod = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999).getTime(), out = [];
  let y = st.getFullYear(), m = st.getMonth(), g = 0;
  while((y < now.getFullYear() || (y === now.getFullYear() && m <= now.getMonth())) && g++ < 1200){
    const due = penDueOf(x, y, m); if(due.getTime() >= st.getTime() && due.getTime() <= eod) out.push({y: y, m: m, due: due});
    m++; if(m > 11){ m = 0; y++; }
  }
  return out;
}
var _cmPenGenTouched = false;
// هل معاش الشهر ده بيتحوّل للدخل العام؟ الاختيار الصريح (penGen) هو الأساس، والمعاش القديم بيفضل زي ما كان (اللي ليه حساب بنكي مش بيتحوّل)
function penGenAt(x, due, y, m){   // القاعدة وقت موعد معيّن: آخر تغيير سجّلته قبل الموعد ده. المواعيد اللي قبل أول تغيير بتفضل على القاعدة القديمة
  const h = Array.isArray(x && x.penGenH) ? x.penGenH : null;
  if(h && h.length){ let v; h.forEach(function(e){ if(e.f <= due) v = e.v; }); if(v !== undefined) return v; }
  else if(x && (x.penGen === true || x.penGen === false)) return x.penGen;
  return !penDepOn(x, y, m);
}
function penToGen(x, y, m){ return penGenAt(x, penDueOf(x, y, m).getTime(), y, m); }
function penFutureFrom(){ const n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1).getTime(); }   // التغيير بيسري من بكره، واللي استحق لحد النهارده يفضل زي ما هو
// سطر الحالة تحت قيمة المعاش في المربع: استحق الشهر ده ولا لسه (ويوم كام)
// ===== مربع «معاشي» في أموال: استحق هذا الشهر / حُوّل إلى البنك / انتظر الشهر القادم =====
function penBoxInfo(now0){
  const now = now0 || new Date(), y = now.getFullYear(), m = now.getMonth(), eod = new Date(y, m, now.getDate(), 23, 59, 59, 999);
  const items = capList().filter(function(x){ return x && capCatOf(x) === 'money' && capSubOf(x) === 'pension' && (Number(x.amount) || 0) > 0; });
  if(!items.length) return null;
  let keptNow = 0, nKept = 0, nBank = 0, nGen = 0;
  items.forEach(function(x){
    const d = penDueOf(x, y, m), arrived = penActive(x, y, m) && d <= eod;
    if(!arrived) return;
    if(penDepOn(x, y, m)) nBank++;
    else if(penToGen(x, y, m)) nGen++;
    else { keptNow += penAmtAt(x, d); nKept++; }
  });
  if(nKept) return {value: keptNow, status: '✅ استحق هذا الشهر', ok: true};
  if(nBank) return {value: 0, status: '✅ حُوّل إلى البنك', ok: true};
  if(nGen) return {value: 0, status: '✅ حُوّل للدخل العام', ok: true};
  return {value: 0, status: '⏳ انتظر الاستحقاق', ok: false};
}
function cmPenStatus(){
  const now = new Date(), y = now.getFullYear(), m = now.getMonth(), eod = new Date(y, m, now.getDate(), 23, 59, 59, 999);
  const pens = capList().filter(function(x){ return capCatOf(x) === 'money' && capSubOf(x) === 'pension' && penActive(x, y, m); });
  if(!pens.length) return '';
  const later = pens.map(function(x){ return penDueOf(x, y, m); }).filter(function(d){ return d > eod; }).sort(function(a, b){ return a - b; });
  if(later.length) return '⏳ يستحق يوم ' + toArabicDigits(later[0].getDate());
  return '✅ استحق الشهر ده';
}
// معاش مش بيتحوّل للدخل العام ومش بيتحط في حساب بنكي: بيتجمّع رصيده كل شهر في موعده ويتصرف من «صرف من الأموال»
function penKeptNow(x){ const n = new Date(); return !penToGen(x, n.getFullYear(), n.getMonth()) && !penDepOn(x, n.getFullYear(), n.getMonth()); }
function penKeepAvail(x){
  let sum = 0;
  try{
    const now = new Date(), eod = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999), st = penStart(x);
    let y = st.getFullYear(), m = st.getMonth(), g = 0;
    while((y < now.getFullYear() || (y === now.getFullYear() && m <= now.getMonth())) && g++ < 600){
      if(penActive(x, y, m) && penDueOf(x, y, m) <= eod && !penToGen(x, y, m) && !penDepOn(x, y, m)) sum += penAmtAt(x, penDueOf(x, y, m));
      m++; if(m > 11){ m = 0; y++; }
    }
  }catch(e){}
  return Math.max(0, cgInt(sum - (Number(x.penSpent) || 0)));
}
function penDepositSync(){
  let ch = false;
  try{
    const list = capRaw(), now = new Date(), eod = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999).getTime();
    list.forEach(function(x){
      if(!x || capCatOf(x) !== 'money' || capSubOf(x) !== 'pension') return;
      // ربط قديم كان بيبدأ من يوم الربط بس (فالشهور اللي استحقت قبله ما كانتش بتتضاف): نكمّل من أول موعد لمرة واحدة، لو العدد معقول (١٢ شهر أو أقل)
      if(x.payAcc && x.payFrom && !x.depBack && penDepAcc(x)){
        x.depBack = 1; ch = true;
        const st = penStart(x).getTime(), nb = penBackList(x.date).length;
        if(st < Number(x.payFrom) && nb > 0 && nb <= 12) x.payFrom = st;
      }
      const f = penDepFrom(x), acc = penDepAcc(x), amt = cgInt(x.amount); if(!f || !acc || !(amt > 0)) return;
      if(!x.depDone || typeof x.depDone !== 'object') x.depDone = {};
      let y = f.getFullYear(), m = f.getMonth(), g = 0;
      while((y < now.getFullYear() || (y === now.getFullYear() && m <= now.getMonth())) && g++ < 240){
        const due = penDueOf(x, y, m).getTime(), k = y + '-' + m;
        if(due >= f.getTime() && due <= eod && !x.depDone[k]){
          const ovK = intOvAt(x, new Date(due)), amtK = ovK !== null ? ovK : amt;   // 8316: قيمة يدوية للشهر ده
          acc.amount = cgInt((Number(acc.amount) || 0) + amtK);
          if(!Array.isArray(acc.chg)) acc.chg = [];
          acc.chg.push({id: 'pd:' + x.id + ':' + k, t: due, delta: amtK, dep: true});
          x.depDone[k] = {a: amtK, t: due, to: acc.id}; ch = true;
        }
        m++; if(m > 11){ m = 0; y++; }
      }
    });
  }catch(e){ console.error('penDepositSync', e); }
  return ch;
}
function cmPayHint(){
  const h = document.getElementById('cmPayAccHint'), sel = document.getElementById('cmPayAcc'); if(!h || !sel) return;
  { const pg = document.getElementById('cmPenGen'); if(pg && !_cmPenGenTouched && !_cmEditId) pg.checked = !sel.value; }   // اختيار حساب بنكي جديد بيشيل علامة التحويل للدخل العام تلقائيًا (تقدر ترجّعها)
  const pen = _cmSub === 'pension', has = !!sel.value;
  h.style.display = pen ? '' : 'none';
  let back = '';   // معاينة: الشهور اللي استحقت من أول موعد وهتتضاف لرصيد الحساب أول ما تحفظ
  if(pen && has){
    const old = _cmEditId ? capList().find(function(z){ return z.id === _cmEditId; }) : null;
    if(!(old && old.payAcc)){
      const amt = cgInt(Number((document.getElementById('cmAmt') || {}).value) || 0), list = penBackList(inputValueToDate((document.getElementById('cmDate') || {}).value, Date.now()));
      if(list.length && amt > 0) back = '✅ هيتضاف لرصيد الحساب أول ما تحفظ: ' + toArabicDigits(list.length) + (list.length === 1 ? ' شهر' : ' شهور') + ' = ' + fmt(list.length * amt) + ' (' + (list.length === 1 ? MONTHS[list[0].m] : 'من ' + MONTHS[list[0].m] + ' لحد ' + MONTHS[list[list.length - 1].m]) + ')، وبعدها كل شهر في يوم الاستحقاق.' + (list.length > 12 ? ' ⚠️ ده عدد كبير، هسألك قبل الحفظ.' : '') + ' ';
    }
  }
  h.textContent = !pen ? '' : (has ? back + 'المعاش بيتضاف لرصيد الحساب الأساسي ده كل شهر في يوم الاستحقاق، وبيظهر جوه بطاقة البنك مع الشهادات والحسابات الفرعية. وتحويله للدخل العام بيتحدد من العلامة اللي تحت.' : (sel.options.length > 1 ? 'من غير حساب: المعاش بيتحول للدخل العام زي ما كان.' : 'اعمل حساب بنكي الأول من «البنوك» علشان تقدر تحط المعاش في رصيده.'));
}
;['cmAmt', 'cmDate'].forEach(function(id){ const e = document.getElementById(id); if(e){ e.addEventListener('input', function(){ try{ cmPayHint(); }catch(_){} }); e.addEventListener('change', function(){ try{ cmPayHint(); }catch(_){} }); } });
function cmPayAccFill(val){
  const sel = document.getElementById('cmPayAcc'); if(!sel) return;
  const accs = capRaw().filter(function(z){ return z && z.isAcc && capCatOf(z) === 'money'; });
  sel.innerHTML = '';
  const o0 = document.createElement('option'); o0.value = ''; o0.textContent = accs.length ? 'بدون حساب (المعاش يتحول للدخل العام)' : 'مفيش حسابات بنكية لسه'; sel.appendChild(o0);
  accs.forEach(function(a){ const o = document.createElement('option'); o.value = a.id; o.textContent = '🏦 ' + (a.bank ? a.bank + ' — الحساب الأساسي «' + (a.accName || a.name) + '»' : a.name) + ' — ' + fmt(a.amount); sel.appendChild(o); });
  sel.value = (val === undefined) ? (accs.length ? accs[0].id : '') : (val || '');
  if(sel.value !== (val === undefined ? (accs.length ? accs[0].id : '') : (val || ''))) sel.value = '';
  cmPayHint();
}
function cmPayUI(c){
  const pen = c === 'pension', g = document.getElementById('cmGrpWrap'), p = document.getElementById('cmPayAccWrap');
  if(g) g.style.display = pen ? 'none' : ''; if(p) p.style.display = pen ? '' : 'none'; { const pg = document.getElementById('cmPenGenRow'); if(pg) pg.style.display = pen ? '' : 'none'; }
  if(pen && !_cmEditId) cmPayAccFill(); else cmPayHint();
}
function cmSubUI(c){
  _cmSub = c;
  document.getElementById('cmForm').style.display = _cmFormOpen ? '' : 'none';
  document.getElementById('cmSubCash').classList.toggle('active', _cmFormOpen && c === 'cash');
  document.getElementById('cmSubBank').classList.toggle('active', _cmFormOpen && c === 'bank');
  document.getElementById('cmSubPen').classList.toggle('active', _cmFormOpen && c === 'pension');
  document.getElementById('cmAmtLbl').textContent = c === 'pension' ? 'المبلغ الشهري' : 'المبلغ';
  document.getElementById('cmNameLbl').textContent = c === 'bank' ? 'اسم البنك / الحساب' : (c === 'pension' ? 'اسم المعاش' : 'الاسم');
  document.getElementById('cmBankFields').style.display = c === 'bank' ? 'block' : 'none';
  { const nw = document.getElementById('cmNextOvWrap'); if(nw) nw.style.display = (c === 'bank' || c === 'pension') ? '' : 'none'; }
  document.getElementById('cmDateLbl').textContent = c === 'bank' ? '📅 تاريخ بداية الوديعة (منه بيتحدد يوم الفائدة)' : (c === 'pension' ? '📅 تاريخ الاستحقاق (أول موعد، وبيتكرر في نفس اليوم كل شهر)' : '📅 التاريخ');
  cmPayUI(c);
  document.getElementById('cmName').placeholder = c === 'bank' ? 'مثال: البنك الأهلي' : (c === 'pension' ? 'مثال: معاش التأمينات' : 'مثال: كاش بالبيت');
}
function setCmSub(c){
  if(_cmFormOpen && _cmSub === c){ _cmFormOpen = false; cmReset(); }
  else { _cmFormOpen = true; _cmFilter = c; }
  cmSubUI(c); renderCapMoney();
  if(_cmFormOpen) setTimeout(()=>{ const f = document.getElementById('cmForm'); if(f) f.scrollIntoView({behavior:'auto', block:'nearest'}); }, 60);
}
function setCmFilter(f){ _cmFilter = (f === _cmFilter) ? null : f; renderCapMoney(); }
function cmReset(){
  _cmEditId = null;
  document.getElementById('cmName').value = ''; document.getElementById('cmAmt').value = '';
  document.getElementById('cmRate').value = ''; document.getElementById('cmRem').value = ''; { const nv = document.getElementById('cmNextOv'); if(nv) nv.value = ''; } _cmRemTouched = false; cmCalcInt(); { const io = document.getElementById('cmIntOut'); if(io) io.checked = true; } { const zc = document.getElementById('cmZk'); if(zc) zc.checked = true; }
  { const pg = document.getElementById('cmPenGen'); if(pg) pg.checked = true; _cmPenGenTouched = false; }
  document.getElementById('cmDate').value = mvInputDate();
  document.getElementById('cmSaveBtn').textContent = '＋ إضافة';
  fillGrpSel('cmGrp', 'money', '');
  try{ cmPayAccFill(); }catch(e){}
}
// ===== بطاقات الأموال 3D: نقدي / بنوك وشهادات / معاش =====
function mcCell(grid, cls, lb, big, sm){
  const c = document.createElement('div'); c.className = 'mc-c ' + cls;
  const l = document.createElement('small'); l.textContent = lb; c.appendChild(l);
  const b = document.createElement('b'); b.textContent = big; c.appendChild(b);
  if(sm){ const e = document.createElement('em'); e.textContent = sm; c.appendChild(e); }
  grid.appendChild(c); return c;
}
function mcPill(d, cls, txt){ const p = document.createElement('div'); p.className = 'mc-pill ' + cls; p.textContent = txt; d.appendChild(p); return p; }
function cmEditItem(x){
  x = mvRealOf(x);
  if(x.isAcc || x.isSub){ openCapAcc(x); return; }
  if(x.isCert){ openCapCert(x); return; }
  _cmEditId = x.id; _cmFormOpen = true; cmSubUI(capSubOf(x));
  document.getElementById('cmRate').value = x.rate || ''; _cmRemTouched = (x.monthlyInt !== undefined && x.monthlyInt !== null && x.monthlyInt !== ''); document.getElementById('cmRem').value = _cmRemTouched ? x.monthlyInt : '';
  document.getElementById('cmName').value = x.name; document.getElementById('cmAmt').value = x.amount; cmCalcInt(); { const io = document.getElementById('cmIntOut'); if(io) io.checked = x.intKeep !== true; } { const zc = document.getElementById('cmZk'); if(zc) zc.checked = x.noZk !== true; }
  document.getElementById('cmDate').value = dateToInputValue(x.date || Date.now());
  fillGrpSel('cmGrp', 'money', x.grp || '');
  try{ ovFormFill('cmNextOv', x); }catch(e){}
  if(capSubOf(x) === 'pension'){ cmPayAccFill(x.payAcc || ''); const pg = document.getElementById('cmPenGen'); if(pg){ const n0 = new Date(); const f0 = penFutureFrom(); pg.checked = penGenAt(x, f0, new Date(f0).getFullYear(), new Date(f0).getMonth()); _cmPenGenTouched = true; } }
  document.getElementById('cmSaveBtn').textContent = '💾 حفظ التعديل';
  document.getElementById('cmName').scrollIntoView({block:'center'});
}

// ===== نشاط الحساب: سجل التعديلات + تجميع الإيداع والصرف والتحويل والفوايد =====
var AA_FIELDS = [['name', 'الاسم'], ['accName', 'اسم الحساب'], ['bank', 'البنك'], ['accType', 'النوع'], ['rate', 'نسبة الفايدة'], ['amount', 'الرصيد'], ['payFreq', 'صرف الفايدة'], ['intKeep', 'وجهة الفايدة'], ['date', 'تاريخ الفتح'], ['noZk', 'الزكاة']];
function aaNorm(k, v){ if(k === 'intKeep' || k === 'noZk') return v === true ? '1' : '0'; if(k === 'date') return v ? dateToInputValue(v) : ''; return v === undefined || v === null ? '' : String(v); }
function aaFmtVal(k, v){
  if(k === 'rate') return toArabicDigits(Number(v) || 0) + '٪';
  if(k === 'amount') return fmt(Number(v) || 0);
  if(k === 'accType') return v === 'current' ? 'جاري' : 'توفير';
  if(k === 'payFreq') return v === 'annual' ? 'سنوي' : (v === 'quarter' || v === 'quarterly' ? 'كل ٣ شهور' : 'شهري');
  if(k === 'intKeep') return v === true ? 'تتضاف لرصيد الحساب' : 'تروح للدخل العام';
  if(k === 'noZk') return v === true ? 'خارج حساب الزكاة' : 'داخل حساب الزكاة';
  if(k === 'date') return v ? formatDate(v) : '—';
  return v === undefined || v === null || v === '' ? '—' : String(v);
}
function aaLogEdit(id, before, modes){
  const x = capList().find(function(z){ return z && z.id === id; }); if(!x || (capSubOf(x) !== 'bank' && capSubOf(x) !== 'pension')) return;
  const ch = [];
  AA_FIELDS.forEach(function(f){ const k = f[0]; if(k === 'amount' && !(modes && modes.amt)) return; if(aaNorm(k, before[k]) !== aaNorm(k, x[k])) ch.push({k: k, a: before[k] === undefined ? null : before[k], b: x[k] === undefined ? null : x[k]}); });
  if(!ch.length) return;
  const mm = {past: 'بأثر رجعي', cur: 'من الشهر الحالي والقادمة', only: 'الشهر الحالي فقط', next: 'من الشهور القادمة'}, m = [];
  if(modes){ if(modes.rate && ch.some(function(c){ return c.k === 'rate'; })) m.push('النسبة: ' + (mm[modes.rate] || '')); if(modes.amt && ch.some(function(c){ return c.k === 'amount'; })) m.push('الرصيد: ' + (mm[modes.amt] || '')); if(modes.keep && ch.some(function(c){ return c.k === 'intKeep'; })) m.push('الفايدة: ' + (mm[modes.keep] || '')); }
  const raw = capRaw().find(function(z){ return z && z.id === id; }) || x;
  if(!Array.isArray(raw.act)) raw.act = [];
  raw.act.push({t: Date.now(), c: ch, m: m.join(' · ')});
  if(raw.act.length > 200) raw.act = raw.act.slice(-200);
}
function aaOpening(x){
  const snaps = (Array.isArray(x.rv) ? x.rv : []).filter(function(v){ return v && v.p === 1 && v.it; });
  const base = snaps.length ? snaps[0].it : x, sum = (Array.isArray(base.chg) ? base.chg : []).reduce(function(a, c){ return a + (Number(c && c.delta) || 0); }, 0);
  return cgInt((Number(base.amount) || 0) - sum);
}
function aaEvents(x){
  const ev = [], T12 = function(d){ return new Date(String(d) + 'T12:00:00').getTime() || 0; };
  (data.moneyDeposits || []).forEach(function(r){ if(r && r.to === x.id) ev.push({k: 'dep', t: T12(r.date), ts: r.ts || 0, amt: Number(r.amount) || 0, title: 'إيداع', note: r.note || '', ref: {type: 'dep', id: r.id}}); });
  (data.moneyOut || []).forEach(function(r){ if(r && r.itemId === x.id && r.kind === 'bank'){ let lb = ''; try{ lb = cmoDestLbl(r); }catch(e){} ev.push({k: 'out', t: T12(r.date), ts: r.ts || 0, amt: -(Number(r.amount) || 0), title: 'صرف', note: (lb ? lb : '') + (r.note ? ' · ' + r.note : ''), ref: {type: 'out', id: r.id}}); } });
  (data.moneyXfer || []).forEach(function(r){
    if(!r) return;
    if(r.from === x.id) ev.push({k: 'xout', t: T12(r.date), ts: r.ts || 0, amt: -(Number(r.amount) || 0), title: 'تحويل إلى «' + (r.tn || '') + '»', note: r.note || '', ref: {type: 'xf', id: r.id}});
    if(r.to === x.id) ev.push({k: 'xin', t: T12(r.date), ts: r.ts || 0, amt: Number(r.amount) || 0, title: 'تحويل من «' + (r.fn || '') + '»', note: r.note || '', ref: {type: 'xf', id: r.id}});
  });
  (Array.isArray(x.chg) ? x.chg : []).forEach(function(c){
    if(!c || c.dep !== true || typeof c.id !== 'string') return;
    if(c.id.indexOf('cd:') === 0) ev.push({k: 'int', t: Number(c.t) || 0, ts: 0, amt: Number(c.delta) || 0, title: 'فايدة اتضافت للرصيد', note: '', ref: {type: 'int', id: c.id}});
    else if(c.id.indexOf('pd:') === 0) ev.push({k: 'int', t: Number(c.t) || 0, ts: 0, amt: Number(c.delta) || 0, title: 'معاش اتضاف للرصيد', note: '', ref: {type: 'pd', id: c.id}});
  });
  try{ const all = capRaw(); all.forEach(function(sx){ if(!sx || !sx.intDepDone || typeof sx.intDepDone !== 'object') return; const hk = Object.keys(sx.intDepDone).filter(function(k){ const r = sx.intDepDone[k]; return r && r.hold; }); if(!hk.length) return; const tg = certDepTarget(sx, all); if(!tg || tg.id !== x.id) return; hk.forEach(function(k){ const r = sx.intDepDone[k]; let a = 0; try{ a = cgInt(bankMonthlyAt(sx, new Date(r.t))); }catch(e){} ev.push({k: 'hold', t: Number(r.t) || 0, ts: 0, amt: null, title: 'فايدة ملغاة — لسه منزلتش', note: a > 0 ? 'قيمتها ' + fmt(a) + ' · مش محسوبة في الإجمالي' : 'مش محسوبة في الإجمالي', ref: {type: 'hold', id: sx.id + '|' + k}}); }); }); }catch(e){}
  (Array.isArray(x.act) ? x.act : []).forEach(function(a){ ev.push({k: 'edit', t: Number(a.t) || 0, ts: Number(a.t) || 0, amt: null, title: 'تعديل', note: a.m || '', lines: a.c || []}); });
  const op = aaOpening(x); ev.push({k: 'open', t: Number(x.date) || 0, ts: -1, amt: op > 0 ? op : null, title: x.isSub ? 'فتح الحساب الفرعي' : 'فتح الحساب', note: ''});
  const dayOf = function(t){ const d = new Date(t); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); };
  ev.sort(function(a, b){ return (dayOf(b.t) - dayOf(a.t)) || ((b.ts || b.t) - (a.ts || a.t)); });
  return ev;
}
var _aaState = {id: null, f: 'all'};
function aaEl(tag, cls, txt){ const e = document.createElement(tag); if(cls) e.className = cls; if(txt !== undefined) e.textContent = txt; return e; }
function openAcctAct(id){
  const x = capRaw().find(function(z){ return z && z.id === id; }); if(!x) return;
  _aaState = {id: id, f: 'all'}; aaRender();
  document.getElementById('aaOverlay').classList.add('open');
  try{ document.querySelector('#aaOverlay .modal-box').scrollTop = 0; }catch(e){}
}
function closeAcctAct(){ document.getElementById('aaOverlay').classList.remove('open'); }
function aaRender(){
  const x = capRaw().find(function(z){ return z && z.id === _aaState.id; }); if(!x) return;
  const ev = aaEvents(x), grp = {all: ev.length, dep: 0, out: 0, xf: 0, int: 0, edit: 0};
  let tdep = 0, tout = 0, txf = 0;
  ev.forEach(function(e){
    if(e.k === 'dep'){ grp.dep++; tdep += e.amt; } else if(e.k === 'int'){ grp.int++; tdep += e.amt; } else if(e.k === 'out'){ grp.out++; tout += -e.amt; }
    else if(e.k === 'xin' || e.k === 'xout'){ grp.xf++; txf += e.amt; } else if(e.k === 'edit') grp.edit++;
  });
  document.getElementById('aaTitle').textContent = '📒 نشاط الحساب';
  const hero = document.getElementById('aaHero'); hero.innerHTML = '';
  hero.appendChild(aaEl('small', '', 'الرصيد الحالي')); hero.appendChild(aaEl('span', 'ys-big', fmt(Number(x.amount) || 0))); hero.appendChild(aaEl('div', 'aa-nm', (x.isSub ? '🗂 ' : '🏦 ') + (x.accName || x.name)));
  const st = aaEl('div', 'ys-stats');
  [[fmt(cgInt(tdep)), 'إجمالي الإيداع'], [fmt(cgInt(tout)), 'إجمالي الصرف'], [(txf > 0 ? '+' : '') + fmt(cgInt(txf)), 'صافي التحويلات']].forEach(function(a){ const d = aaEl('div'); d.appendChild(aaEl('b', '', a[0])); d.appendChild(aaEl('span', '', a[1])); st.appendChild(d); });
  hero.appendChild(st);
  const chips = document.getElementById('aaChips'); chips.innerHTML = '';
  [['all', 'الكل'], ['dep', '⬇️ إيداع'], ['out', '⬆️ صرف'], ['xf', '🔁 تحويل'], ['int', '🏦 فوايد'], ['edit', '✏️ تعديلات']].forEach(function(c){
    const b = aaEl('button', 'aa-chip' + (_aaState.f === c[0] ? ' on' : ''), c[1]); b.type = 'button'; b.appendChild(aaEl('small', '', toArabicDigits(grp[c[0]])));
    b.onclick = function(){ _aaState.f = c[0]; aaRender(); }; chips.appendChild(b);
  });
  const list = document.getElementById('aaList'); list.innerHTML = '';
  const ok = function(e){ const f = _aaState.f; return f === 'all' || (f === 'xf' ? (e.k === 'xin' || e.k === 'xout') : (e.k === f || (f === 'int' && e.k === 'hold'))); };
  const rows = ev.filter(ok); if(!rows.length){ list.appendChild(aaEl('div', 'aa-empty', 'مفيش حركات هنا لسه')); return; }
  const ICON = {dep: '⬇️', out: '⬆️', xin: '📥', xout: '📤', int: '🏦', hold: '⏳', edit: '✏️', open: '🌱'};
  let cur = '';
  rows.forEach(function(e){
    const d = new Date(e.t), mk = d.getFullYear() + '-' + d.getMonth();
    if(mk !== cur){ cur = mk; const h = aaEl('div', 'aa-mh'); h.appendChild(aaEl('span', '', MONTHS[d.getMonth()] + ' ' + toArabicDigits(d.getFullYear()))); list.appendChild(h); }
    const r = aaEl('div', 'aa-r aa-' + e.k), ic = aaEl('div', 'aa-ic', ICON[e.k] || '•'), tx = aaEl('div', 'aa-tx');
    tx.appendChild(aaEl('b', '', e.title));
    const when = e.t ? d.toLocaleDateString(dateLocale(), {weekday: 'long', day: 'numeric', month: 'long'}) + (' · 🕒 ' + clkFmt(e.t)) : '';
    tx.appendChild(aaEl('em', '', when + (e.note && e.k !== 'edit' ? ' · ' + e.note : '')));
    if(e.k === 'edit'){
      if(e.note) tx.appendChild(aaEl('em', '', '🕒 ' + e.note));
      (e.lines || []).forEach(function(c){ const f = AA_FIELDS.filter(function(z){ return z[0] === c.k; })[0], ln = aaEl('div', 'aa-ln'); ln.appendChild(aaEl('i', '', (f ? f[1] : c.k) + ': ')); ln.appendChild(document.createTextNode(aaFmtVal(c.k, c.a) + ' ← ' + aaFmtVal(c.k, c.b))); tx.appendChild(ln); });
    }
    r.appendChild(ic); r.appendChild(tx);
    if(e.amt !== null && e.amt !== undefined) r.appendChild(aaEl('div', 'aa-am ' + (e.amt >= 0 ? 'pos' : 'neg'), (e.amt >= 0 ? '+' : '−') + fmt(Math.abs(e.amt))));
    if(e.ref){   // 8311: مسح / تعديل أي حركة من نشاط الحساب والحساب يرجع لأصله
      const bx = aaEl('div', 'aa-acts'); bx.style.cssText = 'display:flex; flex-direction:column; gap:6px; flex:none;';
      const mk = function(ic, lb, fn){ const b = aaEl('button', 'aa-act', ic); b.type = 'button'; b.setAttribute('aria-label', lb); b.style.cssText = 'width:36px; height:36px; border:0; border-radius:12px; font-size:16px; cursor:pointer; background:rgba(120,130,150,.16);'; b.onclick = function(ev2){ ev2.stopPropagation(); fn(); }; bx.appendChild(b); };
      if(e.ref.type === 'hold'){ mk('↩️', 'نزّلها تاني', function(){ aaHoldRedrop(e.ref.id); }); mk('🗑', 'مسح نهائي', function(){ aaHoldForget(e.ref.id); }); }
      else { if(e.ref.type !== 'out' && e.ref.type !== 'pd') mk('✏️', 'تعديل', function(){ aaEditOpen(x.id, e); }); mk('🗑', 'مسح', function(){ aaDelAsk(x.id, e); }); }
      r.appendChild(bx);
    }
    list.appendChild(r);
  });
}
// ===== 8311: مسح / تعديل إيداع أو تحويل أو فايدة اتضافت من «نشاط الحساب» — الحساب بيرجع لأصله ومفيش حاجة بتتكرر =====
function aaAfterChange(){
  try{ autoIncSync(); }catch(e){}
  try{ save(); }catch(e){}
  try{ renderCapMoney(); }catch(e){} try{ renderCap(); }catch(e){} try{ renderZakat(); }catch(e){}
  try{ if(typeof renderMonths === 'function' && currentYear && data[currentYear]) renderMonths(); }catch(e){}
  try{ aaRender(); }catch(e){}
}
function aaChgOf(acc, id){ return (Array.isArray(acc.chg) ? acc.chg : []).find(function(c){ return c && c.id === id; }); }
function aaIntParse(chgId){ const p = String(chgId).split(':'); return {src: p[1], k: p.slice(2).join(':')}; }
function aaIntDel(accId, chgId, mode){
  if(capIsPast()){ showToast('سنة ' + toArabicDigits(currentYear) + ' للرجوع فقط 🔒', false); return false; }
  const list = capRaw(), acc = list.find(function(z){ return z && z.id === accId; }); if(!acc) return false;
  const c = aaChgOf(acc, chgId); if(!c){ showToast('الحركة دي مش موجودة', false); return false; }
  const a = Number(c.delta) || 0;
  if((Number(acc.amount) || 0) + 0.001 < a){ showToast('رصيد الحساب أقل من الفايدة دي — اتصرف منه بعد كده، فمينفعش تتلغي', false); return false; }
  const q = aaIntParse(chgId), src = list.find(function(z){ return z && z.id === q.src; });
  acc.amount = cgInt((Number(acc.amount) || 0) - a);
  acc.chg = acc.chg.filter(function(z){ return z !== c; });
  if(chgId.indexOf('pd:') === 0){
    if(src){ if(!src.depDone || typeof src.depDone !== 'object') src.depDone = {}; src.depDone[q.k] = {a: 0, t: c.t, to: acc.id, skip: 1}; }
  } else if(src){
    if(!src.intDepDone || typeof src.intDepDone !== 'object') src.intDepDone = {};
    let sp = a; { const r0 = q.k === 'init' ? Object.keys(src.intDepDone).map(function(kk){ return src.intDepDone[kk]; }).find(function(r){ return r && r.init && Number(r.a) > 0 && r.to === acc.id; }) : src.intDepDone[q.k]; if(r0 && Number(r0.sp) > 0) sp = Number(r0.sp); }   // المبلغ اللي اتحسب فعلًا في «المتضاف» (قبل أي تعديل يدوي)
    src.intSpent = Math.max(0, cgInt((Number(src.intSpent) || 0) - sp));
    if(q.k === 'init'){ Object.keys(src.intDepDone).forEach(function(kk){ const r = src.intDepDone[kk]; if(r && r.init && Number(r.a) > 0 && r.to === acc.id){ r.a = 0; delete r.to; } }); }
    else if(mode === 'hold') src.intDepDone[q.k] = {a: 0, t: c.t, hold: 1};   // «إلغاء العملية»: الفايدة لسه منزلتش (بتفضل متجمّعة وتقدر تنزّلها تاني من النشاط)
    else src.intDepDone[q.k] = {a: 0, t: c.t, init: 1};   // «مسح الفايدة»: ما بتتضافش تاني ولا بتتحسب في الفوايد المتجمّعة
  }
  return true;
}
function aaIntEdit(accId, chgId, na){
  if(capIsPast()){ showToast('سنة ' + toArabicDigits(currentYear) + ' للرجوع فقط 🔒', false); return false; }
  const list = capRaw(), acc = list.find(function(z){ return z && z.id === accId; }); if(!acc) return false;
  const c = aaChgOf(acc, chgId); if(!c) return false;
  const old = Number(c.delta) || 0, diff = cgInt(na - old);
  if((Number(acc.amount) || 0) + diff < -0.001){ showToast('رصيد الحساب مش كفاية للتعديل ده', false); return false; }
  const q = aaIntParse(chgId), src = list.find(function(z){ return z && z.id === q.src; });
  acc.amount = cgInt((Number(acc.amount) || 0) + diff); c.delta = na;
  if(src){
    const dn = src.intDepDone;   // «المتضاف» (intSpent) بيفضل زي ما هو عشان الفرق ما يبانش كفوايد متجمّعة وهمية
    if(dn && typeof dn === 'object'){ if(q.k === 'init'){ Object.keys(dn).forEach(function(kk){ const r = dn[kk]; if(r && r.init && Number(r.a) > 0 && r.to === acc.id){ r.sp = r.sp || r.a; r.a = na; } }); } else if(dn[q.k]){ dn[q.k].sp = dn[q.k].sp || dn[q.k].a; dn[q.k].a = na; dn[q.k].man = 1; } }
  }
  return true;
}
function aaChoose(title, msg, opts){
  let ov = document.getElementById('aaChooseOv');
  if(!ov){ ov = document.createElement('div'); ov.id = 'aaChooseOv'; ov.className = 'modal-overlay'; ov.style.zIndex = '99999'; document.body.appendChild(ov); }
  ov.innerHTML = '';
  const box = aaEl('div', 'modal-box'); box.style.cssText = 'padding:18px; max-width:420px;';
  box.appendChild(aaEl('h3', '', title)); const m = aaEl('div', '', msg); m.style.cssText = 'margin:8px 0 14px; line-height:1.8; font-weight:700;'; box.appendChild(m);
  opts.forEach(function(o){
    const b = aaEl('button', '', o.label); b.type = 'button';
    b.style.cssText = 'display:block; width:100%; margin:0 0 10px; padding:13px; border:0; border-radius:14px; font:inherit; font-weight:900; cursor:pointer; text-align:center; line-height:1.5; background:' + (o.bg || 'rgba(120,130,150,.2)') + '; color:' + (o.fg || 'inherit') + ';';
    if(o.sub){ const sm = aaEl('small', '', o.sub); sm.style.cssText = 'display:block; font-weight:700; opacity:.85;'; b.appendChild(sm); }
    b.onclick = function(){ ov.classList.remove('open'); if(o.fn) o.fn(); };
    box.appendChild(b);
  });
  ov.appendChild(box); ov.classList.add('open');
}
function aaHoldParse(id){ const p = String(id).split('|'); return {src: p[0], k: p.slice(1).join('|')}; }
function aaHoldRedrop(id){   // نزّل الفايدة الملغاة تاني: بتتحسب وتتضاف على موعدها (لو حل)
  if(capIsPast()){ showToast('سنة ' + toArabicDigits(currentYear) + ' للرجوع فقط 🔒', false); return; }
  const q = aaHoldParse(id), src = capRaw().find(function(z){ return z && z.id === q.src; });
  if(!src || !src.intDepDone || !src.intDepDone[q.k]) return;
  delete src.intDepDone[q.k]; aaAfterChange(); showToast('الفايدة نزلت في الحساب تاني ✅', true);
}
function aaHoldForget(id){   // مسح نهائي للفايدة الملغاة
  const q = aaHoldParse(id), src = capRaw().find(function(z){ return z && z.id === q.src; });
  if(!src || !src.intDepDone || !src.intDepDone[q.k]) return;
  openConfirm('مسح الفايدة نهائيًا', 'الفايدة دي هتتشال من الفوايد المتجمّعة وما بتنزلش تاني.', function(){ src.intDepDone[q.k] = {a: 0, t: src.intDepDone[q.k].t, init: 1}; aaAfterChange(); showToast('اتمسحت الفايدة ✅', true); });
}
function aaDelAsk(accId, e){
  const ref = e.ref, am = fmt(Math.abs(e.amt));
  const done = function(ok){ if(ok) aaAfterChange(); else try{ aaRender(); }catch(e2){} };
  if(ref.type === 'dep'){
    aaChoose('🗑 مسح الإيداع (' + am + ')', 'تحب تعمل إيه؟', [
      {label: '↩️ إلغاء العملية', sub: 'المبلغ يتشال من الحساب والحساب يرجع زي ما كان', bg: '#e8596c', fg: '#fff', fn: function(){ const n0 = (data.moneyDeposits || []).length; depDel(ref.id); done((data.moneyDeposits || []).length < n0); }},
      {label: '🧹 مسح من السجل فقط', sub: 'الإيداع يفضل في الرصيد زي ما هو', fn: function(){ const i = (data.moneyDeposits || []).findIndex(function(r){ return r.id === ref.id; }); if(i >= 0){ data.moneyDeposits.splice(i, 1); done(true); showToast('اتمسح من السجل والرصيد زي ما هو ✅', true); } }},
      {label: 'إلغاء'}]);
  } else if(ref.type === 'xf'){
    aaChoose('🗑 مسح التحويل (' + am + ')', 'تحب تعمل إيه؟', [
      {label: '↩️ إلغاء العملية', sub: 'المبلغ يرجع لمكانه الأصلي في الحسابين', bg: '#e8596c', fg: '#fff', fn: function(){ const n0 = (data.moneyXfer || []).length; xfDel(ref.id); done((data.moneyXfer || []).length < n0); }},
      {label: '🧹 مسح من السجل فقط', sub: 'التحويل يفضل زي ما هو والأرصدة ما تتغيّرش', fn: function(){ const i = (data.moneyXfer || []).findIndex(function(r){ return r.id === ref.id; }); if(i >= 0){ data.moneyXfer.splice(i, 1); done(true); showToast('اتمسح من السجل والأرصدة زي ما هي ✅', true); } }},
      {label: 'إلغاء'}]);
  } else if(ref.type === 'out'){
    openConfirm('مسح الصرف', 'هتتلغي الصرف (' + am + ') والمبلغ يرجع للحساب.', function(){ const n0 = (data.moneyOut || []).length; cmOutDel(ref.id); done((data.moneyOut || []).length < n0); });
  } else if(ref.type === 'int' && aaIntParse(ref.id).k !== 'init'){
    aaChoose('🗑 مسح فايدة (' + am + ')', 'تحب تعمل إيه؟', [
      {label: '↩️ إلغاء العملية', sub: 'الفايدة تتشال من الحساب ومن الإجمالي وتبقى «لسه منزلتش» — تقدر تنزّلها تاني من النشاط (↩️)', bg: '#e8596c', fg: '#fff', fn: function(){ const ok = aaIntDel(accId, ref.id, 'hold'); if(ok) showToast('اتلغت العملية — الفايدة لسه منزلتش ✅', true); done(ok); }},
      {label: '🧹 مسح الفايدة فقط', sub: 'الفايدة تتشال من الحساب وما بتتحسبش في أي مكان (الشهور الجاية بتنزل عادي)', fn: function(){ const ok = aaIntDel(accId, ref.id, 'skip'); if(ok) showToast('اتمسحت الفايدة ✅', true); done(ok); }},
      {label: 'إلغاء'}]);
  } else {
    openConfirm('مسح الحركة', 'هتتشال الحركة (' + am + ') من رصيد الحساب وتتلغي من السجل.', function(){ const ok = aaIntDel(accId, ref.id, 'skip'); if(ok) showToast('اتلغت الحركة ورجع الرصيد ✅', true); done(ok); });
  }
}
function aaEditOpen(accId, e){
  const ref = e.ref; let amt = Math.abs(e.amt), date = '', note = '';
  if(ref.type === 'dep'){ const r = (data.moneyDeposits || []).find(function(z){ return z.id === ref.id; }); if(!r) return; date = r.date; note = r.note || ''; }
  else if(ref.type === 'xf'){ const r = (data.moneyXfer || []).find(function(z){ return z.id === ref.id; }); if(!r) return; amt = Number(r.amount) || 0; date = r.date; note = r.note || ''; }
  let ov = document.getElementById('aaEditOv');
  if(!ov){ ov = document.createElement('div'); ov.id = 'aaEditOv'; ov.className = 'modal-overlay'; ov.style.zIndex = '99999'; document.body.appendChild(ov); }
  ov.innerHTML = '';
  const box = aaEl('div', 'modal-box'); box.style.cssText = 'padding:18px; max-width:420px;';
  const mkIn = function(lbl, type, val, id){ const w = aaEl('label'); w.style.cssText = 'display:block; margin:10px 0; font-weight:800;'; w.appendChild(aaEl('span', '', lbl)); const i = document.createElement('input'); i.type = type; i.id = id; i.value = val; i.style.cssText = 'display:block; width:100%; box-sizing:border-box; margin-top:6px; padding:12px; border-radius:14px; border:1px solid var(--border); background:var(--card); color:inherit; font:inherit;'; if(type === 'number'){ i.inputMode = 'decimal'; i.min = '0'; } w.appendChild(i); box.appendChild(w); return i; };
  const ttl = ref.type === 'dep' ? 'تعديل الإيداع' : (ref.type === 'xf' ? 'تعديل التحويل' : 'تعديل الفايدة');
  box.appendChild(aaEl('h3', '', '✏️ ' + ttl));
  mkIn('المبلغ', 'number', String(amt), 'aaEdAmt');
  if(ref.type !== 'int'){ mkIn('التاريخ', 'date', date, 'aaEdDate'); mkIn('ملاحظة', 'text', note, 'aaEdNote'); }
  const row = aaEl('div'); row.style.cssText = 'display:flex; gap:10px; margin-top:14px;';
  const sv = aaEl('button', '', 'حفظ'), cn = aaEl('button', '', 'إلغاء');
  [sv, cn].forEach(function(b){ b.type = 'button'; b.style.cssText = 'flex:1; padding:13px; border:0; border-radius:14px; font:inherit; font-weight:900; cursor:pointer;'; });
  sv.style.background = '#1ea672'; sv.style.color = '#fff'; cn.style.background = 'rgba(120,130,150,.2)'; cn.style.color = 'inherit';
  cn.onclick = function(){ ov.classList.remove('open'); };
  sv.onclick = function(){
    const na = cgInt(Number(document.getElementById('aaEdAmt').value) || 0);
    if(!(na > 0)){ showToast('اكتب مبلغ صحيح', false); return; }
    let ok = false;
    if(ref.type === 'int') ok = aaIntEdit(accId, ref.id, na);
    else {
      const nd = document.getElementById('aaEdDate').value || date, nn = document.getElementById('aaEdNote').value.trim();
      if(nd > dateToInputValue(Date.now())){ showToast('التاريخ مينفعش يكون في المستقبل', false); return; }
      ok = ref.type === 'dep' ? aaDepEdit(ref.id, na, nd, nn) : aaXfEdit(ref.id, na, nd, nn);
    }
    if(ok){ ov.classList.remove('open'); aaAfterChange(); showToast('اتعدّل ✅ والرصيد اتظبط', true); }
  };
  row.appendChild(sv); row.appendChild(cn); box.appendChild(row); ov.appendChild(box); ov.classList.add('open');
}
function aaDepEdit(id, na, nd, nn){
  if(capIsPast()){ showToast('سنة ' + toArabicDigits(currentYear) + ' للرجوع فقط 🔒', false); return false; }
  const r = (data.moneyDeposits || []).find(function(z){ return z.id === id; }); if(!r) return false;
  const x = capRaw().find(function(z){ return z && z.id === r.to; });
  const diff = na - (Number(r.amount) || 0), t = new Date(nd + 'T12:00:00').getTime();
  if(x){
    if((Number(x.amount) || 0) + diff < -0.001){ showToast('رصيد «' + x.name + '» مش كفاية للتعديل ده — اتصرف منه بعد الإيداع', false); return false; }
    x.amount = cgInt((Number(x.amount) || 0) + diff);
    const c = aaChgOf(x, id + 'd'); if(c){ c.delta = na; c.t = t; }
  }
  r.amount = na; r.date = nd; r.note = nn; r.ts = r.ts || Date.now(); r.edAt = Date.now();
  return true;
}
function aaXfEdit(id, na, nd, nn){
  if(capIsPast()){ showToast('سنة ' + toArabicDigits(currentYear) + ' للرجوع فقط 🔒', false); return false; }
  const r = (data.moneyXfer || []).find(function(z){ return z.id === id; }); if(!r) return false;
  const list = capRaw(), a = list.find(function(z){ return z && z.id === r.from; }), b = list.find(function(z){ return z && z.id === r.to; });
  const diff = na - (Number(r.amount) || 0), t = new Date(nd + 'T12:00:00').getTime();
  if(a && diff > 0 && (Number(a.amount) || 0) + 0.001 < diff){ showToast('رصيد «' + a.name + '» مش كفاية للزيادة دي', false); return false; }
  if(b && diff < 0 && (Number(b.amount) || 0) + 0.001 < -diff){ showToast('رصيد «' + b.name + '» أقل من الفرق — اتصرف منه بعد التحويل', false); return false; }
  const isB = function(z){ return capSubOf(z) === 'bank'; };
  if(a){ a.amount = (isB(a) ? cgInt : cgRound)((Number(a.amount) || 0) - diff); const c = aaChgOf(a, id + 'o'); if(c){ c.delta = -na; c.t = t; } }
  if(b){ b.amount = (isB(b) ? cgInt : cgRound)((Number(b.amount) || 0) + diff); const c = aaChgOf(b, id + 'i'); if(c){ c.delta = na; c.t = t; } }
  r.amount = na; r.date = nd; r.note = nn; r.edAt = Date.now();
  return true;
}
// ===== 8316: قيمة الفايدة / المعاش يدويًا لموعد معيّن (مبلغ البنك بيزيد أو بينقص) — للحسابات والشهادات والمعاش =====
function ovTarget(x){   // أقرب موعد (النهارده أو الجاي) تتحط له قيمة يدوية
  try{
    const now = new Date(), t0 = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    if(capSubOf(x) === 'pension'){ let y = now.getFullYear(), m = now.getMonth(); for(let i = 0; i < 26; i++){ if(penActive(x, y, m)){ const due = penDueOf(x, y, m); if(due.getTime() >= t0) return {y: y, m: m, k: y + '-' + m, due: due}; } if(++m > 11){ m = 0; y++; } } return null; }
    const f = bankFirstDue(x); let y = f.getFullYear(), m = f.getMonth();
    for(let i = 0; i < 1200; i++){ if(bankActive(x, y, m)){ const due = bankDueOf(x, y, m); if(due.getTime() >= t0) return {y: y, m: m, k: y + '-' + m, due: due}; } if(++m > 11){ m = 0; y++; } }
  }catch(e){}
  return null;
}
function setIntOv(x, tg, amount, quiet){
  if(!x.intAmtOv || typeof x.intAmtOv !== 'object') x.intAmtOv = {};
  if(amount === null || amount === undefined) delete x.intAmtOv[tg.k]; else x.intAmtOv[tg.k] = cgInt(amount);
  if(!Object.keys(x.intAmtOv).length) delete x.intAmtOv;
  try{   // لو الفايدة/المعاش ده اتضاف فعلًا لرصيد حساب: نظبّط الرصيد بالفرق
    const list = capRaw();
    if(capSubOf(x) === 'pension'){
      const r = x.depDone && x.depDone[tg.k];
      if(r && Number(r.a) > 0){ const na = intOvAt(x, tg.due) !== null ? intOvAt(x, tg.due) : cgInt(x.amount), acc = list.find(function(z){ return z && z.id === r.to; });
        if(acc && na > 0 && na !== Number(r.a)){ const diff = na - Number(r.a); acc.amount = Math.max(0, cgInt((Number(acc.amount) || 0) + diff)); const c = aaChgOf(acc, 'pd:' + x.id + ':' + tg.k); if(c) c.delta = na; r.a = na; } }
    } else {
      const r = x.intDepDone && x.intDepDone[tg.k];
      if(r && !r.init && !r.hold && Number(r.a) > 0){ const na = cgInt(bankMonthlyAt(x, tg.due)), acc = list.find(function(z){ return z && z.id === r.to; });
        if(acc && na > 0 && na !== Number(r.a)){ const diff = na - Number(r.a); acc.amount = Math.max(0, cgInt((Number(acc.amount) || 0) + diff)); const c = aaChgOf(acc, 'cd:' + x.id + ':' + tg.k); if(c) c.delta = na; x.intSpent = Math.max(0, cgInt((Number(x.intSpent) || 0) + diff)); r.a = na; } }
    }
  }catch(e){ console.error('setIntOv', e); }
  if(!quiet) aaAfterChange();
}
function ovFormFill(inputId, x){ const el = document.getElementById(inputId); if(!el) return; let v = ''; try{ const tg = x ? ovTarget(x) : null; const o = tg ? intOvAt(x, tg.due) : null; if(o !== null) v = o; }catch(e){} el.value = v; }
function ovFormApply(inputId, x, edit){
  const el = document.getElementById(inputId); if(!el || !x) return;
  const v = String(el.value || '').trim(), tg = ovTarget(x); if(!tg) return;
  if(v === ''){ if(edit && intOvAt(x, tg.due) !== null) setIntOv(x, tg, null, true); return; }
  const n = Number(v); if(n > 0) setIntOv(x, tg, n, true);
}
function ovOpen(id){
  if(capIsPast()){ showToast('سنة ' + toArabicDigits(currentYear) + ' للرجوع فقط 🔒', false); return; }
  const x = capRaw().find(function(z){ return z && z.id === id; }); if(!x) return;
  const tg = ovTarget(x); if(!tg){ showToast('مفيش موعد جاي', false); return; }
  const pen = capSubOf(x) === 'pension', ov = intOvAt(x, tg.due);
  let auto = 0; try{ const keep = x.intAmtOv; if(keep){ const sv = keep[tg.k]; delete keep[tg.k]; auto = pen ? cgInt(penAmtAt(x, tg.due)) : cgInt(bankMonthlyAt(x, tg.due)); keep[tg.k] = sv; } else auto = pen ? cgInt(penAmtAt(x, tg.due)) : cgInt(bankMonthlyAt(x, tg.due)); }catch(e){}
  let ovr = document.getElementById('ovOv');
  if(!ovr){ ovr = document.createElement('div'); ovr.id = 'ovOv'; ovr.className = 'modal-overlay'; ovr.style.zIndex = '99999'; document.body.appendChild(ovr); }
  ovr.innerHTML = '';
  const box = aaEl('div', 'modal-box'); box.style.cssText = 'padding:18px; max-width:420px;';
  box.appendChild(aaEl('h3', '', '✏️ ' + (pen ? 'قيمة المعاش يدويًا' : 'قيمة الفايدة يدويًا')));
  const info = aaEl('div', '', (pen ? 'معاش ' : 'فايدة ') + MONTHS[tg.m] + ' — ميعادها ' + toArabicDigits(tg.due.getDate()) + ' ' + MONTHS[tg.m] + (auto > 0 ? ' · التلقائي ' + fmt(auto) : '')); info.style.cssText = 'margin:6px 0 10px; font-weight:700; line-height:1.7;'; box.appendChild(info);
  const inp = document.createElement('input'); inp.type = 'number'; inp.inputMode = 'decimal'; inp.min = '0'; inp.step = 'any'; inp.value = ov !== null ? ov : (auto > 0 ? auto : ''); inp.placeholder = 'اكتب المبلغ اللي البنك نزّله';
  inp.style.cssText = 'display:block; width:100%; box-sizing:border-box; padding:12px; border-radius:14px; border:1px solid var(--border); background:var(--card); color:inherit; font:inherit;'; box.appendChild(inp);
  const hint = aaEl('div', '', 'الشهور اللي بعده بترجع تلقائي. لو الفايدة نزلت فعلًا، الرصيد بيتظبط بالفرق.'); hint.style.cssText = 'margin:8px 0 12px; font-size:.85em; opacity:.8; line-height:1.6;'; box.appendChild(hint);
  const row = aaEl('div'); row.style.cssText = 'display:flex; flex-direction:column; gap:10px;';
  const mkb = function(t, bg, fg, fn){ const b = aaEl('button', '', t); b.type = 'button'; b.style.cssText = 'padding:13px; border:0; border-radius:14px; font:inherit; font-weight:900; cursor:pointer; background:' + bg + '; color:' + fg + ';'; b.onclick = fn; row.appendChild(b); };
  mkb('حفظ', '#1ea672', '#fff', function(){ const n = Number(inp.value); if(!(n > 0)){ showToast('اكتب مبلغ صحيح', false); return; } ovr.classList.remove('open'); setIntOv(x, tg, n); showToast('اتسجّلت القيمة اليدوية ✅ ' + fmt(cgInt(n)), true); });
  if(ov !== null) mkb('↩️ رجوع للتلقائي', 'rgba(120,130,150,.2)', 'inherit', function(){ ovr.classList.remove('open'); setIntOv(x, tg, null); showToast('رجعت القيمة للتلقائي ✅', true); });
  mkb('إلغاء', 'rgba(120,130,150,.12)', 'inherit', function(){ ovr.classList.remove('open'); });
  box.appendChild(row); ovr.appendChild(box); ovr.classList.add('open');
}
function mcCard(x, o){
  o = o || {};
  const sub = capSubOf(x), now = new Date(), y = now.getFullYear(), m = now.getMonth(), dt = x.date ? dtx(x.date, x) : '';
  const d = document.createElement('div'); d.className = 'gi-row mc mc-' + sub + (x.isAcc ? ' mc-acc' : (x.isCert ? ' mc-cert' : (x.isSub ? ' mc-sub' : ''))); d.dataset.id = x.id; d.dataset.grp = x.grp || '';
  d.innerHTML = '<div class="mc-top"><span class="mc-ic"></span><div class="mc-nm"><b class="mc-name"></b><small class="mc-tags"></small></div>' + (o.acts ? '<div class="mc-acts"><button type="button" aria-label="تعديل">✏️</button><button type="button" aria-label="حذف">🗑</button><button type="button" aria-label="الزكاة"></button></div>' : '') + '</div><div class="mc-bal"><small></small><b></b></div><div class="mc-grid"></div>';
  d.querySelector('.mc-ic').textContent = sub === 'bank' ? (x.isCert ? '📜' : (x.isSub ? '🗂' : '🏦')) : (sub === 'pension' ? '💳' : '💵');
  d.querySelector('.mc-name').textContent = x.name; edAdd(d.querySelector('.mc-name'), x);
  d.querySelector('.mc-bal b').textContent = fmt(x.amount);
  const grid = d.querySelector('.mc-grid'), vl = d.querySelector('.mc-bal small'), tg = d.querySelector('.mc-tags');
  if(sub === 'bank'){
    vl.textContent = 'الرصيد';
    if((x.isAcc || x.isSub) && !cmPastView()){ const pb = document.createElement('span'); pb.className = 'plus-badge in-card pb-sm pb-blue aa-pb'; pb.textContent = '+'; pb.setAttribute('role', 'button'); pb.setAttribute('aria-label', 'نشاط الحساب'); pb.addEventListener('click', function(e){ e.stopPropagation(); e.preventDefault(); openAcctAct(x.id); }); vl.appendChild(pb); }
    const mon = bankMonthly(x);
    if(x.isAcc || x.isSub){
      const ann = bankAnnualPay(x), mn0 = MONTHS[new Date(x.date || Date.now()).getMonth()];
      tg.textContent = (x.accType === 'current' ? '🧾 حساب جاري' : '💰 حساب توفير') + ' · ' + ((mon > 0 || (ann && bankAnnualAny(x) > 0)) ? (ann ? 'فايدة سنوية كل ' + toArabicDigits(bankDay(x)) + ' ' + mn0 : 'فايدة شهرية كل يوم ' + toArabicDigits(bankDay(x))) : (Number(x.rate) > 0 ? 'فايدة ' + toArabicDigits(Number(x.rate)) + '٪ — ضيف رصيد' : 'بدون فوائد')) + (dt ? ' · فُتح ' + dt : '');
      if(x.isSub){ const pp = capList().find(z=> z.id === x.accId); tg.textContent = '🗂 حساب فرعي' + (pp ? ' لـ «' + (pp.accName || pp.name) + '»' : '') + ' · ' + tg.textContent; }
    } else if(x.isCert){
      const per = bankPer(x), lk = capList().find(z=> z.id === x.accId);
      tg.textContent = '📜 شهادة · ' + (per === 12 ? 'فايدة سنوية كل ' + toArabicDigits(bankDay(x)) + ' ' + MONTHS[new Date(x.date || Date.now()).getMonth()] : (per === 3 ? 'فايدة كل ٣ شهور (يوم ' + toArabicDigits(bankDay(x)) + ')' : 'فايدة شهرية كل يوم ' + toArabicDigits(bankDay(x)))) + (lk ? ' · 🏦 ' + lk.name : '') + (dt ? ' · اشتُريت ' + dt : '') + (certTermM(x) ? ' · ⏳ ' + certTermTxt(certTermM(x)) + (x.autoRenew === true ? ' 🔄' : '') : '');
    } else tg.textContent = (mon > 0 ? 'فايدة كل يوم ' + toArabicDigits(bankDay(x)) + ' من الشهر' : 'حساب بدون فوائد') + (dt ? ' · بداية ' + dt : '');
    if(bankAnnualPay(x) && bankAnnualAny(x) > 0){
      const per = bankPer(x);
      grid.style.setProperty('--n', per === 3 ? 3 : 2);
      mcCell(grid, 'rate', '📊 الفائدة', toArabicDigits(Number(x.rate)) + '٪', 'سنويًا');
      if(per === 3) mcCell(grid, 'mon', '🧾 كل ٣ شهور', fmt(cgInt(bankAnnualAny(x) / 4)), 'كل موعد');
      mcCell(grid, 'ann', '📆 سنويًا', fmt(bankAnnualAny(x)), per === 3 ? 'إجمالي' : 'بتتصرف مرة في السنة');
      const r = bankIntMonth(x, y, m, now);
      if(r.exp > 0) mcPill(d, r.got > 0 ? 'ok' : 'wait', (r.got > 0 ? (ikAt(x, y, m) ? '✅ أُضيفت لرصيد الحساب' : '✅ تم التحويل والصرف') : '⏳ لسه ما جاش موعدها') + ' — فائدة ' + MONTHS[m] + ': ' + fmt(r.exp) + (r.got > 0 ? '' : ' · يوم ' + toArabicDigits(r.due.getDate())));
      else { const f0 = bankFirstDue(x); if(f0 > now) mcPill(d, 'wait', '⏳ أول فائدة: ' + f0.toLocaleDateString(dateLocale(), {day: 'numeric', month: 'long', year: 'numeric'})); } try{ mcRatePill(d, x, y, m); }catch(e){}
    } else if(mon > 0){
      grid.style.setProperty('--n', x.rate ? 3 : 2);
      if(x.rate) mcCell(grid, 'rate', '📊 الفائدة', toArabicDigits(Number(x.rate)) + '٪', 'سنويًا');
      { let gp = null; try{ gp = capRateGap(x, y, m); }catch(e){} mcCell(grid, 'mon', '🗓 شهريًا', fmt(mon), gp ? ('من ' + MONTHS[(m + 1) % 12] + ' · ' + MONTHS[m] + ' ' + fmt(gp.oldAmt)) : 'كل يوم ' + toArabicDigits(bankDay(x))); }
      mcCell(grid, 'ann', '📆 سنويًا', fmt(bankAnnualAny(x)), 'متوقعة');
      const r = bankIntMonth(x, y, m, now);
      if(r.exp > 0) mcPill(d, r.got > 0 ? 'ok' : 'wait', (r.got > 0 ? (ikAt(x, y, m) ? '✅ أُضيفت لرصيد البنك' : '✅ تم التحويل والصرف') : '⏳ لسه ما جاش موعدها') + ' — فوائد ' + MONTHS[m] + ': ' + fmt(r.exp) + (r.got > 0 ? '' : ' · يوم ' + toArabicDigits(r.due.getDate()))); try{ mcRatePill(d, x, y, m); }catch(e){}
    }
  } else if(sub === 'pension'){
    vl.textContent = 'المعاش الشهري';
    tg.textContent = 'معاش شهري' + (dt ? ' · أول موعد ' + dt : '');
    const amt = Number(x.amount) || 0;
    if(amt > 0){
      grid.style.setProperty('--n', 2);
      mcCell(grid, 'mon', '💳 المعاش', fmt(amt), 'كل شهر');
      mcCell(grid, 'day', '📅 يوم الاستحقاق', toArabicDigits(penDay(x)), 'من كل شهر');
      const due = penDueOf(x, y, m);
      if(penActive(x, y, m)) mcPill(d, due <= now ? 'ok' : 'wait', due <= now ? '✅ استُلم معاش ' + MONTHS[m] + ': ' + fmt(penAmtAt(x, due)) : '⏳ المعاش القادم يوم ' + toArabicDigits(due.getDate()) + ' ' + MONTHS[m]);
      else mcPill(d, 'wait', '⏳ أول موعد ' + penStart(x).toLocaleDateString(dateLocale(), {day:'numeric', month:'long'}));
    }
    if(x.payAcc){ const pa = penDepAcc(x); if(pa){ const dk = (x.depDone && typeof x.depDone === 'object') ? Object.keys(x.depDone) : [], dt0 = dk.reduce(function(t, k){ return t + (Number(x.depDone[k] && x.depDone[k].a) || 0); }, 0); mcPill(d, 'ok', '🏦 بيتحط كل شهر في رصيد «' + pa.name + '»' + (dk.length ? ' — اتضاف حتى الآن ' + toArabicDigits(dk.length) + (dk.length === 1 ? ' شهر' : ' شهور') + ' = ' + fmt(dt0) : '')); } else mcPill(d, 'wait', penToGen(x, now.getFullYear(), now.getMonth()) ? '⚠️ حساب البنك المحدد اتحذف — المعاش بيتحول للدخل العام' : '⚠️ حساب البنك المحدد اتحذف — المعاش مش بيتحوّل للدخل العام'); }
    { const fT = penFutureFrom(), fD = new Date(fT), gN = penToGen(x, now.getFullYear(), now.getMonth()), gF = penGenAt(x, fT, fD.getFullYear(), fD.getMonth()), hasAcc = !!(x.payAcc && penDepAcc(x)), later = (gN !== gF) ? ' (من الموعد القادم — الشهور اللي فاتت زي ما هي)' : '';
      // الحالة المعروضة هي اللي هتسري من الموعد القادم، مش حالة الشهر اللي عدّى
      if(!gF) mcPill(d, 'wait', '🚫 المعاش ده مش بيتحوّل للدخل العام' + later); else mcPill(d, 'ok', (hasAcc ? '💵 بيتحوّل للدخل العام كمان' : '💵 بيتحوّل للدخل العام') + later);
      const ka = penKeepAvail(x), keptF = !gF && !hasAcc; if(ka > 0 || keptF) mcPill(d, ka > 0 ? 'ok' : 'wait', '💰 رصيد المعاش المتاح للصرف: ' + fmt(ka) + (ka <= 0 ? ' (بيتجمّع من أول موعد بعد التغيير)' : '')); }
  } else {
    vl.textContent = 'المبلغ';
    tg.textContent = 'نقدي' + (dt ? ' · ' + dt : '');
  }
  if(x.isAcc){   // المعاشات اللي بتتحط في الحساب الأساسي ده
    const lp = capRaw().filter(function(p){ return p && capCatOf(p) === 'money' && capSubOf(p) === 'pension' && p.payAcc === x.id; });
    if(lp.length) mcPill(d, 'ok', '💳 المعاش بيتحط هنا كل شهر: ' + lp.map(function(p){ return '«' + p.name + '» ' + fmt(Number(p.amount) || 0) + ' (يوم ' + toArabicDigits(penDay(p)) + ')'; }).join(' · '));
  }
  if(sub === 'bank' && !cmPastView() && (x.isCert || x.isAcc || x.isSub) && o.acts){   // 8313: زرار «نزّل الفايدة النهارده»
    try{ const nd = bankNextDueEarly(x), am = nd ? cgInt(bankMonthlyAt(x, new Date())) : 0;
      if(nd && (am > 0 || nd.done)){ const bt = document.createElement('button'); bt.type = 'button'; bt.className = 'mc-dropnow'; bt.textContent = nd.done ? '✅ تم تنزيل فايدة ' + MONTHS[nd.m] : '⚡ نزّل فايدة ' + MONTHS[nd.m] + ' النهارده (' + fmt(am) + ')'; if(nd.done){ bt.disabled = true; bt.style.opacity = '.75'; }
        bt.style.cssText += 'display:block; width:100%; margin-top:10px; padding:11px; border:0; border-radius:14px; font:inherit; font-weight:900; cursor:' + (nd.done ? 'default' : 'pointer') + '; background:rgba(30,166,114,.16); color:inherit;';
        bt.addEventListener('click', function(e){ e.stopPropagation(); e.preventDefault(); bankDropToday(x.id); }); d.appendChild(bt); } }catch(e){}
  }
  if(!cmPastView() && o.acts && ((sub === 'bank' && (x.isCert || x.isAcc || x.isSub) && (Number(x.rate) > 0 || bankMonthly(x) > 0 || x.intAmtOv)) || sub === 'pension')){   // 8316: قيمة الفايدة/المعاش يدويًا
    try{ const tg2 = ovTarget(x); if(tg2){ const ovv = intOvAt(x, tg2.due), bt2 = document.createElement('button'); bt2.type = 'button'; bt2.className = 'mc-ovbtn';
      bt2.textContent = (sub === 'pension' ? '✏️ قيمة المعاش يدويًا' : '✏️ قيمة الفايدة يدويًا') + ' (' + MONTHS[tg2.m] + ')' + (ovv !== null ? ' — ' + fmt(ovv) + ' يدوي' : '');
      bt2.style.cssText = 'display:block; width:100%; margin-top:8px; padding:11px; border:0; border-radius:14px; font:inherit; font-weight:900; cursor:pointer; background:' + (ovv !== null ? 'rgba(232,160,30,.22)' : 'rgba(120,130,150,.14)') + '; color:inherit;';
      bt2.addEventListener('click', function(e){ e.stopPropagation(); e.preventDefault(); ovOpen(x.id); }); d.appendChild(bt2); } }catch(e){}
  }
  if(x.isCert && certTermM(x) && !cmPastView()){
    const ci = certMatInfo(x);
    if(ci){
      mcPill(d, ci.ended ? 'wait' : 'ok', certMatTxt(ci));
      const ca = certAlertOf(ci.x);
      if(ca){
        d.classList.add('mc-soon', 'd1');
        const sp = mcPill(d, 'soon d1', ''); sp.innerHTML = '<span class="mc-bell">🔔</span><span></span>'; sp.children[1].textContent = certAlertTxt(ca);
      }
      if(o.acts && !ci.auto && ci.days <= 30){
        const rb = document.createElement('button'); rb.type = 'button'; rb.className = 'mc-addsub'; rb.textContent = '🔄 جدّد الشهادة لمدة ' + certTermTxt(ci.term);
        rb.addEventListener('click', function(e){ e.stopPropagation(); certRenew(x.id); }); d.appendChild(rb);
      }
    }
  }
  { const ds = (sub === 'bank' || sub === 'pension') && !cmPastView() ? dueSoonOf(x) : null;
    if(ds){ d.classList.add('mc-soon', 'd' + ds.days); const sp = mcPill(d, 'soon d' + ds.days, ''); sp.innerHTML = '<span class="mc-bell">🔔</span><span></span>'; sp.children[1].textContent = dueSoonTxt(ds); d.insertBefore(sp, grid); } }
  if(!grid.children.length) grid.remove();
  if(o.total > 0 && sub !== 'pension'){
    const pr = Math.max(0, Math.min(100, (Number(x.amount) || 0) / o.total * 100)); let p = (pr > 0 && pr < 1) ? Math.max(0.1, Math.round(pr * 10) / 10) : Math.round(pr);
    const sh = document.createElement('div'); sh.className = 'mc-share';
    sh.innerHTML = '<div class="mc-sl"><small></small><b></b></div><div class="mc-bar"><i></i></div>';
    sh.querySelector('small').textContent = 'نسبته من النقدي والبنوك'; sh.querySelector('b').textContent = toArabicDigits(p) + '٪';
    sh.querySelector('i').style.width = (p > 0 && p < 3 ? 3 : p) + '%'; d.appendChild(sh);
  }
  if(o.acts){
    const acts = d.querySelectorAll('.mc-acts button');
    acts[0].onclick = ()=> cmEditItem(x);
    if(capSubOf(x) === 'bank' && x.isCert !== true && !cmPastView()){ const bal = d.querySelector('.mc-bal'); if(bal){   // 8615: إيداع / صرف / تحويل — ٣ بطاقات جنب بعض
      const row = document.createElement('div'); row.className = 'mc-3';
      [['dep', '➕', 'إيداع', openDeposit], ['out', '💸', 'صرف', openCmOutFrom], ['xf', '🔁', 'تحويل', openXferFrom]].forEach(function(q){
        const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'mc-a ' + q[0]; btn.innerHTML = '<i>' + q[1] + '</i><span>' + q[2] + '</span>';
        btn.onclick = function(e){ e.stopPropagation(); q[3](x); }; row.appendChild(btn); });
      bal.parentNode.insertBefore(row, bal.nextSibling); } }
    acts[2].textContent = capZkIn(x) ? '🕌' : '🚫'; acts[2].title = capZkIn(x) ? 'داخل في الزكاة — دوس لاستبعاده' : 'مستبعد من الزكاة — دوس لإدخاله'; acts[2].onclick = ()=> capItemZkToggle(x.id);
    if(!capZkIn(x)) acts[2].style.opacity = '.75';
    acts[1].onclick = ()=> openConfirm('حذف البند', 'هل تريد حذف "' + x.name + '"؟', ()=>{ capDel(x.id); if(_cmEditId === x.id) cmReset(); renderCapMoney(); });
  }
  return d;
}
// ===== حساب البنك: دوس على بطاقته يظهر/يخفي الشهادات المرتبطة بيه =====
var _cmCertOpen = (function(){ try{ var o = JSON.parse(localStorage.getItem('masrofati_certopen_v1')); return (o && typeof o === 'object') ? o : {}; }catch(e){ return {}; } })();
function cmCertSave(){ try{ localStorage.setItem('masrofati_certopen_v1', JSON.stringify(_cmCertOpen)); }catch(e){} }
function cmAccCerts(card, acc, certs, base, box){
  const open0 = !!_cmCertOpen[acc.id] && certs.length > 0, tot = cgInt(certs.reduce((t, c)=> t + (Number(c.amount) || 0), 0));
  { const mainA = Number(acc.amount) || 0, subA = certs.filter(function(c){ return !c.isCert; }).reduce(function(t, c){ return t + (Number(c.amount) || 0); }, 0), certA = certs.filter(function(c){ return c.isCert; }).reduce(function(t, c){ return t + (Number(c.amount) || 0); }, 0);
    const bt = document.createElement('div'); bt.className = 'mc-banktot';
    bt.innerHTML = '<div class="mc-bt-r"><span class="mc-bt-t">🏦 إجمالي الموجود في البنك</span><b class="mc-bt-v"></b></div><small class="mc-bt-d"></small>';
    const poolA = [acc].concat(certs).reduce(function(t, c){ return t + bankPoolOf(c); }, 0);
    bt.querySelector('.mc-bt-v').textContent = fmt(mainA + subA + certA + poolA);
    const pr = ['أساسي ' + fmt(mainA)]; if(subA > 0) pr.push('فرعي ' + fmt(subA)); if(certA > 0) pr.push('شهادات ' + fmt(certA)); if(poolA > 0) pr.push('فوائد متضافة ' + fmt(poolA));
    bt.querySelector('.mc-bt-d').textContent = pr.length > 1 ? pr.join(' + ') : 'الحساب الأساسي بس (مفيش فرعي أو شهادات)';
    const balEl = card.querySelector('.mc-bal'); if(balEl) card.insertBefore(bt, balEl); else card.appendChild(bt); }
  const bar = document.createElement('div'); bar.className = 'mc-certbar'; bar.setAttribute('role', 'button');
  bar.innerHTML = '<span class="plus-badge pb-violet pb-sm in-card"></span><span class="mc-cb-t"></span><b class="mc-cb-v"></b>';
  const badge = bar.children[0];
  { const nc = certs.filter(function(c){ return c.isCert; }).length, ns = certs.length - nc, pr = [];
    if(nc) pr.push('📜 شهادات ' + toArabicDigits(nc)); if(ns) pr.push('🗂 فرعية ' + toArabicDigits(ns));
    bar.children[1].textContent = pr.length ? pr.join(' · ') : '📜 مفيش شهادات أو حسابات فرعية'; }
  bar.children[2].textContent = certs.length ? fmt(tot) : '';
  card.appendChild(bar); card.classList.add('mc-acc-tap');
  const addSub = document.createElement('button'); addSub.type = 'button'; addSub.className = 'mc-addsub mc-addsub-sub'; addSub.innerHTML = '<span class="mc-as-plus" aria-hidden="true">＋</span><span class="mc-as-t">حساب فرعي</span>';
  addSub.addEventListener('click', function(e){ e.stopPropagation(); openCapSub(acc.id); });
  card.appendChild(addSub);
  const kids = certs.map(function(c){
    const k = mcCard(c, {acts: true, total: base}); k.classList.add('mc-kid'); k.dataset.grp = card.dataset.grp || '';
    k.style.display = open0 ? '' : 'none'; box.appendChild(k); return k;
  });
  let open = open0;
  function paint(){ setBadgeState(badge, open); card.setAttribute('aria-expanded', open ? 'true' : 'false'); }
  card.addEventListener('click', function(e){
    if(e.target.closest && e.target.closest('.mc-acts, .mc-addsub, .mc-dep')) return;
    if(!kids.length){ showToast('مفيش شهادات أو حسابات فرعية للحساب ده — دوس «حساب فرعي» أو اعمل شهادة واربطها بيه', false); return; }
    open = !open; if(open) _cmCertOpen[acc.id] = 1; else delete _cmCertOpen[acc.id]; cmCertSave();
    kids.forEach(function(k){ k.style.display = open ? '' : 'none'; });
    paint();
  });
  paint();
}
// ===== بطاقة البنك: اسم البنك + إجمالي الرصيد، وبالضغط تظهر بطاقات (الأساسي / الفرعي / الشهادات) وكل واحدة بالضغط عليها تظهر تفاصيلها =====
function bankPoolOf(x){   // فوايد متضافة للحساب لسه ما اتحطتش في رصيده (بتتحسب في إجمالي البنوك فوق)
  try{ if(!x || !ikEver(x) || cmPastView()) return 0; const n = new Date(); return bankPoolRaw(x, new Date(n.getFullYear(), n.getMonth(), n.getDate(), 23, 59, 59, 999)); }catch(e){ return 0; }
}
function mbKey(x){ const b = String(x.bank || '').trim().toLowerCase(); return b || ('id:' + x.id); }
function mbCard(b, base){
  const first = b.accs[0], card = document.createElement('div');
  card.className = 'gi-row mbk'; card.dataset.id = first.id; card.dataset.grp = first.grp || '';
  const sum = function(a){ return a.reduce(function(t, x){ return t + (Number(x.amount) || 0); }, 0); };
  const poolSum = function(a){ return a.reduce(function(t, x){ return t + bankPoolOf(x); }, 0); }, poolT = poolSum(b.accs) + poolSum(b.subs) + poolSum(b.certs);
  const mainT = sum(b.accs), subT = sum(b.subs), certT = sum(b.certs), tot = mainT + subT + certT + poolT;
  card.innerHTML = '<div class="mb-head" role="button" tabindex="0"><span class="mb-ic">🏦</span><div class="mb-nm"><b class="mb-name"></b><small class="mb-sub"></small></div><span class="plus-badge pb-teal in-card pb-sm"></span></div>' +
    '<div class="mb-tot"><small>💰 إجمالي الموجود في البنك</small><b class="mb-tv"></b><small class="mb-bd"></small></div><div class="mb-body"></div>';
  card.querySelector('.mb-name').textContent = b.bank || first.accName || first.name;
  { const pr = [b.accs.length > 1 ? toArabicDigits(b.accs.length) + ' حسابات أساسية' : 'حساب أساسي'];
    if(b.subs.length) pr.push('🗂 فرعي ' + toArabicDigits(b.subs.length)); if(b.certs.length) pr.push('📜 شهادات ' + toArabicDigits(b.certs.length));
    if(b.pens && b.pens.length) pr.push('💳 معاش ' + toArabicDigits(b.pens.length));
    card.querySelector('.mb-sub').textContent = pr.join(' · '); }
  card.querySelector('.mb-tv').textContent = fmt(tot);
  { const pr = ['أساسي ' + fmt(mainT)]; if(b.subs.length) pr.push('فرعي ' + fmt(subT)); if(b.certs.length) pr.push('شهادات ' + fmt(certT)); if(poolT > 0) pr.push('فوائد متضافة ' + fmt(poolT));
    card.querySelector('.mb-bd').textContent = pr.length > 1 ? pr.join(' + ') : ''; }
  const body = card.querySelector('.mb-body'), head = card.querySelector('.mb-head'), badge = head.querySelector('.plus-badge');
  function bind(h, box, bd, key, on){
    let open = !!_cmCertOpen[key];
    function paint(){ box.style.display = open ? '' : 'none'; setBadgeState(bd, open); h.setAttribute('aria-expanded', open ? 'true' : 'false'); if(on) on(open); }
    function tg(e){ if(e){ e.stopPropagation(); } open = !open; if(open) _cmCertOpen[key] = 1; else delete _cmCertOpen[key]; cmCertSave(); paint(); }
    h.addEventListener('click', tg); h.addEventListener('keydown', function(e){ if(e.key === 'Enter' || e.key === ' '){ e.preventDefault(); tg(e); } });
    paint();
  }
  function kind(cls, ic, title, sub, amt, items, key){
    const k = document.createElement('div'); k.className = 'mb-kind ' + cls;
    k.innerHTML = '<div class="mb-kh" role="button" tabindex="0"><span class="mb-ki"></span><div class="mb-kt"><b></b><small></small></div><b class="mb-kv"></b><span class="plus-badge pb-sm in-card"></span></div><div class="mb-kd"></div>';
    k.querySelector('.mb-ki').textContent = ic; k.querySelector('.mb-kt b').textContent = title;
    const sm = k.querySelector('.mb-kt small'); if(sub) sm.textContent = sub; else sm.remove();
    k.querySelector('.mb-kv').textContent = fmt(amt);
    const kd = k.querySelector('.mb-kd');
    items.forEach(function(x){ const c = mcCard(x, {acts: true, total: base}); kd.appendChild(c); });
    body.appendChild(k);
    bind(k.querySelector('.mb-kh'), kd, k.querySelector('.plus-badge'), key);
  }
  const K = b.key;
  kind('k-main', '🏦', b.accs.length > 1 ? 'الحسابات الأساسية' : 'الحساب الأساسي', b.accs.length === 1 ? (b.accs[0].accName || '') : toArabicDigits(b.accs.length) + ' حسابات', mainT, b.accs, K + '|m');
  if(b.subs.length) kind('k-sub', '🗂', b.subs.length > 1 ? 'الحسابات الفرعية' : 'الحساب الفرعي', b.subs.length === 1 ? (b.subs[0].accName || '') : toArabicDigits(b.subs.length) + ' حسابات', subT, b.subs, K + '|s');
  if(b.certs.length) kind('k-cert', '📜', 'الشهادات', toArabicDigits(b.certs.length) + (b.certs.length === 1 ? ' شهادة' : ' شهادات'), certT, b.certs, K + '|c');
  if(b.pens && b.pens.length){   // المعاش المربوط بحساب البنك ده: القيمة اللي على اليسار = المعاش الشهري (بيتضاف لرصيد الحساب الأساسي كل شهر، فمش بيتجمع على إجمالي البنك تاني)
    const penM = b.pens.reduce(function(t, p){ return t + (Number(p.amount) || 0); }, 0);
    kind('k-pen', '💳', 'المعاش', (b.pens.length === 1 ? 'معاش واحد' : toArabicDigits(b.pens.length) + ' معاشات') + ' · شهريًا في الحساب الأساسي', penM, b.pens, K + '|p');
  }
  const addSub = document.createElement('button'); addSub.type = 'button'; addSub.className = 'mc-addsub mc-addsub-sub'; addSub.innerHTML = '<span class="mc-as-plus" aria-hidden="true">＋</span><span class="mc-as-t">حساب فرعي</span>';
  addSub.addEventListener('click', function(e){ e.stopPropagation(); openCapSub(first.id); });
  body.appendChild(addSub);
  { let best = null; b.accs.concat(b.subs, b.certs, b.pens || []).forEach(function(x){ let ds = null; try{ ds = cmPastView() ? null : dueSoonOf(x); }catch(e){} if(ds && (!best || ds.days < best.days)) best = ds; });
    if(best){ const sp = document.createElement('div'); sp.className = 'mb-soon'; sp.innerHTML = '<span class="mb-bell">🔔</span><span></span>'; sp.children[1].textContent = dueSoonTxt(best); card.insertBefore(sp, body); } }
  { let cb = null; b.certs.forEach(function(x){ let i = null; try{ i = cmPastView() ? null : certAlertOf(x); }catch(e){} if(i && (!cb || i.days < cb.days)) cb = i; });
    if(cb){ const sp = document.createElement('div'); sp.className = 'mb-soon'; sp.innerHTML = '<span class="mb-bell">🔔</span><span></span>'; sp.children[1].textContent = certAlertTxt(cb); card.insertBefore(sp, body); } }
  bind(head, body, badge, K);
  return card;
}
function cmTotalFit(){
  var b = document.getElementById('cmTotal'), body = b && b.parentNode, chip = document.getElementById('cmChipAll'), ico = document.getElementById('cmAllIco');
  if(!b || !chip || !chip.clientWidth) return;
  b.style.fontSize = '';
  var avail = chip.clientWidth - (ico ? ico.offsetWidth : 0) - 14 - 24, base = parseFloat(getComputedStyle(b).fontSize) || 42, n = 0;
  b.style.whiteSpace = 'nowrap';
  while(b.scrollWidth > avail && base > 22 && n++ < 40){ base -= 1; b.style.fontSize = base + 'px'; }
}
function cmTimeline(totalNow){
  var now = Date.now(), DAY = 86400000, ids = {}, ev = [], dep = {}, out = {}, xin = {}, xout = {};
  var items = cmSrcList().filter(function(x){ return capCatOf(x) === 'money' && (capSubOf(x) === 'cash' || capSubOf(x) === 'bank'); });
  items.forEach(function(x){ ids[x.id] = x; });
  (data.moneyDeposits || []).forEach(function(r){ if(!r || !ids[r.to]) return; var a = Number(r.amount) || 0, t = opsMs(r.date) || 0; dep[r.to] = (dep[r.to] || 0) + a; if(t && a) ev.push({t: t, d: a, k: 'dep'}); });
  (data.moneyOut || []).forEach(function(r){ if(!r || !ids[r.itemId] || (r.kind !== 'cash' && r.kind !== 'bank')) return; var a = Number(r.amount) || 0, t = opsMs(r.date) || 0; out[r.itemId] = (out[r.itemId] || 0) + a; if(t && a) ev.push({t: t, d: -a, k: 'out'}); });
  (data.moneyXfer || []).forEach(function(r){ if(!r) return; var a = Number(r.amount) || 0, t = opsMs(r.date) || 0, f = !!ids[r.from], o = !!ids[r.to];
    if(f) xout[r.from] = (xout[r.from] || 0) + a; if(o) xin[r.to] = (xin[r.to] || 0) + a;
    if(t && a && f !== o) ev.push({t: t, d: f ? -a : a, k: f ? 'out' : 'dep'}); });
  items.forEach(function(x){ var op = (Number(x.amount) || 0) - (dep[x.id] || 0) + (out[x.id] || 0) - (xin[x.id] || 0) + (xout[x.id] || 0), t = opsMs(x.date) || 0; if(op > 0.5 && t) ev.push({t: t, d: op, k: 'open'}); });
  ev = ev.filter(function(e){ return e.t <= now + DAY; }).sort(function(a, b){ return a.t - b.t; });
  var cum = ev.reduce(function(a, e){ return a + e.d; }, 0), gap = (Number(totalNow) || 0) - cum;
  if(Math.abs(gap) > 0.5) ev.push({t: now, d: gap, k: 'int'});   // فرق = فوايد اتضافت للرصيد
  var days = [], map = {};
  ev.forEach(function(e){ var dt = new Date(e.t), key = dt.getFullYear() + '-' + dt.getMonth() + '-' + dt.getDate();
    if(!map[key]){ map[key] = {t: e.t, d: 0, k: e.k}; days.push(map[key]); } map[key].d += e.d; if(e.k !== 'int') map[key].k = e.k; map[key].t = Math.max(map[key].t, e.t); });
  var run = 0; days.forEach(function(g){ run += g.d; g.bal = run; });
  var cut = now - 30 * DAY, before = 0; ev.forEach(function(e){ if(e.t <= cut) before += e.d; });
  var last = null; ev.forEach(function(e){ if(e.k !== 'int') last = e; });
  return {days: days, change30: (Number(totalNow) || 0) - before, before: before, last: last};
}
/* ===== مؤشرات رأس المال (حقيقية) + وضع التجربة بأرقام عشوائية (للعرض بس، مش بيتحفظ) ===== */
var __zigDemo = false, _zdCache = null, _zdSeed = 7;
function zdRand(){ _zdSeed = (_zdSeed * 16807) % 2147483647; return (_zdSeed - 1) / 2147483646; }
function zdMoney(){
  var DAY = 86400000, now = Date.now(), bal = Math.round(10 + zdRand() * 40) * 1000, days = [], ago = 1000, nOld = 16, nNew = 8 + Math.floor(zdRand() * 3), i, d;
  var push = function(a){ d = Math.round(2 + zdRand() * 24) * 500 * (zdRand() < 0.42 ? -1 : 1); if(bal + d < 3000) d = Math.abs(d); bal += d; days.push({t: now - a * DAY, d: d, bal: bal, k: d > 0 ? 'dep' : 'out'}); };
  for(i = 0; i < nOld; i++){ ago -= 25 + Math.floor(zdRand() * 50); if(ago < 45) ago = 45 - (nOld - i); push(Math.max(ago, 38)); }
  ago = 32;
  for(i = 0; i < nNew; i++){ ago -= 2 + Math.floor(zdRand() * 3); if(ago < 0) ago = 0; push(ago); }
  days.sort(function(a, b){ return a.t - b.t; }); var run = 0, first = days[0].bal - days[0].d; days.forEach(function(g){ run += g.d; g.bal = first + run; }); bal = days[days.length - 1].bal;
  var before = first; days.forEach(function(g){ if(g.t <= now - 30 * DAY) before += g.d; });
  return {days: days, change30: bal - before, before: before, last: days[days.length - 1], total: bal};
}
function zdGold(){
  var DAY = 86400000, now = Date.now(), cost = 0, grams = 0, g30 = 0, days = [], last = null, ago = 1000, nOld = 8, nNew = 4 + Math.floor(zdRand() * 3), i;
  var buy = function(a){ var g = Math.round((2 + zdRand() * 14) * 10) / 10, c = Math.round(g * (2600 + (1000 - a) * 0.9 + zdRand() * 500)), t = now - a * DAY; cost += c; grams += g; if(t >= now - 30 * DAY) g30 += g;
    days.push({t: t, d: c, bal: cost, k: 'buy', g: g}); last = {t: t, g: g, kar: [18, 21, 24][Math.floor(zdRand() * 3)]}; };
  for(i = 0; i < nOld; i++){ ago -= 60 + Math.floor(zdRand() * 80); if(ago < 50) ago = 50; buy(ago); }
  ago = 34; for(i = 0; i < nNew; i++){ ago -= 4 + Math.floor(zdRand() * 6); if(ago < 1) ago = 1; buy(ago); }
  var mkt = Math.round(cost * (0.95 + zdRand() * 0.35)); days.push({t: now, d: mkt - cost, bal: mkt, k: 'mkt'});
  return {days: days, ok: true, pnl: mkt - cost, pct: (mkt - cost) / cost * 100, g30: g30, grams: grams, last: last};
}
function zigDemoData(){ if(!_zdCache) _zdCache = {money: zdMoney(), gold: zdGold()}; return _zdCache; }
function zigRefresh(){ try{ gdualRender(); }catch(e){} try{ if(typeof renderCap === 'function') renderCap(); }catch(e){} try{ cmZigRender(); }catch(e){} try{ goldPageZigRender(); }catch(e){} try{ avgZigRedraw(); }catch(e){} }
function zigDemoRoll(){ __zigDemo = true; _zdSeed = (Date.now() % 2147483646) + 1; _zdCache = null; _gdDemo = null; try{ var zb = zlLoad(); delete zb.gxd; delete zb.gpd; }catch(e){} zigRefresh(); showToast('🎲 المؤشرات شغّالة بأرقام تجريبية — اقفل الإعدادات وافتح رأس المال وصفحة الذهب', true); }
function zigDemoOff(){ __zigDemo = false; _zdCache = null; _gdDemo = null; try{ var zb = zlLoad(); delete zb.gxd; delete zb.gpd; }catch(e){} zigRefresh(); showToast('رجعت للأرقام الحقيقية', true); }
function zigAr(n){ return toArabicDigits(fmt(Math.round(Math.abs(n)))); }
function zigDate(t){ return new Date(t).toLocaleDateString(dateLocale(), {day: 'numeric', month: 'long'}); }
/* رسم زجزاج عام: o.days = [{t, d, bal, k}] بالترتيب الزمني، o.cap = HTML التعليق */
/* ===== 8326: المؤشر المزدوج «الذهب العالمي + أرباحي» — الزيادة أزرق والنزول أحمر ===== */
var GD_BLUE = '#2f6fed', GD_RED = '#e03131', GD_KEY = 'amwali_gd_daily_v1', _gdD = null, _gdSaveT = 0;
function gdLoad(){ if(_gdD) return _gdD; try{ _gdD = JSON.parse(localStorage.getItem(GD_KEY) || '{}') || {}; }catch(e){ _gdD = {}; } _gdD.gx = _gdD.gx || {}; _gdD.gp = _gdD.gp || {}; return _gdD; }
/* 8480: حالة بورصة الذهب العالمي — 🟢 حية / 🔴 مغلقة (عطلة نهاية الأسبوع أو الاستراحة اليومية) / ⚠️ متأخرة. جدول الذهب (XAU/USD): من الأحد ٦ م لحد الجمعة ٥ م بتوقيت نيويورك، واستراحة يومية ٥–٦ م */
function glMktOpenAt(d){
  var p = {}; try{ new Intl.DateTimeFormat('en-US', {timeZone: 'America/New_York', weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23'}).formatToParts(d).forEach(function(x){ p[x.type] = x.value; }); }catch(e){ return {open: true}; }
  var wd = p.weekday, m = (Number(p.hour) % 24) * 60 + Number(p.minute);
  if(wd === 'Sat' || (wd === 'Fri' && m >= 17 * 60) || (wd === 'Sun' && m < 18 * 60)) return {open: false, why: 'weekend'};
  /* 8543: الاستراحة اليومية بتخص العقود الآجلة بس؛ سعر الأونصة الفوري (XAU/USD) بيفضل لحظي فمش بنعتبره مغلق */
  return {open: true};
}
function glMarketState(){
  var now = new Date(), st = glMktOpenAt(now), age = null;
  try{ if(_gl && _gl.usdT) age = now.getTime() - _gl.usdT; }catch(e){}
  if(!st.open && age !== null && age >= 0 && age < 90 * 1000 && _gl && _gl.usdSrc && _gl.usdSrc !== 'iSagha' && _gl.usdSrc !== 'تقريبي (يومي)' && st.why !== 'weekend'){ st = {open: true}; }
  if(!st.open){
    var nx = null, t = now.getTime() + 15 * 60000, i;
    for(i = 0; i < 800; i++, t += 15 * 60000){ if(glMktOpenAt(new Date(t)).open){ nx = t; break; } }
    var when = '';
    if(nx){ try{ when = ' — تفتح ' + new Date(nx).toLocaleString(dateLocale(), {weekday: 'long', hour: 'numeric', minute: '2-digit'}); }catch(e){} }
    return {state: 'closed', short: '🔴 مغلقة', long: '🔴 البورصة مغلقة (' + (st.why === 'break' ? 'استراحة يومية' : 'عطلة نهاية الأسبوع') + ') — السعر هو آخر إغلاق' + when};
  }
  if(age !== null && age > 15 * 60 * 1000) return {state: 'stale', short: '⚠️ متأخر', long: '⚠️ البورصة مفتوحة لكن السعر متأخر عن الحي'};
  return {state: 'live', short: '🟢 حي', long: '🟢 البورصة مفتوحة — أسعار حيّة'};
}
function gdMkBadge(){ try{ var m = glMarketState(); return ' <small class="gd-mk gd-mk-' + m.state + '" title="' + m.long.replace(/"/g, '') + '">' + m.short + '</small>'; }catch(e){ return ''; } }
/* 8481: أرباح الذهب السنوية — سعر الذهب العالمي وقيمة ذهبي أول السنة وآخرها + ربح السنة بالنسبة المئوية (بعد خصم مشتريات السنة) */
var GY_OPEN_KEY = 'masrofati_gy_open_v1', GY_MODE_KEY = 'masrofati_gy_mode_v1', _gyYear = null, _gyModeV = null;
/* 8484: الحساب بمواعيد الزكاة (من موعد الزكاة لحد الموعد اللي بعده) أو بالسنة الميلادية */
function gyZkOk(){ try{ return !!(data && data.zakatStart && zkYearDue(new Date().getFullYear())); }catch(e){ return false; } }
function gyMode(){
  if(_gyModeV === null){ try{ _gyModeV = localStorage.getItem(GY_MODE_KEY) || ''; }catch(e){ _gyModeV = ''; } }
  if(_gyModeV === 'cal') return 'cal';
  return gyZkOk() ? 'zk' : 'cal';
}
/* 8495: في السنة الميلادية: اختيار خصم زكاة الذهب من الربح والنسبة (شغّال/مقفول) */
var GY_ZKD_KEY = 'masrofati_gy_zkd_v1';
function gyZkdOn(){ try{ return localStorage.getItem(GY_ZKD_KEY) === '1'; }catch(e){ return false; } }
function gyZkdSet(v){ try{ localStorage.setItem(GY_ZKD_KEY, v ? '1' : '0'); }catch(e){} glYearRender(); }
function gyModeSet(m){ _gyModeV = m; _gyYear = null; try{ localStorage.setItem(GY_MODE_KEY, m); }catch(e){} glYearRender(); }
function gyKY(k){ return Number(String(k).slice(0, 4)); }
function gyKeyDate(k){ var p = String(k).split('-'); return new Date(+p[0], +p[1] - 1, +p[2], 12).getTime(); }
function gyDayEnd(k){ var p = String(k).split('-'); return new Date(+p[0], +p[1] - 1, +p[2], 23, 59, 59, 999).getTime(); }
/* 8489: أسعار تاريخية تقريبية (الذهب العالمي بالدولار + دولار البنوك) لأواخر الشهور — بتتستخدم بس لتقدير قيمة بداية الفترة لما مفيش قراءة مسجّلة وقتها */
var GH_HIST = [['2025-02-28', 2894.73, 50.66], ['2025-03-31', 2983.25, 50.58], ['2025-04-30', 3207.48, 50.81], ['2025-05-31', 3277.99, 49.75], ['2025-06-30', 3352.00, 49.93], ['2025-07-31', 3338.31, 48.69], ['2025-08-31', 3362.99, 48.61], ['2025-09-30', 3665.20, 48.08], ['2025-10-31', 4053.28, 47.24], ['2025-11-30', 4082.95, 47.64], ['2025-12-31', 4289.48, 47.71], ['2026-01-31', 4744.46, 47.20]];
function ghT(k){ var p = String(k).split('-'); return new Date(+p[0], +p[1] - 1, +p[2], 12).getTime(); }
function ghAt(t){
  var a = GH_HIST, i;
  if(!a.length || t < ghT(a[0][0]) || t > ghT(a[a.length - 1][0])) return null;
  for(i = 0; i < a.length - 1; i++){
    var t0 = ghT(a[i][0]), t1 = ghT(a[i + 1][0]);
    if(t >= t0 && t <= t1){ var f = (t - t0) / (t1 - t0); return {x: a[i][1] + (a[i + 1][1] - a[i][1]) * f, fx: a[i][2] + (a[i + 1][2] - a[i][2]) * f}; }
  }
  return null;
}
function ghNow(){ var x = 0, fx = 0; try{ x = Number(_gl && _gl.usd) || 0; }catch(e){} try{ fx = Number(glRate()) || 0; }catch(e){} return {x: x, fx: fx}; }
function gyPieces(){ var o = []; try{ goldPieces().forEach(function(x){ var t = opsMs(x.date) || 0; if(t) o.push({t: t, c: cgInt(x.amount), g: Number(x.grams) || 0, k: Number(x.karat) || 0}); }); }catch(e){}
  /* 8490: القطع اللي اتباعت بتفضل في تاريخ الحساب لحد يوم بيعها (st) */
  try{ (Array.isArray(data.goldSales) ? data.goldSales : []).forEach(function(q){ if(q && q.buyT) o.push({t: q.buyT, c: cgInt(q.cost), g: Number(q.grams) || 0, k: Number(q.karat) || 0, st: Number(q.t) || 0}); }); }catch(e){}
  return o; }
function gySales(lo, hi){ var a = 0, n = 0; try{ (Array.isArray(data.goldSales) ? data.goldSales : []).forEach(function(q){ if(q && q.t > lo && q.t <= hi){ a += Number(q.amount) || 0; n++; } }); }catch(e){} return {a: a, n: n}; }
function gyCostAt(pcs, k){ var te = gyDayEnd(k), c = 0; pcs.forEach(function(q){ if(q.t <= te && !(q.st && q.st <= te)) c += q.c; }); return c; }
function gyRange(Y){
  if(gyMode() === 'zk'){ var a = zkYearDue(Y - 1), b = zkYearDue(Y); if(a && b) return {lo: a, hi: b, zk: true}; }
  /* 8496: السنة الميلادية ثابتة: من ١ يناير لـ ٣١ ديسمبر (٢٠٢٦ = ١/١/٢٠٢٦ → ٣١/١٢/٢٠٢٦، وبعدها ٢٠٢٧ بتبدأ لوحدها بتقييمها وأسعارها) */
  return {lo: new Date(Y, 0, 1), hi: new Date(Y, 11, 31, 23, 59, 59, 999), zk: false};
}
/* أقرب قراءة لبداية الفترة ولنهايتها (بحد أقصى ٢٠ يوم بعيد عن الموعد)؛ لو مفيش قراءة قريبة قبل البداية بناخد أول قراءة جوه الفترة */
function gyPick(keys, rg){
  var DAYMS = 86400000, loT = rg.lo.getTime(), hiT = rg.hi.getTime(), nowT = Date.now(), loK = gdDayKey(loT), hiEffK = gdDayKey(Math.min(hiT, nowT)), todayK = gdDayKey(nowT);
  var before = null, firstIn = null, lastIn = null, firstAfter = null, i;
  for(i = 0; i < keys.length; i++){
    var k = keys[i];
    if(k <= loK) before = k;
    else if(k <= hiEffK){ if(!firstIn) firstIn = k; lastIn = k; }
    else if(hiT <= nowT && k <= todayK && !firstAfter) firstAfter = k;
  }
  var sC = [];
  if(before && loT - gyKeyDate(before) <= 20 * DAYMS) sC.push({k: before, d: loT - gyKeyDate(before), sb: true});
  if(firstIn) sC.push({k: firstIn, d: Math.abs(gyKeyDate(firstIn) - loT), sb: false});
  var eC = [];
  if(lastIn) eC.push({k: lastIn, d: Math.abs(hiT - gyKeyDate(lastIn))});
  if(firstAfter && gyKeyDate(firstAfter) - hiT <= 20 * DAYMS) eC.push({k: firstAfter, d: Math.abs(gyKeyDate(firstAfter) - hiT)});
  if(!sC.length || !eC.length) return null;
  sC.sort(function(x, y){ return x.d - y.d || (y.sb ? 1 : 0) - (x.sb ? 1 : 0); }); eC.sort(function(x, y){ return x.d - y.d; });
  var st = sC[0], en = eC[0];
  if(en.k <= st.k) return null;
  return {s: st.k, e: en.k, sb: st.sb};
}
/* 8487: السنة الميلادية: تواريخ الحساب + عنوان صافي ربح بدون كلمة زكاة */ /* 8486: زكاة الذهب فقط — بتتخصم من ربح الذهب في وضع «بمواعيد الزكاة».
   زكاة السنة (المثبّتة، أو آخر حساب حي للسنة الحالية) فيها الذهب + الفلوس والبنوك؛ هنا بناخد نصيب الذهب بس:
   قيمة الذهب الداخل في وعاء الزكاة ÷ الوعاء كله × قيمة زكاة السنة. الفلوس والبنوك وباقي الأموال مش بتتخصم من ربح الذهب.
   بترجّع: zv = زكاة الذهب، tot = إجمالي زكاة السنة، known = اتحسبت ولا لأ */
function gyZkGold(Y){
  var o = {zv: 0, tot: 0, known: false};
  try{
    zkSnapInit(); Y = Number(Y);
    var cy = new Date().getFullYear(); if(Y > cy) return o;
    var sn = data.zakatSnap && data.zakatSnap[Y], c = (sn && sn.c) ? sn.c : null;
    if(!c){ try{ c = (Y === cy) ? zkcCompute() : zkComputeAsOf(Y); }catch(e){ c = null; } }
    if(!c) return o;
    var st = Number(data.zakatMal && data.zakatMal[Y]) || 0, cz = Number(c.zk) || 0;
    var auto = (Y === cy) && !zkIsFrozen(Y) && (!(st > 0) || (typeof data.zakatMalAuto === 'boolean' ? data.zakatMalAuto : false));   /* نفس منطق zmAuto لكن من غير الاعتماد على السنة المعروضة */
    var tot = (auto || !(st > 0)) ? cz : st, base = Number(c.base) || 0, gi = Number(c.goldIn);
    if(!isFinite(gi)) gi = base - (Number(c.zkMoney) || 0);
    if(!(tot > 0) || !(base > 0)) return o;
    o.tot = tot; o.known = true; o.zv = Math.max(0, Math.min(tot, tot * gi / base));
  }catch(e){}
  return o;
}
function gyCompute(Y, src){
  var D = src ? src.D : gdLoad(), gxK = Object.keys(D.gx).sort(), gpK = Object.keys(D.gp).sort(), pcs = src ? src.pcs : gyPieces(), rg = gyRange(Y), r = {Y: Y, lo: rg.lo, hi: rg.hi, zk: rg.zk};
  var w = gyPick(gxK, rg);
  var est = src ? null : ghAt(rg.lo.getTime() + 43200000), nw = est ? ghNow() : null, canEst = !!(est && nw && nw.x > 0 && nw.fx > 0), loKey = gdDayKey(rg.lo.getTime());
  var wEst = false;
  if(w && !w.sb && canEst){ w = {s: loKey, e: w.e, sb: true}; wEst = true; }
  if(w && w.s !== w.e){ r.w = {ks: w.s, ke: w.e, sb: w.sb, est: wEst, xs: wEst ? est.x : D.gx[w.s], xe: D.gx[w.e]}; r.w.d = r.w.xe - r.w.xs; r.w.pct = r.w.xs > 0 ? r.w.d / r.w.xs * 100 : null; }
  var m = gyPick(gpK, rg), mEst = false, vsEst = 0;
  if(m && !m.sb && canEst && pcs.length){
    var tsE = gyDayEnd(loKey), fac = (est.x * est.fx) / (nw.x * nw.fx), sumE = 0, anyE = false;
    pcs.forEach(function(q){ if(q.t <= tsE && !(q.st && q.st <= tsE)){ anyE = true; sumE += q.g * glSellPpg(q.k) * fac; } });
    if(!anyE || sumE > 0){ vsEst = Math.round(sumE); m = {s: loKey, e: m.e, sb: true}; mEst = true; }
  }
  if(m && m.s !== m.e && pcs.length){
    var vs = mEst ? vsEst : (gyCostAt(pcs, m.s) + D.gp[m.s]), ve = gyCostAt(pcs, m.e) + D.gp[m.e], ts = gyDayEnd(m.s), te = gyDayEnd(m.e), buys = 0, buysY = 0, pre = 0, lo = rg.lo.getTime();
    pcs.forEach(function(q){
      if(q.t > ts && q.t <= te) buys += q.c;
      if(q.t >= lo && q.t <= te){ buysY += q.c; if(q.t <= ts) pre += q.c; }
    });
    var sl = src ? {a: 0, n: 0} : gySales(ts, te), gross = ve - vs - buys + sl.a, base = vs + buys, zg = (rg.zk || gyZkdOn()) ? (src ? {zv: Math.round(ve * 0.025), tot: Math.round(ve * 0.025), known: true} : gyZkGold(Y)) : {zv: 0, tot: 0, known: false}, zv = zg.zv, profit = gross - zv;
    r.m = {est: mEst, ks: m.s, ke: m.e, sb: m.sb, vs: cgInt(vs), ve: cgInt(ve), buys: cgInt(buys), buysY: cgInt(buysY), sells: cgInt(sl.a), sellsN: sl.n, pre: cgInt(m.sb ? 0 : pre), gross: cgInt(gross), grossPct: base > 0 ? gross / base * 100 : null, zv: cgInt(zv), zvAll: cgInt(zg.tot), zkKnown: zg.known, zk: (rg.zk || gyZkdOn()), profit: cgInt(profit), pct: base > 0 ? profit / base * 100 : null};
  }
  r.est = !!((r.w && r.w.est) || (r.m && r.m.est)); r.roll = !!rg.roll;
  return r;
}
function gyYears(src){
  var D = src ? src.D : gdLoad(), keys = Object.keys(D.gx).concat(Object.keys(D.gp)).sort(), cy = new Date().getFullYear(), out = [], set = {}, y;
  if(!keys.length){ return [cy]; }
  var fy = gyKY(keys[0]), fT = gyKeyDate(keys[0]), now = Date.now();
  for(y = fy; y <= cy + 1; y++){
    var rg = gyRange(y), lo = rg.lo.getTime(), hi = rg.hi.getTime();
    if(rg.zk ? (hi >= fT && lo <= now) : (y <= cy)) set[y] = 1;
  }
  Object.keys(set).forEach(function(k){ out.push(Number(k)); });
  if(!out.length) out.push(cy);
  return out.sort(function(a, b){ return b - a; });
}
function gyDate(k){ try{ var p = String(k).split('-'); return new Date(+p[0], +p[1] - 1, +p[2]).toLocaleDateString(dateLocale(), {day: 'numeric', month: 'short', year: 'numeric'}); }catch(e){ return k; } }
function gyPct(v){ return v === null || v === undefined ? '—' : (v > 0 ? '+' : (v < 0 ? '−' : '')) + glF2(Math.abs(v)) + '%'; }
function gyCls(v){ return v > 0 ? 'gy-up' : (v < 0 ? 'gy-dn' : 'gy-eq'); }
function gyArrow(v){ return v > 0 ? '▲' : (v < 0 ? '▼' : '■'); }
var _gyDemo = false, _gyDemoD = null;
function gyIsDemo(){ try{ return _gyDemo || (typeof __zigDemo !== 'undefined' && !!__zigDemo); }catch(e){ return _gyDemo; } }
function gyDemoSrc(){
  if(_gyDemoD) return _gyDemoD;
  var cy = new Date().getFullYear(), DAY = 86400000, t0 = new Date(cy - 2, 0, 1, 12).getTime(), now = Date.now(), x = 2300 + Math.random() * 300, rate = 42 + Math.random() * 4;
  var series = [], t;
  for(t = t0; t <= now; t += DAY){ x *= 1 + (Math.random() - 0.46) * 0.014; rate *= 1 + (Math.random() - 0.44) * 0.003; series.push({t: t, x: x, g21: x / GL_OZ * rate * 21 / 24 * 0.99}); }
  var n = series.length, picks = [0.08, 0.35, 0.58, 0.82], pcs = [], i;
  for(i = 0; i < picks.length; i++){ var q = series[Math.floor(n * picks[i] + Math.random() * 20)] || series[n - 1], amt = Math.round((90000 + Math.random() * 160000) / 1000) * 1000; pcs.push({t: q.t, c: amt, g: amt / q.g21}); }
  var D = {gx: {}, gp: {}};
  series.forEach(function(q){
    var k = gdDayKey(q.t), cost = 0, val = 0;
    pcs.forEach(function(c){ if(c.t <= q.t){ cost += c.c; val += c.g * q.g21; } });
    D.gx[k] = Math.round(q.x * 100) / 100;
    if(cost > 0) D.gp[k] = Math.round(val - cost);
  });
  _gyDemoD = {D: D, pcs: pcs.map(function(c){ return {t: c.t, c: c.c}; })};
  return _gyDemoD;
}
function gyDemoToggle(){ _gyDemo = !_gyDemo; _gyDemoD = null; _gyYear = null; glYearRender(); }
function gyDemoRegen(){ _gyDemoD = null; glYearRender(); }
function gyToggle(){ var b = document.getElementById('gyBody'), ch = document.getElementById('gyChev'); if(!b) return; var open = b.style.display === 'none'; b.style.display = open ? '' : 'none'; if(ch) ch.textContent = open ? '▾' : '◂'; try{ localStorage.setItem(GY_OPEN_KEY, open ? '1' : '0'); }catch(e){} }
function gyPickYear(y){ _gyYear = y; glYearRender(); }
function gyPoint(lbl, val, k, sb, isEnd){
  var sub = gyDate(k) + (!isEnd && !sb ? ' · أول قراءة' : '');
  return '<div class="gy-pt"><small>' + lbl + '</small><b>' + val + '</b><i>' + sub + '</i></div>';
}
function glYearRender(){
  var box = document.getElementById('gyBody'); if(!box) return;
  try{ var op = localStorage.getItem(GY_OPEN_KEY); if(op === '0'){ box.style.display = 'none'; var ch0 = document.getElementById('gyChev'); if(ch0) ch0.textContent = '◂'; } }catch(e){}
  var dm = gyIsDemo(), src = dm ? gyDemoSrc() : null, years = gyYears(src), cy = new Date().getFullYear(), nowK = gdDayKey(Date.now()), zk = gyMode() === 'zk';
  if(_gyYear === null || years.indexOf(_gyYear) < 0){
    _gyYear = years[0]; var yi, fbY = null, okY = false;
    for(yi = 0; yi < years.length; yi++){ var qq = gyCompute(years[yi], src); if(qq.w || qq.m){ if(zk && (Date.now() - qq.lo.getTime()) < 30 * 86400000){ if(fbY === null) fbY = years[yi]; continue; } _gyYear = years[yi]; okY = true; break; } }   /* أحدث سنة فيها بيانات (وفي الزكاة: السنة اللي عدّى عليها أكتر من ٣٠ يوم، عشان ما تبقاش على يوم واحد) */
    if(!okY && fbY !== null) _gyYear = fbY;
  }
  var Y = _gyYear, r = gyCompute(Y, src), h = '', ended = r.hi.getTime() < Date.now();
  h += '<div class="gy-demo-row"><button type="button" class="gy-demo' + (dm ? ' on' : '') + '" onclick="gyDemoToggle()">🎲 ' + (dm ? 'أرقام تجريبية شغّالة — اضغط للرجوع لأرقامك' : 'أرقام عشوائية للتجربة') + '</button>' + (dm ? '<button type="button" class="gy-demo" onclick="gyDemoRegen()">🔄 أرقام جديدة</button>' : '') + '</div>';
  h += '<div class="gy-modes"><button type="button" class="gy-mode' + (zk ? ' on' : '') + '" onclick="' + (gyZkOk() ? "gyModeSet('zk')" : "showToast('حدّد موعد الزكاة الأول من صفحة زكاتي', false)") + '">🕌 بمواعيد الزكاة</button><button type="button" class="gy-mode' + (!zk ? ' on' : '') + '" onclick="gyModeSet(\'cal\')">🗓️ السنة الميلادية</button></div>';
  if(!zk) h += '<div class="gy-modes"><button type="button" class="gy-mode' + (gyZkdOn() ? ' on' : '') + '" onclick="gyZkdSet(' + (gyZkdOn() ? 'false' : 'true') + ')">🕌 خصم زكاة الذهب من الربح: ' + (gyZkdOn() ? 'شغّال ✅' : 'مقفول') + '</button></div>';
  h += '<div class="gy-years">' + years.map(function(y){ return '<button type="button" class="gy-y' + (y === Y ? ' on' : '') + '" onclick="gyPickYear(' + y + ')">' + (zk ? 'زكاة ' : '') + toArabicDigits(y) + '</button>'; }).join('') + '</div>';
  if(zk && r.zk){
    h += '<div class="gy-period"><div><small>من</small> <b>' + zkBoth(r.lo) + '</b></div><div><small>إلى</small> <b>' + zkBoth(r.hi) + '</b>' + (ended ? '' : ' <small>(لسه مخلصتش)</small>') + '</div></div>';
  }
  if(!zk){
    var pk = r.m || r.w, usedTxt = '';
    if(pk && (pk.ks !== gdDayKey(r.lo.getTime()) || pk.ke !== gdDayKey(Math.min(r.hi.getTime(), Date.now())))){ usedTxt = '<div><small>الحساب فعليًا على قراءات من</small> <b>' + gyDate(pk.ks) + '</b> <small>إلى</small> <b>' + gyDate(pk.ke) + '</b></div>'; }
    h += '<div class="gy-period"><div><small>من</small> <b>' + gFmt(r.lo) + '</b></div><div><small>إلى</small> <b>' + gFmt(r.hi) + '</b>' + ((ended || r.roll) ? '' : ' <small>(لسه مخلصتش)</small>') + '</div>' + usedTxt + '</div>';
  }
  var stName = zk ? 'بداية سنة الزكاة' : 'أول السنة', enName = zk ? 'نهاية سنة الزكاة' : 'آخر السنة';
  var yL = (zk ? 'زكاة ' : '') + toArabicDigits(Y);
  if(r.w){
    var w = r.w, endLbl = (w.ke === nowK) ? 'الآن' : (ended ? enName : 'آخر قراءة');
    h += '<div class="gy-card"><div class="gy-t"><span>🌍 الذهب العالمي <small>(دولار / أونصة)</small></span><span class="gy-pill ' + gyCls(w.d) + '">' + gyArrow(w.d) + ' ' + gyPct(w.pct) + '</span></div>'
      + '<div class="gy-row">' + gyPoint(w.sb ? stName : 'أول قراءة بالفترة', '$' + glF2(w.xs), w.ks, w.sb, false) + '<div class="gy-ar">←</div>' + gyPoint(endLbl, '$' + glF2(w.xe), w.ke, true, true) + '</div>'
      + '<div class="gy-big ' + gyCls(w.d) + '">' + (w.d > 0 ? '+' : (w.d < 0 ? '−' : '')) + '$' + glF2(Math.abs(w.d)) + ' للأونصة</div>' + (w.est ? '<div class="gy-note">⚠️ سعر بداية الفترة تقريبي (سعر تاريخي) لأن التطبيق ماكانش بيسجّل قراءات وقتها</div>' : '') + '</div>';
  } else {
    h += '<div class="gy-card gy-empty">🌍 مفيش قراءات كفاية لسعر الذهب العالمي في ' + yL + ' — بيتسجّل سعر يومي كل ما تفتح التطبيق.</div>';
  }
  if(r.m){
    var m = r.m, endL2 = (m.ke === nowK) ? 'الآن' : (ended ? enName : 'آخر قراءة');
    h += '<div class="gy-card"><div class="gy-t"><span>🪙 ذهبي أنا <small>(جنيه)</small></span><span class="gy-pill ' + gyCls(m.profit) + '">' + gyArrow(m.profit) + ' ' + gyPct(m.pct) + '</span></div>'
      + '<div class="gy-row">' + gyPoint(m.sb ? 'قيمة ذهبي ' + (zk ? 'بداية الزكاة' : 'أول السنة') : 'قيمة ذهبي أول قراءة', fmt(m.vs), m.ks, m.sb, false) + '<div class="gy-ar">←</div>' + gyPoint('قيمة ذهبي ' + endL2, fmt(m.ve), m.ke, true, true) + '</div>'
      + '<div class="gy-line"><span>🛒 مشتريات ' + (zk ? 'سنة الزكاة' : 'السنة') + '</span><b>' + fmt(m.buysY) + '</b></div>'
      + (m.sellsN > 0 ? '<div class="gy-line"><span>🏷️ بيع ذهب أثناء الفترة (' + toArabicDigits(m.sellsN) + (m.sellsN === 1 ? ' قطعة' : ' قطع') + ')</span><b class="gy-up">+' + fmt(m.sells) + '</b></div><div class="gy-note">الذهب المباع اتخصم من قيمة النهاية، ومبلغ البيع اتحسب مع الربح عشان البيع ما يظهرش كخسارة</div>' : '')
      + (m.pre > 0 ? '<div class="gy-note">منها ' + fmt(m.pre) + ' اتشتروا قبل أول قراءة (' + gyDate(m.ks) + ') فهي داخلة في قيمة البداية ومش بتتخصم تاني من الربح</div>' : '')
      + (m.zk ? '<div class="gy-line"><span>📈 الربح قبل الزكاة</span><b class="' + gyCls(m.gross) + '">' + glSigned(m.gross) + ' (' + gyPct(m.grossPct) + ')</b></div>'
        + (m.zv > 0 ? '<div class="gy-line"><span>🕌 زكاة الذهب فقط ' + toArabicDigits(Y) + '</span><b class="gy-dn">−' + fmt(m.zv) + '</b></div>'
            + (m.zvAll > m.zv + 0.5 ? '<div class="gy-note">إجمالي زكاة ' + toArabicDigits(Y) + ' = ' + fmt(m.zvAll) + ' — اللي بيتخصم من ربح الذهب نصيب الذهب بس (' + fmt(m.zv) + ')، والباقي زكاة الفلوس والبنوك خارج الحساب ده</div>' : '')
          : (m.zkKnown ? '<div class="gy-note">مفيش ذهب داخل في وعاء زكاة ' + toArabicDigits(Y) + ' (الذهب مستبعد من الزكاة) فمفيش زكاة ذهب بتتخصم</div>' : '<div class="gy-note">زكاة الذهب لسنة ' + toArabicDigits(Y) + ' مش متسجّلة لسه — افتح صفحة الزكاة عشان تتسجّل وتتخصم هنا</div>')) : '')
      + '<div class="gy-big ' + gyCls(m.profit) + '">💰 ' + (m.zk ? 'صافي ربح ' : 'ربح ') + toArabicDigits(Y) + (m.zk && m.zv > 0 ? ' بعد زكاة الذهب' : '') + (m.sb ? '' : ' (من أول قراءة)') + ': ' + glSigned(m.profit) + ' جنيه' + (m.pct !== null ? ' (' + gyPct(m.pct) + ')' : '') + '</div>'
      + '<div class="gy-note">' + (m.zk ? 'الصافي = قيمة النهاية − قيمة البداية − المشتريات بعد البداية + مبيعات الذهب − زكاة الذهب' : 'الربح = قيمة النهاية − قيمة البداية − المشتريات بعد البداية + مبيعات الذهب') + ' · النسبة من (قيمة البداية + المشتريات بعدها)' + (m.est ? '<br>⚠️ قيمة البداية تقريبية: جرامات وعيارات القطع اللي اتسجّلت قبل البداية × سعر الذهب العالمي والدولار يوم البداية (أسعار تاريخية). والنهاية والمشتريات بأرقامك الحقيقية' : (m.sb ? '' : '<br>مفيش قراءة عند بداية الفترة، فالحساب بيبدأ من أول قراءة اتسجّلت فيها')) + '</div></div>';
  } else {
    h += '<div class="gy-card gy-empty">🪙 مفيش قراءات كفاية لقيمة ذهبك في ' + yL + ' (لازم قراءتين على الأقل واتضاف ذهب).</div>';
  }
  var rows = '';
  years.forEach(function(y){ var q = gyCompute(y, src); if(!q.w && !q.m) return;
    rows += '<div class="gy-tr"><b>' + (zk ? 'زكاة ' : '') + toArabicDigits(y) + '</b><span class="' + (q.w ? gyCls(q.w.d) : '') + '">' + (q.w ? gyPct(q.w.pct) : '—') + '</span><span class="' + (q.m ? gyCls(q.m.profit) : '') + '">' + (q.m ? glSigned(q.m.profit) : '—') + '</span><span class="' + (q.m ? gyCls(q.m.profit) : '') + '">' + (q.m ? gyPct(q.m.pct) : '—') + '</span></div>'; });
  if(rows) h += '<div class="gy-card gy-tbl"><div class="gy-t"><span>📊 كل السنين</span></div><div class="gy-tr gy-th"><b>السنة</b><span>العالمي</span><span>ربحي</span><span>النسبة</span></div>' + rows + '</div>';
  h += '<div class="gy-note gy-foot">الأرقام معتمدة على قراءات التطبيق اليومية: أقرب قراءة لبداية ونهاية الفترة، فكل ما تفتح التطبيق أكتر الحساب أدق.</div>';
  box.innerHTML = h;
}
function gdValues(){
  var gx = 0, gp = null;
  try{ gx = Number((_gl && _gl.usd) || 0); }catch(e){}
  try{ var pl = goldPnl(); if(pl && pl.ok) gp = Number(pl.pnl) || 0; }catch(e){}
  return {gx: gx > 0 ? gx : null, gp: gp};
}
function gdDayKey(t){ var d = new Date(t); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
function gdSample(){
  var v = gdValues(), D = gdLoad(), now = Date.now(), k = gdDayKey(now);
  if(v.gx !== null) D.gx[k] = v.gx;
  if(v.gp !== null) D.gp[k] = v.gp;
  ['gx', 'gp'].forEach(function(c){ var ks = Object.keys(D[c]).sort(); while(ks.length > 800) delete D[c][ks.shift()]; });
  if(now - _gdSaveT > 20000){ _gdSaveT = now; try{ localStorage.setItem(GD_KEY, JSON.stringify(D)); }catch(e){} }
  return v;
}
function gdDays(c){
  var m = gdLoad()[c] || {}, ks = Object.keys(m).sort(), out = [], prev = null;
  ks.forEach(function(k){ var p = k.split('-'), v = m[k]; out.push({t: new Date(+p[0], +p[1] - 1, +p[2], 12).getTime(), d: prev === null ? 0 : v - prev, bal: v, k: 'tick'}); prev = v; });
  return out;
}
var _gdDemo = null;
function gdDemoInit(){
  var DAY = 86400000, now = Date.now(), x = 2300 + zdRand() * 200, p = -600 + zdRand() * 800, X = [], P = [], i, t;
  for(i = 400; i >= 1; i--){ x *= 1 + (zdRand() - 0.47) * 0.012; p += (zdRand() - 0.47) * 260; t = new Date(now - i * DAY); t.setHours(12, 0, 0, 0); X.push({t: t.getTime(), bal: x}); P.push({t: t.getTime(), bal: p}); }
  _gdDemo = {X: X, P: P, x: x, p: p};
}
function gdDemoDays(arr, cur){
  var out = [], prev = null;
  arr.concat([{t: Date.now(), bal: cur}]).forEach(function(g){ out.push({t: g.t, d: prev === null ? 0 : g.bal - prev, bal: g.bal, k: 'tick'}); prev = g.bal; });
  return out;
}
function gdualRender(){
  var box = document.getElementById('gdual'); if(!box) return;
  var st = zigStyleOf('gdual'), hide = false; try{ hide = (typeof mvPast === 'function' && !!mvPast()) || capIsPast(); }catch(e){}
  if(st === 'off' || hide){ box.style.display = 'none'; return; }
  box.style.display = '';
  var per = zigPeriodOf('gdual'), v;
  if(__zigDemo){ if(!_gdDemo) gdDemoInit(); _gdDemo.x *= 1 + (zdRand() - 0.5) * 0.0016; _gdDemo.p += (zdRand() - 0.5) * 40; v = {gx: _gdDemo.x, gp: _gdDemo.p}; }
  else v = gdSample();
  [['gx', 'gdXz', 'gdXc', 'gdXv', 'gdXh', v.gx, 'السعر العالمي مش متاح دلوقتي'], ['gp', 'gdPz', 'gdPc', 'gdPv', 'gdPh', v.gp, 'ضيف ذهب وسعر الذهب لازم يكون متاح']].forEach(function(r){
    var c = r[0], svg = document.getElementById(r[1]), cap = document.getElementById(r[2]), val = document.getElementById(r[3]);
    if(!svg) return;
    var days = __zigDemo ? gdDemoDays(c === 'gx' ? _gdDemo.X : _gdDemo.P, c === 'gx' ? _gdDemo.x : _gdDemo.p) : gdDays(c), cur = r[5], prevV = days.length > 1 ? days[days.length - 2].bal : null, ch = (cur !== null && prevV !== null) ? cur - prevV : 0;
    var stale = false; if(cur === null && !__zigDemo && days.length){ cur = days[days.length - 1].bal; stale = true; }
    if(val){
      if(cur === null) val.innerHTML = '<span class="gd-na">—</span>';
      else{
        var up = c === 'gx' ? ch >= 0 : cur >= 0, col = up ? GD_BLUE : GD_RED, txt = c === 'gx' ? '$' + toArabicDigits(fmt(Math.round(cur * 100) / 100)) : (cur >= 0 ? '+' : '−') + toArabicDigits(fmt(Math.round(Math.abs(cur))));
        val.innerHTML = '<span style="color:' + col + '">' + txt + '</span>' + (prevV !== null && Math.abs(ch) > 0.0001 ? ' <small style="color:' + (ch >= 0 ? GD_BLUE : GD_RED) + '">' + (ch >= 0 ? '▲' : '▼') + ' ' + toArabicDigits(fmt(Math.round(Math.abs(ch) * 100) / 100)) + '</small>' : '') + (stale ? ' <small class="gd-na">⏱ آخر قراءة</small>' : '') + (c === 'gx' ? gdMkBadge() : '');
      }
    }
    zigPaint(svg, cap, {days: days, cap: (__zigDemo ? '' : ''), style: st, period: per, card: __zigDemo ? c + 'd' : c, empty: r[6], upCol: GD_BLUE, dnCol: GD_RED, demoLive: true});
  });
}
(function(){ var f = window.glRefreshUI; if(typeof f === 'function') window.glRefreshUI = function(){ var r = f.apply(this, arguments); try{ gdualRender(); }catch(e){} return r; }; })();
function zigGroup(days, per){
  if(['week','month','quarter','half','year'].indexOf(per) < 0) return days;
  var out = [], map = {};
  var keyOf = function(dt){
    if(per === 'year') return String(dt.getFullYear());
    if(per === 'month') return dt.getFullYear() + '-' + dt.getMonth();
    if(per === 'quarter') return dt.getFullYear() + '-q' + Math.floor(dt.getMonth() / 3);
    if(per === 'half') return dt.getFullYear() + '-h' + (dt.getMonth() < 6 ? 0 : 1);
    var ws = new Date(dt.getFullYear(), dt.getMonth(), dt.getDate() - ((dt.getDay() + 1) % 7));   // الأسبوع بيبدأ السبت
    return 'w' + ws.getFullYear() + '-' + ws.getMonth() + '-' + ws.getDate();
  };
  days.forEach(function(g){ var key = keyOf(new Date(g.t)), o = map[key];
    if(!o){ o = map[key] = {t: g.t, d: 0, bal: g.bal, k: g.k}; out.push(o); }
    o.d += g.d; o.bal = g.bal; o.t = Math.max(o.t, g.t); });
  return out;
}
function zigLabel(g, per){
  var dt = new Date(g.t);
  if(per === 'live') return dt.toLocaleTimeString(dateLocale(), {hour: 'numeric', minute: '2-digit', second: '2-digit'});
  if(per === 'year') return toArabicDigits(dt.getFullYear());
  if(per === 'month') return dt.toLocaleDateString(dateLocale(), {month: 'long', year: 'numeric'});
  if(per === 'quarter') return 'الربع ' + toArabicDigits(Math.floor(dt.getMonth() / 3) + 1) + ' · ' + toArabicDigits(dt.getFullYear());
  if(per === 'half') return (dt.getMonth() < 6 ? 'النصف الأول' : 'النصف التاني') + ' · ' + toArabicDigits(dt.getFullYear());
  if(per === 'week') return 'أسبوع ' + zigDate(g.t);
  return zigDate(g.t);
}
function zigSliceOf(per){ return per === 'live' ? -60 : (per === 'day' ? -10 : ((per === 'week' || per === 'month') ? -12 : -8)); }
function zigPerLabel(per, cnt){
  if(per === 'week') return cnt === 1 ? 'الأسبوع ده' : 'آخر ' + toArabicDigits(cnt) + ' أسبوع';
  if(per === 'month') return cnt === 1 ? 'الشهر ده' : 'آخر ' + toArabicDigits(cnt) + ' شهر';
  if(per === 'quarter') return cnt === 1 ? 'الربع ده' : 'آخر ' + toArabicDigits(cnt) + ' أرباع سنة';
  if(per === 'half') return cnt === 1 ? 'النصف ده' : 'آخر ' + toArabicDigits(cnt) + ' أنصاف سنة';
  return cnt === 1 ? 'السنة دي' : (cnt === 2 ? 'آخر سنتين' : 'آخر ' + toArabicDigits(cnt) + ' سنين');
}
/* ===== الوضع اللحظي: بنسجّل قيمة المؤشر كل ٦ ثواني (للذهب مع سعر الذهب العالمي الحي) ونرسمها زي شاشات البورصة ===== */
var _zlBuf = null, _zlSaveT = 0, ZL_KEY = 'amwali_zig_live_v1';
function zlClean(b){
  /* 8477: شيل القراءات الشاذة القديمة (بعيدة أكتر من ١٫٨٪ عن وسيط جيرانها) من سعر الذهب، وكمان من الأرباح في نفس التوقيت */
  try{
    var a = b.gx; if(!a || a.length < 5) return;
    var out = [], bad = [], i, j;
    for(i = 0; i < a.length; i++){
      var w = []; for(j = Math.max(0, i - 7); j < Math.min(a.length, i + 8); j++){ if(j !== i) w.push(a[j][1]); }
      w.sort(function(p, q){ return p - q; });
      var med = w[w.length >> 1];
      if(med > 0 && Math.abs(a[i][1] - med) / med > 0.018) bad.push(a[i][0]); else out.push(a[i]);
    }
    if(!bad.length) return;
    b.gx = out;
    ['gp', 'gold', 'goldpage'].forEach(function(k){ if(b[k]) b[k] = b[k].filter(function(q){ return !bad.some(function(t){ return Math.abs(q[0] - t) <= 45000; }); }); });
    try{ localStorage.setItem(ZL_KEY, JSON.stringify(b)); }catch(e){}
  }catch(e){}
}
function zlLoad(){ if(_zlBuf) return _zlBuf; try{ _zlBuf = JSON.parse(localStorage.getItem(ZL_KEY) || '{}') || {}; }catch(e){ _zlBuf = {}; } zlClean(_zlBuf); return _zlBuf; }
var _zlPend = {};
function zigLiveSample(card, v){
  v = Number(v); if(!isFinite(v)) return;
  try{ if(/^(gold|goldpage|gx|gp)$/.test(card) && typeof _gl !== 'undefined' && _gl && _gl.usdSrc === 'تقريبي (يومي)') return; }catch(e){}
  var b = zlLoad(), a = b[card] = b[card] || [], now = Date.now(), last = a[a.length - 1];
  /* 8477: قفزة مفاجئة في سعر الذهب (أكتر من ٢٪) ما تتسجّلش إلا لما قراءة تانية قريبة منها تأكّدها */
  if(card === 'gx' && last && last[1] > 0 && Math.abs(v - last[1]) / last[1] > 0.02){
    var pd = _zlPend[card];
    if(!pd || Math.abs(v - pd[1]) / pd[1] > 0.004 || now - pd[0] > 5 * 60 * 1000){ _zlPend[card] = [now, v]; return; }
    delete _zlPend[card];
  } else if(_zlPend[card]) delete _zlPend[card];
  if(!last || last[1] !== v || now - last[0] >= 30000) a.push([now, v]);
  while(a.length && (a.length > 400 || now - a[0][0] > 86400000)) a.shift();
  if(now - _zlSaveT > 20000){ _zlSaveT = now; try{ localStorage.setItem(ZL_KEY, JSON.stringify(b)); }catch(e){} }
}
function zigLiveSeries(o){
  var base = o.days || []; if(!base.length || !o.card) return base;
  zigLiveSample(o.card, base[base.length - 1].bal);
  var tk = (zlLoad()[o.card] || []).slice(), out = [], prev = null;
  if(tk.length < 2){ var t0 = tk.length ? tk[0][0] : Date.now(), v0 = tk.length ? tk[0][1] : base[base.length - 1].bal; tk = [[t0 - 60000, v0]].concat(tk); }
  tk.forEach(function(q){ out.push({t: q[0], d: prev === null ? 0 : q[1] - prev, bal: q[1], k: 'tick'}); prev = q[1]; });
  return out;
}
function zigLiveAny(){ return ['total','money','gold','goldpage','gdual'].some(function(c){ return zigPeriodOf(c) === 'live' && zigStyleOf(c) !== 'off'; }); }
async function zigLiveLoop(){
  try{
    if(!zigLiveAny()){ if(document.visibilityState === 'visible' && goldScreenOpen()) gdualRender(); return; }
    if(document.visibilityState !== 'visible') return;
    if(['gold','goldpage','gdual'].some(function(c){ return zigPeriodOf(c) === 'live'; }) && navigator.onLine && !goldScreenOpen() && !__zigDemo) await goldTick();
  }catch(e){}
  try{ cmZigRender(); }catch(e){} try{ goldPageZigRender(); }catch(e){} try{ capZigRender(); }catch(e){} try{ gdualRender(); }catch(e){}
}
/* 8476: شكلين جداد للمؤشرات — «تريدينغ فيو» (خط ومساحة + إغلاق سابق متقطع + أسعار على اليمين + بطاقة السعر الحالي) و«إنفستينج» (شبكة + خط أزرق + سعر حالي متقطع + O/H/L/C) */
function zigTickLab(t, per){
  var dt = new Date(t);
  if(per === 'live') return dt.toLocaleTimeString(dateLocale(), {hour: 'numeric', minute: '2-digit'});
  if(per === 'year') return toArabicDigits(dt.getFullYear());
  if(per === 'month' || per === 'quarter' || per === 'half') return dt.toLocaleDateString(dateLocale(), {month: 'short', year: '2-digit'});
  return dt.toLocaleDateString(dateLocale(), {day: 'numeric', month: 'short'});
}
function zigProMarkup(kind, c){
  var days = c.days, pts = c.pts, n = c.n, per = c.per, o = c.o, mn = c.mn, mx = c.mx, rg = c.rg, uid = c.uid, tip = c.tip, svg = c.svg, up = c.up;
  var rw = 300; try{ rw = svg.getBoundingClientRect().width || 300; }catch(e){}
  var small = rw < 170, DMS = 86400000, inv = kind === 'invest';
  var MH = small ? 62 : (o.H ? o.H + 66 : 130);
  var fv = function(v){ return (v < 0 ? '−' : '') + zigAr(v); };
  var fz = Math.max(8, Math.min(13, 9.5 * 300 / Math.max(rw, 1)));
  var mxLen = Math.max(fv(mx).length, fv(mn).length);
  var axW = small ? 0 : Math.max(34, Math.min(72, mxLen * fz * 0.62 + 9));
  var mL = 3, mR = 297 - axW, plotT = small ? 6 : (inv ? 22 : 8), plotB = small ? MH - 5 : MH - 18, axY = MH - 5;
  var tt = days.map(function(g){ return g.t; }), t1 = tt[tt.length - 1], tf = tt[0];
  var gap0 = days.length > 1 ? (t1 - tf) / (days.length - 1) * 0.5 : DMS;
  gap0 = per === 'live' ? Math.max(1000, gap0) : Math.max(DMS, gap0);
  tt.unshift(tf - gap0);
  for(var ti = 1; ti < tt.length; ti++){ if(tt[ti] <= tt[ti - 1]) tt[ti] = tt[ti - 1] + 1000; }
  var T0 = tt[0], TE = tt[tt.length - 1], TR = TE + (TE - T0) * 0.05;
  var xAt = function(t){ return mL + (t - T0) / (TR - T0) * (mR - mL); };
  var lo2 = mn - rg * 0.1, hi2 = mx + rg * 0.1, yAt = function(v){ return plotB - (v - lo2) / (hi2 - lo2) * (plotB - plotT); };
  var xy = pts.map(function(v, i){ return [xAt(tt[i]), yAt(v)]; });
  var ln = xy.map(function(q, i){ return (i ? 'L' : 'M') + q[0].toFixed(1) + ' ' + q[1].toFixed(1); }).join(' ');
  var lx = xy[xy.length - 1][0], ly = xy[xy.length - 1][1], fx = xy[0][0];
  var LINE = inv ? (o.color || ((o.upCol || o.dnCol) ? c.col : '#2962c4')) : (o.color || ((o.upCol || o.dnCol) ? c.col : (up ? '#089981' : '#f23645')));
  var mk = '', K = small ? 3 : (inv ? 4 : 3), gi, tagH = fz * 1.55, tagY = [];
  var txt = function(x, y, s, anchor, ex){ return '<text x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" text-anchor="' + anchor + '" font-size="' + fz.toFixed(1) + '" ' + (ex || '') + ' style="direction:ltr;unicode-bidi:isolate">' + s + '</text>'; };
  var tag = function(y, s, fill){ tagY.push(y); return '<rect x="' + (mR + 1.5).toFixed(1) + '" y="' + (y - tagH / 2).toFixed(1) + '" width="' + (axW - 3).toFixed(1) + '" height="' + tagH.toFixed(1) + '" rx="2" fill="' + fill + '"/>' + txt(mR + axW / 2, y + fz * 0.36, s, 'middle', 'font-weight="700" fill="#fff"'); };
  mk += '<defs><linearGradient id="' + uid + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + LINE + '" stop-opacity="' + (inv ? '.26' : '.34') + '"/><stop offset="1" stop-color="' + LINE + '" stop-opacity="' + (inv ? '.04' : '0') + '"/></linearGradient></defs>';
  var yTicks = [], yi;
  for(yi = 0; yi < 4; yi++){ yTicks.push(mn + rg * yi / 3); }
  if(inv){
    yTicks.forEach(function(v){ var y = yAt(v).toFixed(1); mk += '<line x1="' + mL + '" y1="' + y + '" x2="' + mR + '" y2="' + y + '" stroke="rgba(128,128,128,.22)" stroke-width="1" vector-effect="non-scaling-stroke"/>'; });
  }
  for(gi = 0; gi < K; gi++){
    var gt = T0 + gi * (TE - T0) / (K - 1), gx = xAt(gt);
    if(inv) mk += '<line x1="' + gx.toFixed(1) + '" y1="' + plotT + '" x2="' + gx.toFixed(1) + '" y2="' + plotB + '" stroke="rgba(128,128,128,.22)" stroke-width="1" vector-effect="non-scaling-stroke"/>';
    if(!small) mk += txt(gx, axY, zigTickLab(gt, per), gi === 0 ? 'start' : (gi === K - 1 ? 'end' : 'middle'), 'font-weight="700" fill="currentColor" fill-opacity=".62"');
  }
  mk += '<line x1="' + mL + '" y1="' + plotB + '" x2="' + (small ? mR : mR + axW - 3) + '" y2="' + plotB + '" stroke="rgba(128,128,128,.34)" stroke-width="1" vector-effect="non-scaling-stroke"/>';
  mk += '<path d="' + ln + ' L' + lx.toFixed(1) + ' ' + plotB + ' L' + fx.toFixed(1) + ' ' + plotB + ' Z" fill="url(#' + uid + ')"/>';
  var pcY = yAt(pts[0]);
  if(!inv){
    mk += '<line x1="' + mL + '" y1="' + pcY.toFixed(1) + '" x2="' + mR + '" y2="' + pcY.toFixed(1) + '" stroke="rgba(120,120,130,.9)" stroke-width="1.2" stroke-dasharray="1.2 3" stroke-linecap="round" vector-effect="non-scaling-stroke"/>';
  }
  mk += '<path class="cm-zl" pathLength="1" d="' + ln + '" fill="none" stroke="' + LINE + '" stroke-width="' + (inv ? '1.6' : '1.9') + '" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/>';
  if(inv){
    mk += '<line x1="' + mL + '" y1="' + ly.toFixed(1) + '" x2="' + mR + '" y2="' + ly.toFixed(1) + '" stroke="#222" stroke-opacity=".85" stroke-width="1.1" stroke-dasharray="3 2.4" vector-effect="non-scaling-stroke"/>';
  }
  days.forEach(function(g, i){ mk += '<circle cx="' + xy[i + 1][0].toFixed(1) + '" cy="' + xy[i + 1][1].toFixed(1) + '" r="6" fill="rgba(0,0,0,0)" stroke="none">' + tip(g) + '</circle>'; });
  mk += '<circle class="mk-pulse" cx="' + lx.toFixed(1) + '" cy="' + ly.toFixed(1) + '" r="3.4" fill="' + LINE + '" fill-opacity=".45"/>';
  mk += '<circle cx="' + lx.toFixed(1) + '" cy="' + ly.toFixed(1) + '" r="' + (inv ? '2.6' : '3') + '" fill="' + LINE + '" stroke="#fff" stroke-width="1" vector-effect="non-scaling-stroke">' + tip(days[days.length - 1]) + '</circle>';
  if(!small){
    var lastV = pts[n - 1];
    if(inv){
      mk += tag(ly, fv(lastV), '#1f2328');
    } else {
      mk += tag(pcY, fv(pts[0]), '#7d7f86');
      if(Math.abs(pcY - ly) > tagH * 0.9) mk += tag(ly, fv(lastV), LINE); else mk += tag(ly, fv(lastV), LINE);
      var lbl = (per === 'live' || per === 'day') ? 'الإغلاق السابق' : 'بداية الفترة', lw = lbl.length * fz * 0.5 + 12;
      mk += '<rect x="' + (mR - lw - 4).toFixed(1) + '" y="' + (pcY - tagH / 2).toFixed(1) + '" width="' + lw.toFixed(1) + '" height="' + tagH.toFixed(1) + '" rx="2" fill="#7d7f86"/><text x="' + (mR - 4 - lw / 2).toFixed(1) + '" y="' + (pcY + fz * 0.36).toFixed(1) + '" text-anchor="middle" font-size="' + fz.toFixed(1) + '" font-weight="700" fill="#fff">' + lbl + '</text>';
    }
    yTicks.forEach(function(v){
      var y = yAt(v), clash = tagY.some(function(ty){ return Math.abs(ty - y) < tagH * 0.95; });
      if(!clash) mk += txt(mR + axW - 3, y + fz * 0.36, fv(v), 'end', 'fill="currentColor" fill-opacity=".66"');
    });
    if(inv){
      var chg = pts[n - 1] - pts[0], pcv = pts[0] ? chg / Math.abs(pts[0]) * 100 : null, cc = chg >= 0 ? '#0f9d78' : '#d6336c';
      var chTxt = (chg >= 0 ? '+' : '−') + zigAr(chg) + (pcv !== null ? ' (' + (chg >= 0 ? '+' : '−') + toArabicDigits(Math.abs(pcv).toFixed(2)) + '%)' : '');
      var hd = mxLen <= 6 ? 'O <tspan font-weight="700">' + fv(pts[0]) + '</tspan>  H <tspan font-weight="700">' + fv(mx) + '</tspan>  L <tspan font-weight="700">' + fv(mn) + '</tspan>  C <tspan font-weight="700">' + fv(pts[n - 1]) + '</tspan>  ' : '';
      mk += txt(mL + 2, 13, hd + '<tspan font-weight="700" fill="' + cc + '">' + chTxt + '</tspan>', 'start', 'fill="currentColor" fill-opacity=".85"');
    }
  }
  svg.setAttribute('viewBox', '0 0 300 ' + MH);
  return mk;
}
function zigPaint(svg, cap, o){
  if(!svg) return;
  var per = o.period || 'day'; if(__zigDemo && per === 'live' && !o.demoLive) per = 'day';
  var all = per === 'live' ? zigLiveSeries(o) : zigGroup(o.days || [], per), days = all.slice(zigSliceOf(per)), W = 300, H = o.style === 'dual' ? Math.max(o.H || 0, 92) : ((o.H && o.style !== 'gauge') ? o.H : 56), P = 7;
  if(cap) cap.style.display = '';
  svg.style.display = '';
  svg.setAttribute('viewBox', '0 0 300 ' + H);
  if(!days.length){
    svg.innerHTML = '<line x1="6" y1="' + H / 2 + '" x2="294" y2="' + H / 2 + '" stroke="rgba(128,128,128,.55)" stroke-width="2" stroke-dasharray="5 6" stroke-linecap="round" vector-effect="non-scaling-stroke"/>';
    if(cap) cap.innerHTML = '<span class="cz-mut">' + (o.empty || '') + '</span>';
    return;
  }
  var pts = [days[0].bal - days[0].d].concat(days.map(function(g){ return g.bal; }));
  var mn = Math.min.apply(null, pts), mx = Math.max.apply(null, pts), rg = (mx - mn) || 1, n = pts.length;
  var xs = pts.map(function(v, i){ return P + i * (W - 2 * P) / (n - 1); });
  var ys = pts.map(function(v){ return H - P - ((v - mn) / rg) * (H - 2 * P); });
  var up = o.tone ? o.tone === 'up' : pts[n - 1] >= pts[0], col = up ? '#0f9d78' : '#d6336c', uid = 'zg' + Math.floor(Math.random() * 1e6), sty = o.style || 'smooth';
  var DG = '#0f9d78', DR = '#d6336c'; if(o.color){ col = o.color; DG = o.color; DR = o.color; }
  if(o.upCol || o.dnCol){ DG = o.upCol || DG; DR = o.dnCol || DR; col = up ? DG : DR; }   // 8326: لونين: زيادة / نزول
  // الكابشن: لو الفترة شهري/سنوي بنحسب التغيير من نفس الرسم
  var capHtml = o.cap || '';
  if(per !== 'day' && per !== 'live'){
    var chg = pts[n - 1] - pts[0], pcv = pts[0] > 0 ? Math.round(chg / pts[0] * 100) : null, cnt = days.length;
    var lab = zigPerLabel(per, cnt);
    var chS = Math.abs(chg) < 0.5 ? '<span class="cz-mut">➖ من غير تغيير — ' + lab + '</span>' :
      '<span class="cz-ch ' + (chg > 0 ? 'up' : 'dn') + '"><bdi>' + (chg > 0 ? '▲ ' : '▼ ') + zigAr(chg) + '</bdi>' + (pcv !== null ? ' <bdi>(' + toArabicDigits(Math.abs(pcv)) + '٪)</bdi>' : '') + '</span><span class="cz-mut"> ' + lab + '</span>';
    var lasts = (String(o.cap || '').match(/<span class="cz-last">.*?<\/span>/g) || []).filter(function(x){ return x.indexOf('آخر ٣٠ يوم') < 0; });
    capHtml = chS + (o.keep || '') + lasts.join('');
  }
  var tip = function(g){ return '<title>' + zigLabel(g, per) + ' · ' + (o.spend ? 'إنفاق ' : (g.d >= 0 ? '+' : '−')) + zigAr(g.d) + ' · ' + (o.spend ? 'الإجمالي ' : '') + zigAr(g.bal) + '</title>'; };
  var done = function(inner){ svg.innerHTML = inner; svg.setAttribute('data-up', up ? '1' : '0'); svg.classList.toggle('zig-live', per === 'live'); if(cap) cap.innerHTML = (__zigDemo ? '<span class="cz-demo">🎲 أرقام تجريبية</span>' : '') + (per === 'live' ? '<span class="cz-live">● لحظي</span>' : '') + capHtml; };
  var base = H - P;
  if(sty === 'market'){
    /* شكل بورصة (زي مؤشرات CNBC): خط + تدرّج + خط مرجعي متقطع + شبكة ومحور تواريخ + نقطة حيّة. النقاط الحقيقية ثابتة، والتعرّج الخفيف بينها للشكل بس */
    var rw = 300; try{ rw = svg.getBoundingClientRect().width || 300; }catch(e){}
    var small = rw < 170, MH = small ? 62 : (o.H ? o.H + 46 : 100), plotT = 6, plotB = small ? MH - 4 : MH - 20, axY = MH - 5, mL = 3, mR = 297;
    var fz = Math.max(8, Math.min(13, 9.5 * 300 / Math.max(rw, 1))), DMS = 86400000;
    var tt = days.map(function(g){ return g.t; }), t1 = tt[tt.length - 1], tf = tt[0];
    var gap0 = days.length > 1 ? Math.max(DMS, (t1 - tf) / (days.length - 1) * 0.5) : DMS;
    tt.unshift(tf - gap0);
    for(var ti = 1; ti < tt.length; ti++){ if(tt[ti] <= tt[ti - 1]) tt[ti] = tt[ti - 1] + 1000; }
    var T0 = tt[0], TE = tt[tt.length - 1], TR = TE + Math.max(TE - T0, DMS) * 0.3;
    var xAt = function(t){ return mL + (t - T0) / (TR - T0) * (mR - mL); };
    var lo2 = mn - rg * 0.14, hi2 = mx + rg * 0.14, yAt = function(v){ return plotB - (v - lo2) / (hi2 - lo2) * (plotB - plotT); };
    var sd = (Math.floor(TE / 1000) + n * 7919) % 2147483646 + 1;
    var rnd = function(){ sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
    var xy = [[xAt(tt[0]), yAt(pts[0])]];
    for(var si = 0; si < n - 1; si++){
      var xa = xAt(tt[si]), xb = xAt(tt[si + 1]), m = Math.max(3, Math.min(40, Math.round((xb - xa) / 3))), w = [0], bmax = 0, bb = [], k;
      for(k = 1; k <= m; k++) w.push(w[k - 1] + (rnd() - 0.5));
      for(k = 0; k <= m; k++){ var bv = w[k] - (k / m) * w[m]; bb.push(bv); if(Math.abs(bv) > bmax) bmax = Math.abs(bv); }
      var amp = bmax > 0 ? rg * 0.06 * (0.55 + rnd() * 0.45) / bmax : 0;
      for(k = 1; k <= m; k++){
        var vv = pts[si] + (pts[si + 1] - pts[si]) * k / m + (k === m ? 0 : bb[k] * amp);
        xy.push([xa + (xb - xa) * k / m, yAt(vv)]);
      }
    }
    var ln = xy.map(function(q, i){ return (i ? 'L' : 'M') + q[0].toFixed(1) + ' ' + q[1].toFixed(1); }).join(' ');
    var lx = xy[xy.length - 1][0], ly = xy[xy.length - 1][1], fx = xy[0][0];
    var LINE = o.color || (o.upCol ? col : '#3f80c6'), DOT = o.color || (o.upCol ? col : '#12b3d6'), K = small ? 3 : 5, mk = '';
    var tl = function(t){ var dt = new Date(t); if(per === 'live') return dt.toLocaleTimeString(dateLocale(), {hour: 'numeric', minute: '2-digit'}); if(per === 'year') return toArabicDigits(dt.getFullYear()); if(per === 'month' || per === 'quarter' || per === 'half') return dt.toLocaleDateString(dateLocale(), {month: 'short', year: '2-digit'}); return dt.toLocaleDateString(dateLocale(), {day: 'numeric', month: 'short'}); };
    var prevLab = null, gi;
    for(gi = 0; gi < K; gi++){
      var gt = T0 + gi * (TR - T0) / (K - 1), gx = xAt(gt);
      mk += '<line x1="' + gx.toFixed(1) + '" y1="' + plotT + '" x2="' + gx.toFixed(1) + '" y2="' + (plotB + (small ? 0 : 4)) + '" stroke="rgba(128,128,128,.24)" stroke-width="1" vector-effect="non-scaling-stroke"/>';
      if(!small){
        var lab = tl(gt);
        if(lab !== prevLab){ mk += '<text x="' + gx.toFixed(1) + '" y="' + axY + '" text-anchor="' + (gi === 0 ? 'start' : (gi === K - 1 ? 'end' : 'middle')) + '" font-size="' + fz.toFixed(1) + '" font-weight="700" fill="currentColor" fill-opacity=".62" style="direction:ltr;unicode-bidi:isolate">' + lab + '</text>'; }
        prevLab = lab;
      }
    }
    mk += '<line x1="' + mL + '" y1="' + plotB + '" x2="' + mR + '" y2="' + plotB + '" stroke="rgba(128,128,128,.34)" stroke-width="1" vector-effect="non-scaling-stroke"/>';
    mk += '<line x1="' + mL + '" y1="' + yAt(pts[0]).toFixed(1) + '" x2="' + mR + '" y2="' + yAt(pts[0]).toFixed(1) + '" stroke="rgba(120,120,130,.85)" stroke-width="1.1" stroke-dasharray="3 3" vector-effect="non-scaling-stroke"/>';
    mk += '<defs><linearGradient id="' + uid + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + LINE + '" stop-opacity=".62"/><stop offset="1" stop-color="' + LINE + '" stop-opacity=".03"/></linearGradient></defs>';
    mk += '<path d="' + ln + ' L' + lx.toFixed(1) + ' ' + plotB + ' L' + fx.toFixed(1) + ' ' + plotB + ' Z" fill="url(#' + uid + ')"/>';
    mk += '<path class="cm-zl" pathLength="1" d="' + ln + '" fill="none" stroke="' + LINE + '" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/>';
    days.forEach(function(g, i){ mk += '<circle cx="' + xAt(tt[i + 1]).toFixed(1) + '" cy="' + yAt(pts[i + 1]).toFixed(1) + '" r="6" fill="rgba(0,0,0,0)" stroke="none">' + tip(g) + '</circle>'; });
    mk += '<circle class="mk-pulse" cx="' + lx.toFixed(1) + '" cy="' + ly.toFixed(1) + '" r="3.4" fill="' + DOT + '" fill-opacity=".45"/>';
    mk += '<circle cx="' + lx.toFixed(1) + '" cy="' + ly.toFixed(1) + '" r="3" fill="' + DOT + '" stroke="#fff" stroke-width="1" vector-effect="non-scaling-stroke">' + tip(days[days.length - 1]) + '</circle>';
    svg.setAttribute('viewBox', '0 0 300 ' + MH);
    return done(mk);
  }
  if(sty === 'tview' || sty === 'invest'){ return done(zigProMarkup(sty, {svg: svg, days: days, pts: pts, mn: mn, mx: mx, rg: rg, n: n, per: per, o: o, up: up, col: col, uid: uid, tip: tip})); }
  if(sty === 'dual'){
    /* 8328: مؤشر مزدوج — فوق: خط القيمة (كل جزء أزرق لو زاد وأحمر لو نزل) · تحت: أعمدة التغيّر في كل فترة (أزرق فوق الخط / أحمر تحته) */
    var UPc = o.upCol || '#2f6fed', DNc = o.dnCol || '#e03131', topB = Math.round(H * 0.56), botT = Math.round(H * 0.68), botB = H - P, midY = (botT + botB) / 2;
    var yT = pts.map(function(v){ return P + (1 - (v - mn) / rg) * (topB - P); });
    var mxd = Math.max.apply(null, days.map(function(g){ return Math.abs(g.d); })) || 1, segs = '', full = 'M' + xs[0].toFixed(1) + ' ' + yT[0].toFixed(1), k2, cx2;
    for(k2 = 1; k2 < n; k2++){
      cx2 = (xs[k2 - 1] + xs[k2]) / 2;
      var seg = ' C' + cx2.toFixed(1) + ' ' + yT[k2 - 1].toFixed(1) + ' ' + cx2.toFixed(1) + ' ' + yT[k2].toFixed(1) + ' ' + xs[k2].toFixed(1) + ' ' + yT[k2].toFixed(1);
      full += seg;
      segs += '<path class="cm-zl" pathLength="1" d="M' + xs[k2 - 1].toFixed(1) + ' ' + yT[k2 - 1].toFixed(1) + seg + '" fill="none" stroke="' + (pts[k2] >= pts[k2 - 1] ? UPc : DNc) + '" stroke-width="3" stroke-linecap="round" vector-effect="non-scaling-stroke"/>';
    }
    var lastC = pts[n - 1] >= pts[0] ? UPc : DNc, bwd = Math.min(16, (W - 2 * P) / days.length * 0.6), brs = '';
    days.forEach(function(g, i){ var x = xs[i + 1], h = Math.max(1.5, Math.abs(g.d) / mxd * (botB - botT) / 2); brs += '<rect class="cm-bar" style="animation-delay:' + (i * 40) + 'ms" x="' + (x - bwd / 2).toFixed(1) + '" y="' + (g.d >= 0 ? midY - h : midY).toFixed(1) + '" width="' + bwd.toFixed(1) + '" height="' + h.toFixed(1) + '" rx="2.5" fill="' + (g.d >= 0 ? UPc : DNc) + '" fill-opacity="' + (i === days.length - 1 ? 1 : 0.8) + '">' + tip(g) + '</rect>'; });
    var lx = xs[n - 1], ly = yT[n - 1];
    return done('<defs><linearGradient id="' + uid + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + lastC + '" stop-opacity=".32"/><stop offset="1" stop-color="' + lastC + '" stop-opacity="0"/></linearGradient></defs>'
      + '<path d="' + full + ' L' + xs[n - 1].toFixed(1) + ' ' + topB + ' L' + xs[0].toFixed(1) + ' ' + topB + ' Z" fill="url(#' + uid + ')"/>'
      + '<line x1="' + P + '" x2="' + (W - P) + '" y1="' + ((topB + botT) / 2).toFixed(1) + '" y2="' + ((topB + botT) / 2).toFixed(1) + '" stroke="rgba(128,128,128,.35)" stroke-width="1" stroke-dasharray="3 4" vector-effect="non-scaling-stroke"/>'
      + '<line x1="' + P + '" x2="' + (W - P) + '" y1="' + midY.toFixed(1) + '" y2="' + midY.toFixed(1) + '" stroke="rgba(128,128,128,.5)" stroke-width="1" vector-effect="non-scaling-stroke"/>'
      + segs + brs
      + '<circle cx="' + lx.toFixed(1) + '" cy="' + ly.toFixed(1) + '" r="4" fill="' + lastC + '" opacity=".35"><animate attributeName="r" values="4;10;4" dur="1.8s" repeatCount="indefinite"/><animate attributeName="opacity" values=".45;0;.45" dur="1.8s" repeatCount="indefinite"/></circle>'
      + '<circle cx="' + lx.toFixed(1) + '" cy="' + ly.toFixed(1) + '" r="3.8" fill="' + lastC + '" stroke="#fff" stroke-width="1.6" vector-effect="non-scaling-stroke">' + tip(days[days.length - 1]) + '</circle>');
  }
  if(sty === 'bars'){
    var bw = Math.min(22, (W - 2 * P) / days.length * 0.62), bars = '', lo = mn >= 0 ? mn - ((mx - mn) || mx || 1) * 0.45 : mn, rg2 = (mx - lo) || 1;
    days.forEach(function(g, i){ var x = P + (days.length === 1 ? (W - 2 * P) / 2 : i * (W - 2 * P) / (days.length - 1)), h = Math.max(4, ((g.bal - lo) / rg2) * (H - 2 * P));
      bars += '<rect class="cm-bar" style="animation-delay:' + (i * 50) + 'ms" x="' + (x - bw / 2).toFixed(1) + '" y="' + (base - h).toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + h.toFixed(1) + '" rx="3" fill="' + ((o.tone ? (o.tone === 'up' ? DG : DR) : (g.d >= 0 ? DG : DR))) + '" fill-opacity="' + (i === days.length - 1 ? 1 : 0.78) + '">' + tip(g) + '</rect>'; });
    return done(bars);
  }
  if(sty === 'lollipop' || sty === 'dots'){
    var lp = '<line x1="' + P + '" y1="' + base + '" x2="' + (W - P) + '" y2="' + base + '" stroke="rgba(128,128,128,.35)" stroke-width="1.5" stroke-dasharray="3 5" vector-effect="non-scaling-stroke"/>';
    days.forEach(function(g, i){ var x = xs[i + 1], y = ys[i + 1], c = (o.tone ? (o.tone === 'up' ? DG : DR) : (g.d >= 0 ? DG : DR));
      if(sty === 'lollipop') lp += '<line class="cm-bar" style="animation-delay:' + (i * 50) + 'ms" x1="' + x.toFixed(1) + '" y1="' + base + '" x2="' + x.toFixed(1) + '" y2="' + y.toFixed(1) + '" stroke="' + c + '" stroke-width="2.6" stroke-linecap="round" vector-effect="non-scaling-stroke" stroke-opacity=".75"/>';
      lp += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + (sty === 'dots' ? (i === days.length - 1 ? 6 : 5) : (i === days.length - 1 ? 5.5 : 4.6)) + '" fill="' + c + '" stroke="#fff" stroke-width="2" vector-effect="non-scaling-stroke">' + tip(g) + '</circle>'; });
    return done(lp);
  }
  if(sty === 'gauge'){
    var ch2 = pts[n - 1] - pts[0], pc2 = pts[0] > 0 ? ch2 / pts[0] * 100 : null, c2 = ch2 >= 0 ? DG : DR;
    if(typeof o.gaugePct === 'number'){ pc2 = o.gaugePct; ch2 = o.gaugePct; } if(o.tone) c2 = o.tone === 'up' ? DG : DR;
    var frac = pc2 === null ? (ch2 === 0 ? 0 : 1) : Math.min(1, Math.abs(pc2) / 100), cx = 150, cy = 50, r = 40;
    var pa = function(a){ return (cx + r * Math.cos(a)).toFixed(1) + ' ' + (cy - r * Math.sin(a)).toFixed(1); };
    var g2 = '<path d="M' + pa(Math.PI) + ' A' + r + ' ' + r + ' 0 0 1 ' + pa(0) + '" fill="none" stroke="rgba(128,128,128,.28)" stroke-width="9" stroke-linecap="round"/>';
    if(frac > 0.004) g2 += '<path class="cm-zl" pathLength="1" d="M' + pa(Math.PI) + ' A' + r + ' ' + r + ' 0 0 1 ' + pa(Math.PI - frac * Math.PI) + '" fill="none" stroke="' + c2 + '" stroke-width="9" stroke-linecap="round"/>';
    var txt = (ch2 > 0 ? '▲ ' : (ch2 < 0 ? '▼ ' : '')) + (pc2 === null ? '' : toArabicDigits(Math.round(Math.abs(pc2))) + '٪');
    g2 += '<text x="150" y="47" text-anchor="middle" font-size="16" font-weight="900" fill="' + c2 + '" style="direction:ltr;unicode-bidi:isolate">' + (txt || '—') + '</text>';
    return done(g2);
  }
  var d = xs.map(function(x, i){ return (i ? 'L' : 'M') + x.toFixed(1) + ' ' + ys[i].toFixed(1); }).join(' ');
  if(sty === 'smooth' || sty === 'area'){ d = 'M' + xs[0].toFixed(1) + ' ' + ys[0].toFixed(1); for(var r2 = 1; r2 < n; r2++){ var mx2 = (xs[r2 - 1] + xs[r2]) / 2; d += ' C' + mx2.toFixed(1) + ' ' + ys[r2 - 1].toFixed(1) + ' ' + mx2.toFixed(1) + ' ' + ys[r2].toFixed(1) + ' ' + xs[r2].toFixed(1) + ' ' + ys[r2].toFixed(1); } }
  if(sty === 'step'){ d = 'M' + xs[0].toFixed(1) + ' ' + ys[0].toFixed(1); for(var q = 1; q < n; q++){ d += ' L' + xs[q].toFixed(1) + ' ' + ys[q - 1].toFixed(1) + ' L' + xs[q].toFixed(1) + ' ' + ys[q].toFixed(1); } }
  var area = sty === 'area', dots = days.map(function(g, i){ var c = (o.tone ? (o.tone === 'up' ? DG : DR) : (g.d >= 0 ? DG : DR)), last = i === days.length - 1;
    if(area && !last) return '';
    return '<circle cx="' + xs[i + 1].toFixed(1) + '" cy="' + ys[i + 1].toFixed(1) + '" r="' + (last ? 5 : 3.6) + '" fill="#fff" stroke="' + c + '" stroke-width="2.4" vector-effect="non-scaling-stroke">' + tip(g) + '</circle>'; }).join('');
  return done('<defs><linearGradient id="' + uid + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + col + '" stop-opacity="' + (area ? '.55' : '.26') + '"/><stop offset="1" stop-color="' + col + '" stop-opacity="0"/></linearGradient></defs>' +
    '<path d="' + d + ' L' + xs[n - 1].toFixed(1) + ' ' + H + ' L' + xs[0].toFixed(1) + ' ' + H + ' Z" fill="url(#' + uid + ')"/>' +
    '<path class="cm-zl" pathLength="1" d="' + d + '" fill="none" stroke="' + col + '" stroke-width="' + (area ? 2 : 3) + '" stroke-linejoin="' + (sty === 'step' ? 'miter' : 'round') + '" stroke-linecap="' + (sty === 'step' ? 'square' : 'round') + '" vector-effect="non-scaling-stroke"/>' + dots);
}
function zigHide(svg, cap){ if(svg){ svg.innerHTML = ''; svg.style.display = 'none'; } if(cap){ cap.innerHTML = ''; cap.style.display = 'none'; } }
function zigMoneyCap(tl){
  var c30 = tl.change30, pc = tl.before > 0 ? Math.round(c30 / tl.before * 100) : null, h = '';
  if(Math.abs(c30) < 0.5) h = '<span class="cz-mut">➖ من غير تغيير في آخر ٣٠ يوم</span>';
  else h = '<span class="cz-ch ' + (c30 > 0 ? 'up' : 'dn') + '"><bdi>' + (c30 > 0 ? '▲ ' : '▼ ') + zigAr(c30) + '</bdi>' + (pc !== null ? ' <bdi>(' + toArabicDigits(Math.abs(pc)) + '٪)</bdi>' : '') + '</span><span class="cz-mut"> آخر ٣٠ يوم</span>';
  if(tl.last){ var L = tl.last, nm = L.k === 'dep' ? '💰 إيداع' : (L.k === 'out' ? '💸 صرف' : '➕ إضافة');
    h += '<span class="cz-last">آخر حركة: ' + nm + ' <bdi>' + zigAr(L.d) + '</bdi> <bdi>·</bdi> <bdi>' + zigDate(L.t) + '</bdi></span>'; }
  return h;
}
function zigGoldProfit(m){
  if(m.ok) return '<span class="cz-ch ' + (m.pnl >= 0 ? 'up' : 'dn') + '"><bdi>' + (m.pnl >= 0 ? '▲ ' : '▼ ') + zigAr(m.pnl) + '</bdi> <bdi>(' + toArabicDigits(Math.round(Math.abs(m.pct))) + '٪)</bdi></span><span class="cz-mut"> ' + (m.pnl >= 0 ? 'ربح' : 'خسارة') + ' عن سعر الشراء</span>';
  return '<span class="cz-mut">سعر الذهب الحالي مش متاح — الرسم بسعر الشراء</span>';
}
function zigGoldCap(m){
  var h = zigGoldProfit(m);
  if(m.g30 > 0) h += '<span class="cz-last">آخر ٣٠ يوم: اشتريت <bdi>' + toArabicDigits(Math.round(m.g30 * 100) / 100) + ' جم</bdi></span>';
  if(m.last) h += '<span class="cz-last">آخر شراء: 🪙 <bdi>' + toArabicDigits(Math.round(m.last.g * 100) / 100) + ' جم</bdi>' + (m.last.kar ? ' عيار <bdi>' + toArabicDigits(m.last.kar) + '</bdi>' : '') + ' <bdi>·</bdi> <bdi>' + zigDate(m.last.t) + '</bdi></span>';
  return h;
}
function goldTimeline(){
  var DAY = 86400000, now = Date.now(), pcs = goldPieces().map(function(x){ return {t: opsMs(x.date) || 0, g: Number(x.grams) || 0, c: cgInt(x.amount), k: x.karat}; })
    .filter(function(q){ return q.t && q.t <= now + DAY; }).sort(function(a, b){ return a.t - b.t; });
  var days = [], map = {}, cost = 0, g30 = 0, last = null, grams = 0;
  pcs.forEach(function(q){ var dt = new Date(q.t), key = dt.getFullYear() + '-' + dt.getMonth() + '-' + dt.getDate();
    if(!map[key]){ map[key] = {t: q.t, d: 0, k: 'buy'}; days.push(map[key]); } map[key].d += q.c; map[key].t = Math.max(map[key].t, q.t);
    grams += q.g; if(q.t >= now - 30 * DAY) g30 += q.g; last = {t: q.t, g: q.g, kar: q.k}; });
  days.forEach(function(g){ cost += g.d; g.bal = cost; });
  var pl = goldPnl();
  if(pl.ok && days.length){ days.push({t: now, d: pl.now - cost, bal: pl.now, k: 'mkt'}); }
  return {days: days, ok: pl.ok && days.length > 0, pnl: pl.pnl, pct: pl.pct, g30: g30, grams: grams, last: last};
}
function cmZigRender(){
  var svg = document.getElementById('cmZig'), cap = document.getElementById('cmZigCap'); if(!svg) return;
  var tl;
  if(__zigDemo){ tl = zigDemoData().money; }
  else{
    var hide = false; try{ hide = !!cmPastView() || capIsPast(); }catch(e){}
    if(hide){ zigHide(svg, cap); return; }
    tl = cmTimeline(cmSrcTotals().money);
  }
  if(zigStyleOf('total') === 'off'){ zigHide(svg, cap); return; }
  zigPaint(svg, cap, {days: tl.days, cap: zigMoneyCap(tl), empty: 'ضيف إيداعات أو مصروفات وهيظهر المؤشر هنا', style: zigStyleOf('total'), period: zigPeriodOf('total'), card: 'total'});
}
function goldPageZigRender(){
  try{ gdualRender(); }catch(e){}   // 8328: المؤشر المزدوج يترسم فورًا مع كل رسم لصفحة الذهب
  var svg = document.getElementById('glZig'), cap = document.getElementById('glZigCap'); if(!svg) return;
  var gm, hide = false; try{ hide = (typeof mvPast === 'function' && !!mvPast()) || capIsPast(); }catch(e){}
  if((hide && !__zigDemo) || zigStyleOf('goldpage') === 'off'){ zigHide(svg, cap); return; }
  if(__zigDemo) gm = zigDemoData().gold; else { try{ gm = goldTimeline(); }catch(e){ gm = {days: [], ok: false, g30: 0}; } }
  zigPaint(svg, cap, {days: gm.days, cap: zigGoldCap(gm), empty: 'مفيش مشتريات ذهب لسه', style: zigStyleOf('goldpage'), period: zigPeriodOf('goldpage'), card: 'goldpage', keep: zigGoldProfit(gm)});
}
function capZigRender(){
  var ms = document.getElementById('capMoneyZig'), mc = document.getElementById('capMoneyZigCap'), gs = document.getElementById('capGoldZig'), gc = document.getElementById('capGoldZigCap');
  if(!ms && !gs) return;
  var past = false; try{ past = capIsPast(); }catch(e){}
  if(past && !__zigDemo){ zigHide(ms, mc); zigHide(gs, gc); return; }
  var tl, gm;
  if(__zigDemo){ var dd = zigDemoData(); tl = dd.money; gm = dd.gold; }
  else{ try{ tl = cmTimeline(capTotals().money); }catch(e){ tl = {days: [], change30: 0, before: 0, last: null}; } try{ gm = goldTimeline(); }catch(e){ gm = {days: [], ok: false, g30: 0}; } }
  if(zigStyleOf('money') === 'off') zigHide(ms, mc); else
  zigPaint(ms, mc, {days: tl.days, cap: zigMoneyCap(tl), empty: 'مفيش حركات لسه', style: zigStyleOf('money'), period: zigPeriodOf('money'), card: 'money'});
  if(zigStyleOf('gold') === 'off') zigHide(gs, gc); else
  zigPaint(gs, gc, {days: gm.days, cap: zigGoldCap(gm), empty: 'مفيش مشتريات ذهب لسه', style: zigStyleOf('gold'), period: zigPeriodOf('gold'), card: 'gold', keep: zigGoldProfit(gm)});
}
function renderCapMoney(){
  ensureGrpColors(); mvBarRender();
  const t = cmSrcTotals(), box = document.getElementById('cmList'), pastV = cmPastView();
  document.getElementById('cmTotal').textContent = fmt(t.money);
  try{ cmZigRender(); cmTotalFit(); setTimeout(cmTotalFit,80); }catch(e){}
  document.getElementById('cmCash').textContent = fmt(t.cash);
  document.getElementById('cmBank').textContent = fmt(t.bank);
  document.getElementById('cmPen').textContent = fmt(t.penMonthly !== undefined ? t.penMonthly : t.pension);   // قيمة المعاش الشهرية كاملة (مش اللي لسه ما اتحوّلش)
  try{
    const se = document.getElementById('cmPenSub'), s2 = document.getElementById('cmPenSub2'); let l1 = '', l2 = '', ok = false;
    if(!pastV){ const pi = penBoxInfo(); if(pi){ document.getElementById('cmPen').textContent = fmt(pi.value); l1 = pi.status; ok = pi.ok; if(pi.ok) l2 = '⏳ انتظر الشهر القادم'; } }
    if(se){ se.textContent = l1; se.style.display = l1 ? 'block' : 'none'; se.style.color = ok ? '#0a7a4f' : '#8a5a00'; }
    if(s2){ s2.textContent = l2; s2.style.display = l2 ? 'block' : 'none'; }
  }catch(e){}
  document.getElementById('cmChipPen').classList.toggle('on', _cmFilter === 'pension');
  document.getElementById('cmChipAll').classList.toggle('on', !_cmFilter);
  document.getElementById('cmChipCash').classList.toggle('on', _cmFilter === 'cash');
  document.getElementById('cmChipBank').classList.toggle('on', _cmFilter === 'bank');
  { const inBank = _cmFilter === 'bank' || (_cmFormOpen && _cmSub === 'bank'), gr = document.getElementById('cmGrpRow'), ar = document.getElementById('cmAccRow'); if(gr) gr.style.display = inBank ? 'none' : ''; if(ar) ar.style.display = inBank ? '' : 'none'; }
  try{ const mo = pastV ? [] : capList().filter(x=> capCatOf(x) === 'money'); document.getElementById('cmChipBank').classList.toggle('due-soon', mo.some(x=> capSubOf(x) === 'bank' && (dueSoonOf(x) || certAlertOf(x)))); document.getElementById('cmChipPen').classList.toggle('due-soon', mo.some(x=> capSubOf(x) === 'pension' && dueSoonOf(x))); }catch(e){}
  const srcL = cmSrcList(), arr = sortDescByDate(srcL.filter(x=> capCatOf(x) === 'money' && (!_cmFilter || capSubOf(x) === _cmFilter)));
  const mcBase = srcL.filter(x=> capCatOf(x) === 'money' && capSubOf(x) !== 'pension').reduce((t,x)=> t + (Number(x.amount) || 0), 0);
  box.innerHTML = arr.length ? '' : '<div class="mc-empty">' + (pastV ? (mvPast() ? 'مفيش بنود أموال في الشهر ده' : 'مفيش بنود في سنة ' + toArabicDigits(cmYear())) : 'لا توجد بنود بعد') + '</div>';
  box.classList.toggle('cm-ro', pastV && !mvEd()); box.classList.toggle('cm-ed', pastV && mvEd());
  if(pastV && !mvPast()){ const bn = document.createElement('div'); bn.className = 'hint'; bn.style.cssText = 'margin:2px 6px 12px;padding:10px 14px;border-radius:14px;font-weight:800;line-height:1.7;text-align:center;background:rgba(80,90,110,.12);border:1px solid rgba(80,90,110,.35);color:var(--text);'; bn.textContent = '📁 بتشوف سنة ' + toArabicDigits(cmYear()) + ' (للرجوع فقط) — اللي كان موجود فيها بس (الأرصدة تقديرية من تواريخ الإضافة). ';
    const rb = document.createElement('button'); rb.type = 'button'; rb.textContent = '↩ رجوع'; rb.style.cssText = 'margin-inline-start:8px;font-weight:800;font-size:12px;cursor:pointer;'; rb.onclick = function(){ _cmYear = null; renderCapMoney(); }; bn.appendChild(rb); box.appendChild(bn); }
  const accIds = new Set(arr.filter(x=> x.isAcc).map(x=> x.id)), certsOf = {}, pensOf = {};
  arr.forEach(x=>{ if((x.isCert || x.isSub) && x.accId && accIds.has(x.accId)) (certsOf[x.accId] = certsOf[x.accId] || []).push(x); });
  // المعاش المربوط بحساب بنكي بيظهر جوه بطاقة البنك (في فلتر «معاش» مفيش بطاقات بنوك فبيظهر لوحده زي ما كان)
  sortDescByDate(srcL.filter(x=> x && capCatOf(x) === 'money' && capSubOf(x) === 'pension' && x.payAcc && accIds.has(x.payAcc))).forEach(x=>{ (pensOf[x.payAcc] = pensOf[x.payAcc] || []).push(x); });
  const banks = {};
  arr.forEach(x=>{ if(x.isAcc){ const k = mbKey(x); (banks[k] = banks[k] || {key: k, bank: String(x.bank || '').trim(), accs: [], subs: [], certs: [], pens: [], done: false}).accs.push(x); } });
  arr.forEach(x=>{
    if((x.isCert || x.isSub) && x.accId && accIds.has(x.accId)) return;   // الشهادة والحساب الفرعي بيظهروا جوه بطاقة بنكهم
    if(capSubOf(x) === 'pension' && x.payAcc && accIds.has(x.payAcc)) return;   // والمعاش المربوط بحساب كمان
    if(x.isAcc){
      const b = banks[mbKey(x)]; if(b.done) return; b.done = true;
      b.accs.forEach(a=> (certsOf[a.id] || []).forEach(c=> (c.isCert ? b.certs : b.subs).push(c)));
      b.accs.forEach(a=> (pensOf[a.id] || []).forEach(p=> b.pens.push(p)));
      box.appendChild(mbCard(b, mcBase)); return;
    }
    box.appendChild(mcCard(x, {acts: !pastV || mvEd(), total: mcBase}));
  });
  capGroupize(box, 'money');
  renderBankInterest();
  renderPensionPanel();
  try{ renderCmAddLog(); }catch(e){}
  try{ applyCmOrder(); }catch(e){}
}
function applyCmOrder(){   // ترتيب بطاقات صفحة أموال (الإجمالي / صرف / الفوائد / القايمة / سجل الإضافة) زي ما حدده المستخدم
  const box = document.getElementById('cmBox'); if(!box || !Array.isArray(data.cmOrder) || !data.cmOrder.length) return;
  const els = Array.from(box.children).filter(c=> c.dataset && c.dataset.id && c.dataset.id.indexOf('blk:') === 0); if(els.length < 2) return;
  const ix = id=>{ const i = data.cmOrder.indexOf(id); if(i < 0 && id === 'blk:xfer'){ const o = data.cmOrder.indexOf('blk:out'); if(o >= 0) return o + 0.5; } if(i < 0 && id === 'blk:dep'){ const o = data.cmOrder.indexOf('blk:out'); if(o >= 0) return o - 0.5; } return i < 0 ? 999 : i; };
  const sorted = els.slice().sort((a, b)=> ix(a.dataset.id) - ix(b.dataset.id));
  const ref = els[els.length - 1].nextSibling; sorted.forEach(e=> box.insertBefore(e, ref));
}
/* 8339: ترتيب بطاقات وأيقونات صفحة «صرف من الأموال» زي ما حدده المستخدم بالضغط المطوّل والسحب */
function applyCmoOrder(){
  try{
    const sortBy = (box, order, pick)=>{ if(!box || !Array.isArray(order) || !order.length) return; const els = Array.from(box.children).filter(pick); if(els.length < 2) return; const ix = id=>{ const i = order.indexOf(id); return i < 0 ? 999 : i; }; const sorted = els.slice().sort((a, b)=> ix(a.dataset.id) - ix(b.dataset.id)); const ref = els[els.length - 1].nextSibling; sorted.forEach(e=> box.insertBefore(e, ref)); };
    sortBy(document.querySelector('#cmOutOverlay .cmo-wrap'), data.cmoBlkOrder, c=> c.dataset && c.dataset.id && c.dataset.id.indexOf('cmo:') === 0);
    sortBy(document.getElementById('cmoKinds'), data.cmoKindOrder, c=> c.tagName === 'BUTTON' && c.dataset && c.dataset.id);
    sortBy(document.getElementById('cmoDest'), data.cmoDestOrder, c=> c.tagName === 'BUTTON' && c.dataset && c.dataset.id);
  }catch(e){ console.error(e); }
}
var _cmAddLogOpen = false;
function toggleCmAddLog(){ _cmAddLogOpen = !_cmAddLogOpen; renderCmAddLog(); }
function cmAddedAmt(x){   // المبلغ اللي اتضاف أصلًا (الرصيد الحالي + اللي اتصرف منه بعد كده)
  let a = Number(x.amount) || 0;
  if(Array.isArray(x.chg)) a -= x.chg.filter(function(c){ return c && (c.dep || c.xf); }).reduce(function(t, c){ return t + (Number(c.delta) || 0); }, 0);
  if(capSubOf(x) !== 'bank'){ (data.moneyXfer || []).forEach(function(r){ if(r.from === x.id) a += Number(r.amount) || 0; if(r.to === x.id) a -= Number(r.amount) || 0; }); }   // التحويل بين البنود مش «إضافة»
  if(!capIsPast() && capSubOf(x) !== 'pension') a += (data.moneyOut || []).filter(r=> r.itemId === x.id && !r.gi && !r.keep).reduce((t, r)=> t + (Number(r.amount) || 0), 0);
  return cgRound(a);
}
function renderCmAddLog(){
  const box = document.getElementById('cmAddLog'); if(!box) return;
  const arr = cmSrcList().filter(x=> capCatOf(x) === 'money' && (!_cmFilter || capSubOf(x) === _cmFilter)).map(x=> ({x: x, d: x.date ? dateToInputValue(x.date) : '', a: cmAddedAmt(x)}));
  { const src = cmSrcList(); (data.moneyDeposits || []).forEach(function(r){ const x = src.find(function(z){ return z && z.id === r.to; }); if(x && (!_cmFilter || capSubOf(x) === _cmFilter) && String(r.date).slice(0, 4) === String(currentYear)) arr.push({x: x, d: r.date, a: Number(r.amount) || 0, dep: r}); }); }
  // 8613: سجل الإضافة لكل سنة لوحدها — سنة جديدة = سجل جديد (اللي من غير تاريخ يفضل في سجل ٢٠٢٦ وما قبلها)
  for(let k = arr.length - 1; k >= 0; k--){ const yy = String(arr[k].d).slice(0, 4); if(yy ? yy !== String(currentYear) : currentYear > 2026) arr.splice(k, 1); }
  arr.sort((p, q)=> String(q.d).localeCompare(String(p.d)));
  const tot = cgRound(arr.reduce((t, o)=> t + o.a, 0));
  box.innerHTML = '';
  const h = document.createElement('div'); h.setAttribute('role', 'button'); h.className = 'cal-head' + (_cmAddLogOpen ? ' open' : '');
  h.innerHTML = '<span class="cal-ar">◀</span><span class="cal-t"></span><small class="cal-s"></small>';
  h.children[1].textContent = '📥 سجل الإضافة'; h.children[2].textContent = toArabicDigits(arr.length) + ' إضافة · ' + fmt(tot);
  h.onclick = toggleCmAddLog; box.appendChild(h);
  if(!_cmAddLogOpen) return;
  const body = document.createElement('div'); body.className = 'cal-body'; box.appendChild(body);
  if(!arr.length){ body.innerHTML = '<div class="cmo-empty">لسه مفيش إضافات</div>'; return; }
  const SUB = {cash: ['💵', 'نقدي'], bank: ['🏦', 'بنك / شهادة'], pension: ['💳', 'معاش']}, groups = capGroups('money');
  const days = []; arr.forEach(o=>{ let g = days[days.length - 1]; if(!g || g.d !== o.d){ g = {d: o.d, rows: []}; days.push(g); } g.rows.push(o); });
  days.forEach(g=>{
    const dt = cgRound(g.rows.reduce((t, o)=> t + o.a, 0)), hd = document.createElement('div'); hd.className = 'cmo-day';
    hd.innerHTML = '<span></span><b class="cmo-dt"></b>'; hd.children[0].textContent = '📅 ' + (g.d ? cmoDayLbl(g.d) : 'بدون تاريخ'); hd.children[1].textContent = '+' + fmt(dt); body.appendChild(hd);
    g.rows.forEach(o=>{
      const x = o.x, sb = SUB[capSubOf(x)] || SUB.cash, gr = x.grp ? groups.find(q=> q.id === x.grp) : null, d = document.createElement('div'); d.className = 'cmo-row';
      d.innerHTML = '<span class="cmo-ic"></span><div class="cmo-mid"><b></b><small></small></div><span class="cmo-amt"></span>' + (capIsPast() ? '' : '<div class="cmo-acts"><button type="button" aria-label="تعديل">✏️</button></div>');
      d.children[0].textContent = o.dep ? '➕' : sb[0]; d.children[1].children[0].textContent = (o.dep ? 'إيداع · ' : '') + x.name; edAdd(d.children[1].children[0], o.dep || x);
      d.children[1].children[1].textContent = o.dep ? ('إيداع في حساب بنكي' + (o.dep.note ? ' · ' + o.dep.note : '')) : (sb[1] + (gr ? ' · 📁 ' + gr.name : '') + (capZkIn(x) ? '' : ' · 🚫 خارج الزكاة')); { const tt = entryTimeTxt(o.dep || x); if(tt) d.children[1].children[1].textContent += ' · 🕒 ' + tt; }
      d.children[2].textContent = '+' + fmt(o.a);
      if(d.children[3]){ if(o.dep){ d.children[3].children[0].textContent = '🗑'; d.children[3].children[0].onclick = ()=> openConfirm('إلغاء الإيداع', 'تلغي إيداع ' + fmt(o.a) + ' ويتخصم من رصيد الحساب؟', ()=> depDel(o.dep.id), 'إلغاء الإيداع'); } else d.children[3].children[0].onclick = ()=> cmEditItem(x); }
      body.appendChild(d);
    });
  });
}
// ===== صرف من الأموال: نقدي / شهادات وحسابات / فوائد / معاش =====
let _cmoKind = 'cash', _cmoDest = 'income', _cmoZkYear = '', _cmoEditId = null, _cmoSub = 'home', _cmoGrp = '';
function cmoBack(x){ if(!_cmoEditId) return 0; const o = (data.moneyOut || []).find(r=> r.id === _cmoEditId); if(!o || o.itemId !== x.id) return 0; if(o.gi && o.ym !== cmoYM().k) return 0; return Number(o.amount) || 0; }
function cmoAvailE(kind, x){ return cgRound(cmoAvailOf(kind, x) + cmoBack(x)); }
function cmoToday(){ return dateToInputValue(Date.now()); }
function zkValFor(y){ const v = Number(data.zakatMal && data.zakatMal[y]) || 0; if(v > 0) return v; const sn = data.zakatSnap && data.zakatSnap[y]; return (sn && sn.c) ? (Number(sn.c.zk) || 0) : 0; }
function cmoZkYears(){   // السنين اللي عدّت وليها زكاة محسوبة
  const ry = new Date().getFullYear(), set = new Set();
  [data.zakatMal, data.zakatSnap, data.zakat].forEach(o=>{ if(o && typeof o === 'object') Object.keys(o).forEach(k=>{ const y = Number(k); if(y > 2000 && y < ry) set.add(y); }); });
  return Array.from(set).filter(y=> zkValFor(y) > 0).sort((a, b)=> b - a);
}
function cmoZkLeft(y){ return Math.max(0, cgRound(zkValFor(y) - zmPaidFor(y))); }
function cmoZkRender(){
  const row = document.getElementById('cmoZkRow'); if(!row) return;
  const ys = cmoZkYears(), show = _cmoDest === 'zakat' && (ys.length > 0 || _cmoZkYear);
  row.style.display = show ? '' : 'none';
  if(_cmoDest !== 'zakat'){ _cmoZkYear = ''; return; }
  const sel = document.getElementById('cmoZkYear'); sel.innerHTML = '';
  const o0 = document.createElement('option'); o0.value = ''; o0.textContent = 'زكاتي للشهر الحالي (الوضع العادي)'; sel.appendChild(o0);
  ys.forEach(y=>{ const o = document.createElement('option'); o.value = String(y); o.textContent = 'سداد زكاة ' + toArabicDigits(y) + ' — المتبقي ' + fmt(cmoZkLeft(y)); sel.appendChild(o); });
  sel.value = _cmoZkYear; if(sel.value !== _cmoZkYear){ _cmoZkYear = ''; sel.value = ''; }
  const h = document.getElementById('cmoZkHint'), ry = new Date().getFullYear();
  h.textContent = _cmoZkYear ? '✅ المبلغ هيتخصم من رأس مال ' + toArabicDigits(ry) + ' (الحالي)، وبيتسجّل كسداد لزكاة ' + toArabicDigits(_cmoZkYear) + ' من غير ما يغيّر حسابات ' + toArabicDigits(_cmoZkYear) + ' نفسها (السنة دي بتفضل مثبّتة).' : '';
}
function cmoZkPick(v){
  _cmoZkYear = v || ''; cmoZkRender();
  const a = document.getElementById('cmoAmt'); if(_cmoZkYear && a && !(Number(a.value) > 0)){ const l = cmoZkLeft(Number(_cmoZkYear)); if(l > 0) a.value = l; }
  cmoTotals();
}
function openCmOutZk(y){   // من صفحة زكاة سنة ماضية: سداد من رأس المال الحالي
  closeZkCalc(); _cmoEditId = null; document.getElementById('cmoDate').value = cmoToday(); _cmoKind = 'cash'; _cmoDest = 'zakat'; _cmoZkYear = String(y);
  const l = cmoZkLeft(Number(y)); document.getElementById('cmoAmt').value = l > 0 ? l : ''; document.getElementById('cmoNote').value = '';
  cmoRender(); applyCmoOrder(); document.getElementById('cmOutOverlay').classList.add('open');
}
function giRecAt(y, m){ const sy = currentYear, sm = currentMonth; currentYear = y; currentMonth = m; try{ return giRec(); } finally{ currentYear = sy; currentMonth = sm; } }
// ===== حسابات البنوك والفوائد: بدون قروش (أرقام صحيحة بس) =====
function bankPiasterMigrate(){
  try{
    (Array.isArray(data.capital) ? data.capital : []).forEach(function(x){
      if(!x || capCatOf(x) !== 'money' || capSubOf(x) !== 'bank') return;
      ['amount', 'monthlyInt', 'remInt', 'intSpent'].forEach(function(k){
        if(x[k] === undefined || x[k] === null || x[k] === '') return;
        const v = Number(x[k]); if(Number.isFinite(v) && v % 1 !== 0) x[k] = Math.round(v);
      });
      if(Array.isArray(x.chg)) x.chg.forEach(function(c){ const d = Number(c && c.delta); if(Number.isFinite(d) && d % 1 !== 0) c.delta = Math.round(d); });
    });
  }catch(e){}
}
function bankChgMigrate(){
  let ch = false;
  try{
    (data.moneyOut || []).forEach(function(r){
      if(r.kind !== 'bank' || r.gi || r.keep) return;
      const x = (data.capital || []).find(function(z){ return z.id === r.itemId; }); if(!x) return;
      if(!Array.isArray(x.chg)) x.chg = [];
      if(x.chg.some(function(c){ return c.id === r.id; })) return;
      const t = new Date(r.date + 'T12:00:00').getTime(); if(!(t > 0)) return;
      x.chg.push({id: r.id, t: t, delta: -(Number(r.amount) || 0)}); ch = true;
    });
  }catch(e){}
  return ch;
}
function cmoYM(){ const n = new Date(); return {y: n.getFullYear(), m: n.getMonth(), k: n.getFullYear() + '-' + n.getMonth()}; }
function cmoEntryAmt(x){
  const t = cmoYM(), gy = data.genIncome && data.genIncome[t.y], r = (gy && typeof gy === 'object') ? gy[t.m] : null;
  const e = (r && Array.isArray(r.src)) ? r.src.find(z=> z.id === 'ai:' + x.id && z.counted !== false) : null;
  const spent = (data.moneyOut || []).filter(o=> o.gi && o.itemId === x.id && o.ym === t.k).reduce((a,o)=> a + (Number(o.amount) || 0), 0);
  return Math.max(0, cgRound((e ? Number(e.amount) || 0 : 0) - spent));
}
// الفايدة اللي بتتحوّل للدخل العام والمعاش بيتحوّلوا ويتصرفوا من الدخل العام في موعد استحقاقهم، فرصيدهم هنا صفر ومينفعش يتصرفوا تاني من هذه الصفحة
// (الفايدة المتضافة لرصيد البنك بس هي اللي ليها رصيد متاح للصرف)
function cmoLocked(kind, x){ return kind === 'pension' ? (penKeepAvail(x) <= 0 && !penKeptNow(x)) : (kind === 'int' && !ikEver(x)); }
function cmoLockedMsg(kind){ return (kind === 'pension' ? '💳 المعاش ده بيتحوّل للدخل العام (أو بيتحط في حساب بنكي) في موعد استحقاقه، فمفيش رصيد يتصرف من هنا. لو عايز تصرف منه من هنا: عدّل المعاش وشيل علامة «تحويل المعاش للدخل العام» (وماتختارش حساب بنكي).' : '🪙 رصيد الفوائد صفر — الفايدة بتتحوّل وتتصرف من الدخل العام في موعد استحقاقها، فمينفعش تتصرف تاني من هنا. (الفوايد المتضافة لرصيد البنك بس هي اللي بتتصرف من هنا)'); }
function cmoAvailOf(kind, x){
  if(kind === 'cash' || kind === 'bank') return Math.max(0, Number(x.amount) || 0);
  if(kind === 'pension') return penKeepAvail(x);
  if(cmoLocked(kind, x)) return 0;
  if(kind === 'int'){ const n = new Date(); return bankPoolRaw(x, new Date(n.getFullYear(), n.getMonth(), n.getDate(), 23, 59, 59, 999)); }
  return 0;
}
function cmoEditItemId(){ if(!_cmoEditId) return ''; const o = (data.moneyOut || []).find(r=> r.id === _cmoEditId); return o ? o.itemId : ''; }
function cmoItems(kind){ return capRaw().filter(x=> capCatOf(x) === 'money' && (kind === 'bank' ? (x.isCert !== true || x.id === cmoEditItemId()) : true) && (kind === 'int' ? (capSubOf(x) === 'bank' && (bankMonthly(x) > 0 || (bankAnnualPay(x) && Number(x.rate) > 0) || (Array.isArray(x.chg) && x.chg.length > 0))) : capSubOf(x) === kind)); }
var _cmoLockId = null, _xfLockId = null;
function openCmOut(){ _cmoLockId = null; _cmoEditId = null; _cmoSub = 'home'; _cmoGrp = ''; try{ document.getElementById('cmoSettle').value = ''; document.getElementById('cmoSettle2').value = ''; }catch(e){} document.getElementById('cmoDate').value = cmoToday(); _cmoKind = 'all'; _cmoDest = 'income'; _cmoZkYear = ''; document.getElementById('cmoAmt').value = ''; document.getElementById('cmoNote').value = ''; cmoRender(); applyCmoOrder(); document.getElementById('cmOutOverlay').classList.add('open'); }
function openCmOutFrom(x){
  if(capIsPast()){ showToast('سنة ' + toArabicDigits(currentYear) + ' للرجوع فقط 🔒', false); return; }
  openCmOut(); _cmoLockId = String(x.id); document.getElementById('cmoItem').value = ''; cmoRender();
}
function closeCmOut(){ _cmoEditId = null; document.getElementById('cmOutOverlay').classList.remove('open'); }
function cmoSetKind(k){ if(_cmoEditId){ showToast('النوع مينفعش يتغيّر وإنت بتعدّل — احذف الصرف واعمله من جديد', false); return; } _cmoKind = k; cmoRender(); }
function cmoSetDest(d){ _cmoDest = d; if(d !== 'zakat') _cmoZkYear = ''; cmoZkRender(); [...document.querySelectorAll('#cmoDest button')].forEach(b=> b.classList.toggle('active', b.dataset.id === _cmoDest)); cmoGenRender(); }
// ===== الدخل العام الشهري: يدخل الدخل العام الأول وبعدها يستقر في المصروف المنزلي أو في مجموعة من مجموعاته =====
const CMO_SEP = '\u001f';
function cmoDateYM(){ const v = (document.getElementById('cmoDate') || {}).value || cmoToday(); return {y: Number(v.slice(0, 4)), m: Number(v.slice(5, 7)) - 1}; }
function cmoGrpOpts(y, m){
  ensureYear(y); const out = [];
  (function walk(nodes, path, depth){ (nodes || []).forEach(n=>{ if(n.type === 'group'){ const p = path.concat(n.name); out.push({key: p.join(CMO_SEP), label: (depth ? '\u00a0\u00a0'.repeat(depth) + '↳ ' : '') + (n.icon || '📁') + ' ' + n.name}); walk(n.children, p, depth + 1); } }); })(data[y][m].groups, [], 0);
  return out;
}
function cmoGrpNode(y, m, key){
  if(!key) return null; ensureYear(y); let nodes = data[y][m].groups, node = null;
  for(const nm of key.split(CMO_SEP)){ node = (nodes || []).find(n=> n.type === 'group' && n.name === nm); if(!node) return null; nodes = node.children; }
  return node;
}
function cmoDestLbl(r){
  if(r.dest === 'gen'){
    const part = (r.stl > 0 && r.stl < r.amount) ? ' (' + fmt(r.stl) + ' منه)' : '';
    return '💵 الدخل العام الشهري' + (r.sub === 'grp' ? ' ← 💰 المصروف المنزلي' + part + ' ← 📁 ' + String(r.grp || '').split(CMO_SEP).join(' › ') + ((r.stg > 0 && r.stl > 0 && r.stg < r.stl) ? ' (' + fmt(r.stg) + ' منه)' : '') : r.sub === 'gi' ? ' (استقر فيه)' : ' ← 💰 المصروف المنزلي' + part);
  }
  const d = GI_DEST[r.dest] || GI_DEST.other; return d.ic + ' ' + d.n;
}
function cmoSetSub(k){ _cmoSub = k; cmoGenRender(); }
function cmoGrpPick(v){ _cmoGrp = v || ''; }
function cmoGenRender(){
  const row = document.getElementById('cmoGenRow'); if(!row) return;
  row.style.display = _cmoDest === 'gen' ? '' : 'none';
  if(_cmoDest !== 'gen') return;
  { const ix = ['gi','home','grp'].indexOf(_cmoSub); [...document.querySelectorAll('#cmoSub button')].forEach((b,i)=>{ b.classList.toggle('active', i === ix); b.classList.toggle('chain', i < ix); }); }
  const sel = document.getElementById('cmoGrp'), h = document.getElementById('cmoGenHint'), d = cmoDateYM(), mn = MONTHS[d.m];
  sel.style.display = _cmoSub === 'grp' ? '' : 'none';
  document.getElementById('cmoStlRow').style.display = _cmoSub === 'gi' ? 'none' : '';
  document.getElementById('cmoStgRow').style.display = _cmoSub === 'grp' ? '' : 'none';
  document.getElementById('cmoStlLbl').textContent = _cmoSub === 'grp' ? 'المبلغ المحوّل من الدخل العام للمصروف المنزلي (سيبه فاضي = المبلغ كامل)' : 'المبلغ اللي يستقر في المصروف المنزلي (سيبه فاضي = المبلغ كامل)';
  if(_cmoSub === 'gi'){ h.textContent = 'المبلغ كله بيدخل الدخل العام الشهري لشهر ' + mn + ' ويستقر فيه.'; return; }
  if(_cmoSub === 'home'){ h.textContent = 'المنصرف ← الدخل العام ← المصروف المنزلي. كله أو جزء منه يستقر في المصروف المنزلي لشهر ' + mn + '، والباقي (لو فيه) يفضل في الدخل العام.'; return; }
  const opts = cmoGrpOpts(d.y, d.m); sel.innerHTML = '';
  if(!opts.length){ _cmoGrp = ''; h.textContent = 'مفيش مجموعات مصروف منزلي في شهر ' + mn + ' — ضيف مجموعة من صفحة الشهر الأول.'; return; }
  const o0 = document.createElement('option'); o0.value = ''; o0.textContent = 'اختار المجموعة…'; sel.appendChild(o0);
  opts.forEach(o=>{ const e = document.createElement('option'); e.value = o.key; e.textContent = o.label; sel.appendChild(e); });
  sel.value = _cmoGrp; if(sel.value !== _cmoGrp){ _cmoGrp = ''; sel.value = ''; }
  h.textContent = 'المنصرف ← الدخل العام ← المصروف المنزلي ← المجموعة (شهر ' + mn + '). المحوّل للمصروف المنزلي كله أو جزء منه، ومنه كله أو جزء يروح للمجموعة. اللي ما اتحوّلش يفضل في الدخل العام، واللي ما راحش للمجموعة يفضل في المصروف المنزلي.';
}
// ===== تبويب «المتاح» : كل اللي ينفع يتصرف منه في قايمة واحدة (نقدي + حسابات أساسية وفرعية + فوايد متضافة + معاش متاح). أصل الشهادات مش داخل =====
const CMO_KLBL = {cash: '💵 نقدي', bank: '🏦 حسابات', int: '🪙 فوايد متضافة', pension: '💳 معاش'};
function cmoEntries(kind){
  if(kind !== 'all') return cmoItems(kind).map(function(x){ return {k: kind, x: x}; });
  const out = [];
  ['cash', 'bank', 'int', 'pension'].forEach(function(k){
    cmoItems(k).forEach(function(x){
      if(cmoLocked(k, x)) return;                 // فايدة/معاش بيتحوّلوا للدخل العام: مفيهمش رصيد هنا
      if(cmoAvailOf(k, x) <= 0.001) return;       // فاضي: مايظهرش
      out.push({k: k, x: x});
    });
  });
  return out;
}
function cmoSelEntry(){
  const v = (document.getElementById('cmoItem') || {}).value || '';
  if(!v || v === '__all__') return null;
  const i = v.indexOf('|');
  if(i > 0){ const x = capRaw().find(function(z){ return z.id === v.slice(i + 1); }); return x ? {k: v.slice(0, i), x: x} : null; }
  const x = capRaw().find(function(z){ return z.id === v; });
  return x ? {k: _cmoKind, x: x} : null;
}
function cmoEntTitle(e){
  const x = e.x;
  if(e.k === 'bank') return (x.isSub ? '🗂 ' : (x.isAcc ? '🏦 ' : '🏦 ')) + x.name + (x.isSub ? ' (فرعي)' : (x.isAcc ? ' (أساسي)' : ''));
  if(e.k === 'int') return '🪙 فوايد ' + x.name;
  if(e.k === 'pension') return '💳 ' + x.name;
  return '💵 ' + x.name;
}
function cmoTotals(){
  const lbl = {all: '⭐ إجمالي المتاح للصرف', cash: '💵 إجمالي النقدي', bank: '🏦 إجمالي الحسابات (الأساسية والفرعية)', int: '🪙 إجمالي الفوائد المتاحة', pension: '💳 إجمالي المعاش المتاح'};
  const items = cmoEntries(_cmoKind), tot = cgRound(items.reduce((a, e)=> a + cmoAvailE(e.k, e.x), 0)), amt = Number((document.getElementById('cmoAmt') || {}).value) || 0;
  document.getElementById('cmoTotLbl').textContent = lbl[_cmoKind] + (items.length > 1 ? ' (' + toArabicDigits(items.length) + ' بنود)' : '');
  // 8338: بطاقة المتاح بس — أي مبلغ بتكتبه بيتخصم منها على طول، وبعد الحفظ بيفضل متخصوم
  const left = cgRound(tot - amt), el = document.getElementById('cmoTot'), sub = document.getElementById('cmoTotSub'), card = document.getElementById('cmoStatCard');
  el.textContent = (left < 0 ? '−' : '') + fmt(Math.abs(left));
  if(card) card.classList.toggle('neg', left < 0);
  if(sub) sub.textContent = amt > 0 ? ('المتاح قبل الصرف ' + fmt(tot) + ' − المبلغ ' + fmt(amt)) : '';
}
function cmoAvail(){
  const sel = document.getElementById('cmoItem'), el = document.getElementById('cmoAvail'), ents = cmoEntries(_cmoKind);
  if(sel.value === '__all__'){
    if(_cmoKind === 'all') el.textContent = 'هيتصرف بالترتيب: نقدي ← حسابات ← فوايد متضافة ← معاش، لحد ما المبلغ يخلص، وكل بند هيتسجّل لوحده في السجل.\nأصل الشهادات مينفعش يتصرف من هنا — فوايدها بس لو متضافة لرصيد الحساب.';
    else el.textContent = ents.every(e=> cmoLocked(e.k, e.x)) ? cmoLockedMsg(_cmoKind) : 'هيتصرف من البنود بالترتيب لحد ما المبلغ يخلص، وكل بند هيتسجّل لوحده في السجل.';
    return;
  }
  const en = cmoSelEntry(), x = en && en.x, k = en ? en.k : _cmoKind;
  if(!x){ el.textContent = _cmoKind === 'all' ? 'مفيش رصيد متاح للصرف دلوقتي. ضيف نقدي أو حساب من «أموال» الأول.' : (_cmoKind === 'int' ? 'مفيش بنوك عليها فوايد' : 'مفيش بنود هنا. ضيف بند من «أموال» الأول.'); return; }
  const av = cmoAvailE(k, x);
  if(cmoLocked(k, x) && av <= 0){ el.textContent = cmoLockedMsg(k); return; }
  let t = 'المتاح للصرف: ' + fmt(av);
  el.textContent = t;
}
function cmoRender(){
  [...document.querySelectorAll('#cmoKinds button')].forEach(b=> b.classList.toggle('active', b.dataset.id === _cmoKind));
  [...document.querySelectorAll('#cmoDest button')].forEach(b=> b.classList.toggle('active', b.dataset.id === _cmoDest));
  const sel = document.getElementById('cmoItem'), keepSel = sel.value; sel.innerHTML = '';
  { const its = cmoEntries(_cmoKind), isAll = _cmoKind === 'all';
        its.forEach(e=>{
      const x = e.x, o = document.createElement('option'); o.value = isAll ? (e.k + '|' + x.id) : x.id;
      o.textContent = (isAll ? cmoEntTitle(e) : x.name) + (cmoLocked(e.k, x) && cmoAvailE(e.k, x) <= 0 ? ' — رصيده ٠ (اتحوّل وصُرف في موعده)' : ' — متاح ' + fmt(cmoAvailE(e.k, x)));
      sel.appendChild(o);
    }); }
  if(keepSel && [...sel.options].some(o=> o.value === keepSel)) sel.value = keepSel;
  // 8616: الصرف من بطاقة حساب = من الحساب ده بس
  if(_cmoEditId) _cmoLockId = null;
  if(_cmoLockId) [...sel.options].forEach(o=>{ if(o.value !== _cmoLockId && o.value.split('|')[1] !== _cmoLockId) o.remove(); });
  sel.disabled = !!_cmoLockId && sel.options.length < 2; document.getElementById('cmoKinds').style.display = _cmoLockId ? 'none' : '';
  cmoAvail(); cmoTotals(); cmoLog(); cmoZkRender(); cmoGenRender();
  { const bar = document.getElementById('cmoEditBar'), bt = document.getElementById('cmoSaveBtn'); if(bar) bar.style.display = _cmoEditId ? '' : 'none'; if(bt) bt.textContent = _cmoEditId ? '💾 حفظ التعديل' : '💸 صرف'; }
}
function cmoDayLbl(d){
  const dt = new Date(d + 'T12:00:00'), t0 = cmoToday(), y0 = dateToInputValue(Date.now() - 864e5);
  let wd = ''; try{ wd = dt.toLocaleDateString('ar-EG', {weekday: 'long'}); }catch(e){}
  return (d === t0 ? 'اليوم — ' : d === y0 ? 'أمس — ' : '') + wd + ' ' + formatDate(opsMs(d));
}
function cmoLog(){
  const box = document.getElementById('cmoLog'); box.innerHTML = '';
  const arr = (data.moneyOut || []).map((r, i)=> ({r: r, i: i})).sort((a, b)=> String(b.r.date).localeCompare(String(a.r.date)) || b.i - a.i).slice(0, 200).map(o=> o.r);
  if(!arr.length){ box.innerHTML = '<div class="cmo-empty">لسه مفيش صرف</div>'; return; }
  const ic = {cash: '💵', bank: '🏦', int: '🪙', pension: '💳'};
  const days = []; arr.forEach(r=>{ let g = days[days.length - 1]; if(!g || g.d !== r.date){ g = {d: r.date, rows: []}; days.push(g); } g.rows.push(r); });
  days.forEach(g=>{
    const tot = cgRound(g.rows.reduce((a, r)=> a + (Number(r.amount) || 0), 0));
    const h = document.createElement('div'); h.className = 'cmo-day';
    h.innerHTML = '<span class="cmo-dl"></span><b class="cmo-dt"></b>';
    h.children[0].textContent = '📅 ' + cmoDayLbl(g.d); h.children[1].textContent = '−' + fmt(tot);
    box.appendChild(h);
    g.rows.forEach(r=>{
      const d = document.createElement('div'); d.className = 'cmo-row' + (_cmoEditId === r.id ? ' editing' : '');
      d.innerHTML = '<span class="cmo-ic"></span><div class="cmo-mid"><b></b><small></small></div><span class="cmo-amt"></span><div class="cmo-acts"><button type="button" aria-label="تعديل">✏️</button><button type="button" aria-label="حذف">🗑</button></div>';
      d.children[0].textContent = ic[r.kind] || '💸';
      d.children[1].children[0].textContent = r.name; edAdd(d.children[1].children[0], r);
      d.children[1].children[1].textContent = cmoDestLbl(r) + (r.zkY ? ' (زكاة ' + toArabicDigits(r.zkY) + ')' : '') + (r.note ? ' · ' + r.note : '') + (entryTimeTxt(r) ? ' · 🕒 ' + entryTimeTxt(r) : '');
      d.children[2].textContent = fmt(r.amount);
      d.children[3].children[0].onclick = ()=> cmOutEdit(r.id);
      d.children[3].children[1].onclick = ()=> openConfirm('حذف الصرف', 'هل تريد حذف الصرف ده؟ المبلغ هيرجع لمكانه.', ()=>{ cmOutDel(r.id); });
      box.appendChild(d);
    });
  });
}
function cmoAfter(){ save(); try{ renderZM(); }catch(e){} try{ renderCapMoney(); }catch(e){} try{ renderCap(); }catch(e){} try{ if(currentMonth !== null && data[currentYear]) renderGI(); }catch(e){} try{ renderZakat(); }catch(e){} try{ if(currentMonth !== null && data[currentYear]) renderDetail(); }catch(e){} try{ document.getElementById('cmoSettle').value = ''; document.getElementById('cmoSettle2').value = ''; }catch(e){} cmoRender(); }
function cmoApply(x, amt, note, dateStr, keepId, stlArg, stgArg){
  const date = dateStr || cmoToday(), dt = new Date(date + 'T12:00:00'), t = {y: dt.getFullYear(), m: dt.getMonth(), k: dt.getFullYear() + '-' + dt.getMonth()}, id = keepId || uid();
  const rec = {id: id, kind: _cmoKind, itemId: x.id, name: x.name, amount: amt, dest: _cmoDest, note: note, date: date, ym: t.k, ts: Date.now()};
  const gen = _cmoDest === 'gen', effD = gen ? (_cmoSub === 'gi' ? 'gi' : 'income') : _cmoDest;
  const stgOf = function(lim){ return Number(stgArg) > 0 ? Math.min(cgRound(Number(stgArg)), lim) : lim; };
  let stl = amt, stg = 0; if(gen){ stl = _cmoSub === 'gi' ? 0 : (Number(stlArg) > 0 ? Math.min(cgRound(Number(stlArg)), amt) : amt); stg = _cmoSub === 'grp' ? stgOf(stl) : 0; }
  if(gen){ ensureYear(t.y); rec.sub = _cmoSub; rec.stl = stl; rec.stg = stg; if(_cmoSub === 'grp') rec.grp = _cmoGrp; }
  if(_cmoKind === 'cash' || _cmoKind === 'bank'){ x.amount = (_cmoKind === 'bank' ? cgInt : cgRound)((Number(x.amount) || 0) - amt); if(_cmoKind === 'bank'){ if(!Array.isArray(x.chg)) x.chg = []; x.chg.push({id: id, t: dt.getTime(), delta: -amt}); } }
  else if(_cmoKind === 'int' && x.intKeep === true){ x.intSpent = cgInt((Number(x.intSpent) || 0) + amt); rec.keep = true; }
  else if(_cmoKind === 'pension'){ x.penSpent = cgInt((Number(x.penSpent) || 0) + amt); rec.kp = true; }
  else { ensureYear(t.y); giRecAt(t.y, t.m).out.push({id: id, dest: effD, amount: amt, note: x.name + (note ? ' · ' + note : ''), counted: true, date: date}); rec.gi = true; }
  const label = giLabel(x.name + (note ? ' · ' + note : ''));
  if(gen && rec.gi){ stl = amt; rec.stl = amt; if(_cmoSub === 'grp'){ stg = stgOf(amt); rec.stg = stg; } }   // فوايد غير متضافة/معاش: المبلغ أصلًا في الدخل العام فبيتصرف كله للوجهة
  if(gen && !rec.gi){   // مال من النقدي/البنك/الفوايد المتضافة: يدخل الدخل العام الشهري كمصدر، وبعدها كله أو جزء منه يستقر في الوجهة المختارة
    const gr = giRecAt(t.y, t.m), nm = x.name + (note ? ' · ' + note : '');
    gr.src.push({id: id + 's', name: nm, amount: amt, counted: true, date: opsMs(date)});
    if(stl > 0) gr.out.push({id: id, dest: effD, amount: stl, note: nm, counted: true, date: date});
    rec.gs = true;
  }
  if(_cmoDest === 'zakat' && _cmoZkYear){   // سداد زكاة سنة ماضية من رأس المال الحالي
    const zy = Number(_cmoZkYear), nm = label + ' · سداد من رأس مال ' + t.y, z = zkGetAt(zy, t.m);
    z.adds.push({id: id, name: nm, amount: amt, date: date, zy: zy}); z.payments.push({id: id + 'p', amount: amt, note: nm, date: date, zy: zy});
    rec.zkY = zy; rec.zkM = t.m; rec.zy = zy; rec.zm = t.m;
  }
  else if(_cmoDest === 'zakat'){ const z = zkGetAt(t.y, t.m); z.adds.push({id: id, name: label, amount: amt, date: date}); rec.zy = t.y; rec.zm = t.m; }
  else if(_cmoDest === 'charity'){ if(!Array.isArray(data.donations)) data.donations = []; data.donations.push({id: id, name: label, amount: amt, date: date}); }
  else if(effD === 'income' && stl > 0){ ensureYear(t.y); const mon = data[t.y][t.m]; if(!mon.incomeSources) mon.incomeSources = []; mon.incomeSources.push({id: id, name: label, amount: stl, counted: true, date: opsMs(date)}); }
  if(gen && _cmoSub === 'grp' && stg > 0){ ensureYear(t.y); const gn = cmoGrpNode(t.y, t.m, _cmoGrp); if(gn){ gn.children.push({id: id + 'g', type: 'expense', name: label, amount: stg, counted: true, date: opsMs(date), createdAt: Date.now(), icon: '🧾'}); } }
  if(!Array.isArray(data.moneyOut)) data.moneyOut = [];
  data.moneyOut.push(rec);
}
function cmoUndo(rec){   // يرجّع أثر الصرف كله (الرصيد + المصروف المنزلي/الزكاة المرتبطين) من غير ما يمسح السطر
  const id = rec.id, x = capRaw().find(z=> z.id === rec.itemId), ym = String(rec.ym || '').split('-').map(Number);
  if(rec.kp){ if(x) x.penSpent = Math.max(0, cgInt((Number(x.penSpent) || 0) - rec.amount)); }
  else if(rec.keep){ if(x) x.intSpent = Math.max(0, cgInt((Number(x.intSpent) || 0) - rec.amount)); }
  else if(rec.gi){ if(ym.length === 2){ const gr = giRecAt(ym[0], ym[1]); gr.out = gr.out.filter(o=> o.id !== id); } }
  else if(x){ x.amount = cgRound((Number(x.amount) || 0) + rec.amount); if(Array.isArray(x.chg)) x.chg = x.chg.filter(function(c){ return c.id !== id; }); }
  if(rec.gs && ym.length === 2){ const gr = giRecAt(ym[0], ym[1]); gr.src = gr.src.filter(o=> o.id !== id + 's'); gr.out = gr.out.filter(o=> o.id !== id); }
  if(rec.dest === 'zakat'){
    const z = rec.zy !== undefined ? zkGetAt(rec.zy, rec.zm) : (rec.zkY !== undefined ? zkGetAt(rec.zkY, rec.zkM) : zkGet());
    z.adds = z.adds.filter(a=> a.id !== id); z.payments = z.payments.filter(a=> a.id !== id + 'p');
  }
  else if(rec.dest === 'charity'){ if(Array.isArray(data.donations)) data.donations = data.donations.filter(a=> a.id !== id); }
  else if(rec.dest === 'income' && ym.length === 2){ const mon = data[ym[0]] && data[ym[0]][ym[1]]; if(mon && Array.isArray(mon.incomeSources)) mon.incomeSources = mon.incomeSources.filter(z=> z.id !== id); }
  else if(rec.dest === 'gen' && ym.length === 2){ const mon = data[ym[0]] && data[ym[0]][ym[1]]; if(mon){ if(Array.isArray(mon.incomeSources)) mon.incomeSources = mon.incomeSources.filter(z=> z.id !== id); [id, id + 'g'].forEach(function(k){ const f = findNode(mon.groups || [], k); if(f && f.node.type === 'expense') f.arr.splice(f.index, 1); }); } }
}
function cmOutEdit(id){
  const rec = (data.moneyOut || []).find(r=> r.id === id); if(!rec) return;
  if(capIsPast() && rec.zkY === undefined){ showToast('سنة ' + toArabicDigits(currentYear) + ' للرجوع فقط 🔒 — التعديل من السنة الحالية', false); return; }
  _cmoEditId = id; _cmoKind = rec.kind; _cmoDest = rec.dest; _cmoSub = rec.sub || 'home'; _cmoGrp = rec.grp || ''; _cmoZkYear = rec.zkY ? String(rec.zkY) : '';
  cmoRender();
  const sel = document.getElementById('cmoItem'); if([...sel.options].some(o=> o.value === rec.itemId)) sel.value = rec.itemId; cmoAvail(); cmoTotals();
  document.getElementById('cmoAmt').value = rec.amount; document.getElementById('cmoNote').value = rec.note || ''; document.getElementById('cmoDate').value = rec.date || cmoToday(); cmoGenRender(); { const sv = document.getElementById('cmoSettle'); if(sv) sv.value = (rec.stl > 0 && rec.stl < rec.amount) ? rec.stl : ''; const sg = document.getElementById('cmoSettle2'); if(sg) sg.value = (rec.stg > 0 && rec.stg < rec.stl) ? rec.stg : ''; }
  cmoTotals(); cmoLog();
  try{ document.querySelector('#cmOutOverlay .modal-box').scrollTo({top: 0, behavior: 'smooth'}); }catch(e){}
}
function cmoCancelEdit(){ _cmoEditId = null; try{ document.getElementById('cmoSettle').value = ''; document.getElementById('cmoSettle2').value = ''; }catch(e){} _cmoZkYear = ''; document.getElementById('cmoAmt').value = ''; document.getElementById('cmoNote').value = ''; document.getElementById('cmoDate').value = cmoToday(); cmoRender(); }
function cmOutSave(){
  if(capIsPast() && !_cmoZkYear && !_cmoEditId){ showToast('سنة ' + toArabicDigits(currentYear) + ' للرجوع فقط 🔒 — التعديل من السنة الحالية', false); return; }
  const sel = document.getElementById('cmoItem'), all = sel.value === '__all__', editing = !!_cmoEditId;
  const amt = Number(document.getElementById('cmoAmt').value) || 0, note = document.getElementById('cmoNote').value.trim();
  const dstr = document.getElementById('cmoDate').value || cmoToday(), td = cmoToday();
  const en1 = all ? null : cmoSelEntry(), list = all ? cmoEntries(_cmoKind) : (en1 ? [en1] : []);
  if(!list.length){ showToast('اختار البند اللي هتصرف منه', false); return; }
  if(amt <= 0){ showToast('اكتب مبلغ الصرف', false); return; }
  if(dstr > td){ showToast('تاريخ الصرف مينفعش يكون في المستقبل', false); return; }
  if(_cmoDest === 'gen' && _cmoSub === 'grp'){ const dy = cmoDateYM(); if(!cmoGrpNode(dy.y, dy.m, _cmoGrp)){ showToast('اختار مجموعة المصروف المنزلي اللي المبلغ يستقر فيها', false); return; } }
  const stlIn = Number((document.getElementById('cmoSettle') || {}).value) || 0;
  if(_cmoDest === 'gen' && _cmoSub !== 'gi' && stlIn > amt + 0.001){ showToast('المبلغ المستقر مينفعش يزيد عن المبلغ المنصرف', false); return; }
  const stgIn = Number((document.getElementById('cmoSettle2') || {}).value) || 0;
  let restS = (_cmoDest === 'gen' && _cmoSub !== 'gi') ? (stlIn > 0 ? stlIn : amt) : 0;
  if(_cmoDest === 'gen' && _cmoSub === 'grp' && stgIn > restS + 0.001){ showToast('المبلغ اللي يروح للمجموعة مينفعش يزيد عن المحوّل للمصروف المنزلي (' + fmt(restS) + ')', false); return; }
  let restG = (_cmoDest === 'gen' && _cmoSub === 'grp') ? (stgIn > 0 ? stgIn : restS) : 0;
  if(dstr.slice(0, 7) !== td.slice(0, 7) && list.some(e=> (e.k === 'int' && e.x.intKeep !== true))){ showToast('الفوائد غير المتضافة بتتصرف من دخل الشهر الحالي — اختار تاريخ في الشهر ده', false); return; }
  const av = cgRound(list.reduce((a, e)=> a + cmoAvailE(e.k, e.x), 0));
  if(av <= 0.001 && list.every(e=> cmoLocked(e.k, e.x))){ showToast(list[0].k === 'pension' ? 'مفيش رصيد معاش متاح — المعاش ده بيتحوّل للدخل العام في موعده (عدّله وشيل علامة التحويل لو عايز تصرف منه من هنا)' : 'رصيد الفوائد صفر — اتحوّلت وصُرفت في موعد استحقاقها', false); return; }
  if(amt > av + 0.001){ showToast('المبلغ أكبر من المتاح (' + fmt(av) + ')', false); return; }
  if(editing){
    const old = (data.moneyOut || []).find(r=> r.id === _cmoEditId), oi = (data.moneyOut || []).findIndex(r=> r.id === _cmoEditId);
    if(!old || oi < 0){ _cmoEditId = null; cmoRender(); return; }
    cmoUndo(old); data.moneyOut.splice(oi, 1);
    { const k0 = _cmoKind; _cmoKind = list[0].k; try{ cmoApply(list[0].x, cgRound(amt), note, dstr, old.id, restS, restG); } finally { _cmoKind = k0; } }
    edStampIds([old.id, old.id + 's', old.id + 'p', old.id + 'g']);
    _cmoEditId = null; _cmoZkYear = (_cmoDest === 'zakat') ? _cmoZkYear : '';
    document.getElementById('cmoAmt').value = ''; document.getElementById('cmoNote').value = ''; document.getElementById('cmoDate').value = cmoToday();
    cmoAfter(); showToast('اتعدّل الصرف ✅', true); return;
  }
  let rest = amt;
  list.forEach(e=>{ if(rest <= 0.0001) return; const take = Math.min(cmoAvailOf(e.k, e.x), rest); if(take > 0){ const sp = Math.min(take, restS); restS = cgRound(restS - sp); const gp = Math.min(sp, restG); restG = cgRound(restG - gp); const k0 = _cmoKind; _cmoKind = e.k; try{ cmoApply(e.x, cgRound(take), note, dstr, undefined, sp, gp); } finally { _cmoKind = k0; } rest = cgRound(rest - take); } });
  document.getElementById('cmoAmt').value = ''; document.getElementById('cmoNote').value = ''; document.getElementById('cmoDate').value = cmoToday();
  cmoAfter(); showToast(_cmoZkYear ? 'تم سداد زكاة ' + toArabicDigits(_cmoZkYear) + ' من رأس مال ' + toArabicDigits(new Date().getFullYear()) + ' ✅' : 'تم الصرف إلى ' + (GI_DEST[_cmoDest] || GI_DEST.other).n + ' ✅', true);
}
function cmOutDel(id){
  const i = (data.moneyOut || []).findIndex(r=> r.id === id); if(i < 0) return;
  const rec = data.moneyOut[i];
  if(capIsPast() && rec.zkY === undefined){ showToast('سنة ' + toArabicDigits(currentYear) + ' للرجوع فقط 🔒 — التعديل من السنة الحالية', false); return; }
  cmoUndo(rec);
  data.moneyOut.splice(i, 1);
  if(_cmoEditId === id) _cmoEditId = null;
  cmoAfter(); showToast('اتحذف الصرف ورجع المبلغ ✅', true);
}
// ===== تحويل بين الحسابات (أساسي / فرعي / نقدي): الإجمالي ثابت، والمبلغ بينتقل من بند لبند، والتحويل بيتسجّل ويتلغي =====
// الشهادات والمعاش مش داخلين (أصل الشهادة مينفعش يتحوّل). حركة الحساب البنكي بتتسجّل في chg علشان فايدته تتحسب على رصيده الجديد.
function xfItems(){ return capRaw().filter(function(x){ return x && capCatOf(x) === 'money' && (capSubOf(x) === 'cash' || (capSubOf(x) === 'bank' && x.isCert !== true)); }); }
function xfKind(x){ return capSubOf(x) === 'cash' ? 'cash' : (x.isSub ? 'sub' : 'acc'); }
function xfTitle(x){ const k = xfKind(x); return (k === 'cash' ? '💵 ' : (k === 'sub' ? '🗂 ' : '🏦 ')) + x.name + (k === 'sub' ? ' (فرعي)' : (k === 'acc' ? ' (أساسي)' : '')); }
function xfFillSel(sel, keep){
  sel.innerHTML = '';
  [['cash', '💵 نقدي'], ['acc', '🏦 حسابات أساسية'], ['sub', '🗂 حسابات فرعية']].forEach(function(g){
    const its = xfItems().filter(function(x){ return xfKind(x) === g[0] && !(_xfLockId && (sel.id === 'xfFrom' ? String(x.id) !== _xfLockId : String(x.id) === _xfLockId)); }); if(!its.length) return;
    const og = document.createElement('optgroup'); og.label = g[1];
    its.forEach(function(x){ const o = document.createElement('option'); o.value = x.id; o.textContent = x.name + ' — ' + fmt(Number(x.amount) || 0); og.appendChild(o); });
    sel.appendChild(og);
  });
  if(keep && Array.prototype.some.call(sel.options, function(o){ return o.value === keep; })) sel.value = keep;
}
function xfGet(id){ return xfItems().find(function(x){ return x.id === id; }); }
function xfAmtOf(a, b){   // الحساب البنكي بالجنيه الصحيح بس
  const raw = Number(document.getElementById('xfAmt').value) || 0;
  return (a && b && (capSubOf(a) === 'bank' || capSubOf(b) === 'bank')) ? cgInt(raw) : cgRound(raw);
}
function xfPrev(){
  const a = xfGet(document.getElementById('xfFrom').value), b = xfGet(document.getElementById('xfTo').value), el = document.getElementById('xfPrev');
  el.classList.remove('bad');
  if(!a || !b){ el.textContent = 'محتاج على الأقل بندين (نقدي أو حسابات) عشان تحوّل بينهم. ضيفهم من «أموال» الأول.'; return; }
  const raw = Number(document.getElementById('xfAmt').value) || 0, amt = xfAmtOf(a, b), bal = Number(a.amount) || 0;
  let t = 'المتاح في «' + a.name + '»: ' + fmt(bal) + '\nالرصيد الحالي في «' + b.name + '»: ' + fmt(Number(b.amount) || 0);
  if(a.id === b.id){ t = 'اختار بندين مختلفين'; el.classList.add('bad'); }
  else if(raw > 0 && amt <= 0){ t = 'المبلغ لازم يكون جنيه صحيح على الأقل لو التحويل ليه حساب بنكي'; el.classList.add('bad'); }
  else if(amt > bal + 0.001){ t += '\n⚠️ المبلغ أكبر من المتاح'; el.classList.add('bad'); }
  else if(amt > 0){ t += '\nبعد التحويل: «' + a.name + '» ← ' + fmt(cgRound(bal - amt)) + ' · «' + b.name + '» ← ' + fmt(cgRound((Number(b.amount) || 0) + amt)); }
  el.textContent = t;
}
function xfSwap(){ const f = document.getElementById('xfFrom'), t = document.getElementById('xfTo'), a = f.value, b = t.value; f.value = b; t.value = a; xfPrev(); }
function xfAll(){ const a = xfGet(document.getElementById('xfFrom').value); if(!a) return; document.getElementById('xfAmt').value = Number(a.amount) || 0; xfPrev(); }
function openXfer(){
  _xfLockId = null; xfLockUI();
  if(capIsPast()){ showToast('سنة ' + toArabicDigits(currentYear) + ' للرجوع فقط 🔒 — التحويل من السنة الحالية', false); return; }
  xfFillSel(document.getElementById('xfFrom'), ''); xfFillSel(document.getElementById('xfTo'), '');
  const f = document.getElementById('xfFrom'), t = document.getElementById('xfTo');
  const rich = xfItems().filter(function(x){ return (Number(x.amount) || 0) > 0; })[0]; if(rich) f.value = rich.id;
  const other = xfItems().filter(function(x){ return x.id !== f.value; })[0]; if(other) t.value = other.id;
  document.getElementById('xfAmt').value = ''; document.getElementById('xfNote').value = ''; document.getElementById('xfDate').value = dateToInputValue(Date.now());
  xfPrev(); xfLog(); document.getElementById('xfOverlay').classList.add('open');
}
function xfLockUI(){   // 8616: التحويل من بطاقة حساب = «من» ثابت على الحساب ده
  document.getElementById('xfFrom').disabled = !!_xfLockId; const s = document.querySelector('#xfOverlay .xf-swap'); if(s) s.style.display = _xfLockId ? 'none' : '';
}
function openXferFrom(x){
  openXfer(); if(!document.getElementById('xfOverlay').classList.contains('open')) return;
  _xfLockId = String(x.id); xfLockUI(); xfFillSel(document.getElementById('xfFrom'), x.id); xfFillSel(document.getElementById('xfTo'), document.getElementById('xfTo').value);
  const f = document.getElementById('xfFrom'), to = document.getElementById('xfTo'); f.value = x.id;
  if(to.value === f.value){ const o = [...to.options].find(function(p){ return p.value && p.value !== f.value; }); if(o) to.value = o.value; }
  xfPrev();
}
function closeXfer(){ document.getElementById('xfOverlay').classList.remove('open'); }
function xfLog(){
  const box = document.getElementById('xfLog'); box.innerHTML = '';
  const arr = (data.moneyXfer || []).slice().sort(function(a, b){ return String(b.date).localeCompare(String(a.date)) || (Number(b.ts) || 0) - (Number(a.ts) || 0); }).slice(0, 200);
  if(!arr.length){ box.innerHTML = '<div class="xf-empty">لسه مفيش تحويلات</div>'; return; }
  arr.forEach(function(r){
    const d = document.createElement('div'); d.className = 'xf-row';
    d.innerHTML = '<div class="xf-mid"><b></b><small></small></div><span class="xf-amt"></span><button type="button" class="xf-del" aria-label="حذف">🗑</button>';
    d.children[0].children[0].textContent = r.fn + ' ← ' + r.tn;
    d.children[0].children[1].textContent = '📅 ' + r.date + (r.note ? ' · ' + r.note : '');
    d.children[1].textContent = fmt(r.amount);
    d.children[2].onclick = function(){ openConfirm('إلغاء التحويل', 'هل تريد إلغاء التحويل ده؟ المبلغ هيرجع لمكانه الأصلي.', function(){ xfDel(r.id); }, 'إلغاء التحويل'); };
    box.appendChild(d);
  });
}
function xfSave(){
  if(capIsPast()){ showToast('سنة ' + toArabicDigits(currentYear) + ' للرجوع فقط 🔒', false); return; }
  const a = xfGet(document.getElementById('xfFrom').value), b = xfGet(document.getElementById('xfTo').value);
  if(!a || !b){ showToast('اختار البندين', false); return; }
  if(a.id === b.id){ showToast('اختار بندين مختلفين', false); return; }
  const amt = xfAmtOf(a, b); if(!(amt > 0)){ showToast('اكتب مبلغ صحيح', false); return; }
  const bal = Number(a.amount) || 0; if(amt > bal + 0.001){ showToast('المبلغ أكبر من المتاح في «' + a.name + '»', false); return; }
  const date = document.getElementById('xfDate').value || dateToInputValue(Date.now()), t = new Date(date + 'T12:00:00').getTime(), id = uid(), note = document.getElementById('xfNote').value.trim();
  const isB = function(x){ return capSubOf(x) === 'bank'; };
  a.amount = (isB(a) ? cgInt : cgRound)(bal - amt); if(isB(a)){ if(!Array.isArray(a.chg)) a.chg = []; a.chg.push({id: id + 'o', t: t, delta: -amt, xf: 1}); }
  b.amount = (isB(b) ? cgInt : cgRound)((Number(b.amount) || 0) + amt); if(isB(b)){ if(!Array.isArray(b.chg)) b.chg = []; b.chg.push({id: id + 'i', t: t, delta: amt, xf: 1}); }
  if(!Array.isArray(data.moneyXfer)) data.moneyXfer = [];
  data.moneyXfer.push({id: id, from: a.id, to: b.id, fn: a.name, tn: b.name, amount: amt, date: date, note: note, ts: Date.now()});
  save(); try{ renderCapMoney(); }catch(e){} try{ renderCap(); }catch(e){} try{ renderZakat(); }catch(e){}
  xfFillSel(document.getElementById('xfFrom'), a.id); xfFillSel(document.getElementById('xfTo'), b.id);
  document.getElementById('xfAmt').value = ''; document.getElementById('xfNote').value = ''; xfPrev(); xfLog();
  showToast('اتحوّل ' + fmt(amt) + ' من «' + a.name + '» إلى «' + b.name + '» ✅', true);
}
function xfDel(id){
  if(capIsPast()){ showToast('سنة ' + toArabicDigits(currentYear) + ' للرجوع فقط 🔒', false); return; }
  const i = (data.moneyXfer || []).findIndex(function(r){ return r.id === id; }); if(i < 0) return;
  const r = data.moneyXfer[i], list = capRaw(), a = list.find(function(z){ return z.id === r.from; }), b = list.find(function(z){ return z.id === r.to; });
  if(b && (Number(b.amount) || 0) + 0.001 < r.amount){ showToast('رصيد «' + b.name + '» أقل من المبلغ — اتصرف منه بعد التحويل، فمينفعش يتلغي', false); return; }
  const isB = function(x){ return capSubOf(x) === 'bank'; };
  if(b){ b.amount = (isB(b) ? cgInt : cgRound)((Number(b.amount) || 0) - r.amount); if(Array.isArray(b.chg)) b.chg = b.chg.filter(function(c){ return c.id !== id + 'i'; }); }
  if(a){ a.amount = (isB(a) ? cgInt : cgRound)((Number(a.amount) || 0) + r.amount); if(Array.isArray(a.chg)) a.chg = a.chg.filter(function(c){ return c.id !== id + 'o'; }); }
  data.moneyXfer.splice(i, 1);
  save(); try{ renderCapMoney(); }catch(e){} try{ renderCap(); }catch(e){} try{ renderZakat(); }catch(e){}
  const f = document.getElementById('xfFrom'), t = document.getElementById('xfTo'); xfFillSel(f, f.value); xfFillSel(t, t.value); xfPrev(); xfLog();
  showToast('اتلغى التحويل ورجع المبلغ ✅', true);
}
function openCapMoney(){
  _mv = _mvPending; _mvPending = null; _mvCache = null;
  _cmTbl = {bank:false, pension:false, bankgrp:false, bankacc:false}; _cmMonthOpen = new Set(); _cmGrpOpen = {bank: true, pension: true}; _cmFormOpen = false; _cmFilter = null; _cmYear = null; cmReset(); cmSubUI(_cmSub);
  renderCapMoney();
  document.getElementById('capMoneyOverlay').classList.add('open');
}
// ===== إيداع في حساب بنكي (أساسي / فرعي): بيتسجّل بتاريخه عشان الفايدة تتحسب على الرصيد الجديد من يوم الإيداع بس =====
var _depId = null;
function depAccGet(){ return capRaw().find(function(z){ return z && z.id === _depId; }); }
function depItems(){ return capRaw().filter(function(z){ return z && capCatOf(z) === 'money' && capSubOf(z) === 'bank' && z.isCert !== true; }); }
function openDepPick(){   // زرار «إيداع» فوق في صفحة أموال: بتختار الحساب وبعدين تودّع
  if(capIsPast()){ showToast('سنة ' + toArabicDigits(currentYear) + ' للرجوع فقط 🔒 — الإيداع في السنة الحالية', false); return; }
  const its = depItems(); if(!its.length){ showToast('اعمل حساب بنكي الأول وبعدين ودّع فيه', false); return; }
  const sel = document.getElementById('depSel'); sel.innerHTML = '';
  its.forEach(function(z){ const o = document.createElement('option'); o.value = z.id; o.textContent = (z.isSub ? '🗂 ' : '🏦 ') + z.name + (z.isSub ? ' (فرعي)' : (z.isAcc ? ' (أساسي)' : '')); sel.appendChild(o); });
  openDeposit(its[0]); document.getElementById('depPickRow').style.display = ''; sel.value = its[0].id;
}
function depPickChg(){ _depId = document.getElementById('depSel').value; depPrev(); depLog(); }
function openDeposit(x){
  if(capIsPast()){ showToast('سنة ' + toArabicDigits(currentYear) + ' للرجوع فقط 🔒 — الإيداع في السنة الحالية', false); return; }
  { const pr = document.getElementById('depPickRow'); if(pr) pr.style.display = 'none'; }
  _depId = x.id;
  document.getElementById('depAmt').value = ''; document.getElementById('depNote').value = ''; document.getElementById('depDate').value = dateToInputValue(Date.now());
  depPrev(); depLog(); document.getElementById('depOverlay').classList.add('open');
  try{ document.querySelector('#depOverlay .modal-box').scrollTop = 0; }catch(e){}
}
function closeDeposit(){ document.getElementById('depOverlay').classList.remove('open'); _depId = null; }
function depPrev(){
  const x = depAccGet(), el = document.getElementById('depPrev'), hd = document.getElementById('depAcc'); if(!x) return;
  hd.textContent = '🏦 ' + x.name + (x.isSub ? ' (حساب فرعي)' : (x.isAcc ? ' (حساب أساسي)' : ''));
  el.classList.remove('bad');
  const raw = Number(document.getElementById('depAmt').value) || 0, amt = cgInt(raw), cur = Number(x.amount) || 0;
  let t = 'الرصيد الحالي: ' + fmt(cur);
  if(raw > 0 && amt <= 0){ t = 'المبلغ لازم يكون جنيه صحيح على الأقل'; el.classList.add('bad'); }
  else if(amt > 0) t += '\nبعد الإيداع: ' + fmt(cgInt(cur + amt));
  el.textContent = t;
}
function depSave(){
  if(capIsPast()){ showToast('سنة ' + toArabicDigits(currentYear) + ' للرجوع فقط 🔒', false); return; }
  const x = depAccGet(); if(!x){ showToast('الحساب مش موجود', false); return; }
  const amt = cgInt(Number(document.getElementById('depAmt').value) || 0); if(!(amt > 0)){ showToast('اكتب مبلغ صحيح', false); return; }
  const date = document.getElementById('depDate').value || dateToInputValue(Date.now());
  if(date > dateToInputValue(Date.now())){ showToast('تاريخ الإيداع مينفعش يكون في المستقبل', false); return; }
  const t = new Date(date + 'T12:00:00').getTime(), id = uid(), note = document.getElementById('depNote').value.trim();
  x.amount = cgInt((Number(x.amount) || 0) + amt);
  if(!Array.isArray(x.chg)) x.chg = [];
  x.chg.push({id: id + 'd', t: t, delta: amt, dep: 1});
  if(!Array.isArray(data.moneyDeposits)) data.moneyDeposits = [];
  data.moneyDeposits.push({id: id, to: x.id, tn: x.name, amount: amt, date: date, note: note, ts: Date.now()});
  try{ autoIncSync(); }catch(e){}
  save(); try{ renderCapMoney(); }catch(e){} try{ renderCap(); }catch(e){} try{ renderZakat(); }catch(e){}
  document.getElementById('depAmt').value = ''; document.getElementById('depNote').value = ''; depPrev(); depLog();
  showToast('تم إيداع ' + fmt(amt) + ' في «' + x.name + '» ✅', true);
}
function depDel(id){
  if(capIsPast()){ showToast('سنة ' + toArabicDigits(currentYear) + ' للرجوع فقط 🔒', false); return; }
  const i = (data.moneyDeposits || []).findIndex(function(r){ return r.id === id; }); if(i < 0) return;
  const r = data.moneyDeposits[i], x = capRaw().find(function(z){ return z && z.id === r.to; });
  if(x){
    if((Number(x.amount) || 0) + 0.001 < r.amount){ showToast('رصيد «' + x.name + '» أقل من مبلغ الإيداع — اتصرف منه بعد كده، فمينفعش يتلغي', false); return; }
    x.amount = cgInt((Number(x.amount) || 0) - r.amount); if(Array.isArray(x.chg)) x.chg = x.chg.filter(function(c){ return c.id !== id + 'd'; });
  }
  data.moneyDeposits.splice(i, 1);
  save(); try{ renderCapMoney(); }catch(e){} try{ renderCap(); }catch(e){} try{ renderZakat(); }catch(e){}
  depPrev(); depLog(); showToast('اتلغى الإيداع ورجع الرصيد ✅', true);
}
function depLog(){
  const box = document.getElementById('depLog'); if(!box) return; box.innerHTML = '';
  const arr = (data.moneyDeposits || []).filter(function(r){ return r.to === _depId; }).slice().sort(function(a, b){ return String(b.date).localeCompare(String(a.date)) || (b.ts - a.ts); });
  if(!arr.length){ const e = document.createElement('div'); e.className = 'dep-empty'; e.textContent = 'لسه مفيش إيداعات في الحساب ده'; box.appendChild(e); return; }
  arr.forEach(function(r){
    const d = document.createElement('div'); d.className = 'dep-row';
    d.innerHTML = '<div class="dep-mid"><b></b><small></small></div><span class="dep-amt"></span><button type="button" class="dep-del" aria-label="إلغاء الإيداع">🗑</button>';
    d.children[0].children[0].textContent = '➕ إيداع'; d.children[0].children[1].textContent = cmoDayLbl(r.date) + (r.note ? ' · ' + r.note : '');
    d.children[1].textContent = '+' + fmt(r.amount);
    d.children[2].onclick = function(){ openConfirm('إلغاء الإيداع', 'تلغي إيداع ' + fmt(r.amount) + ' ويتخصم من رصيد الحساب؟', function(){ depDel(r.id); }, 'إلغاء الإيداع'); };
    box.appendChild(d);
  });
}
function closeCapMoney(){ document.getElementById('capMoneyOverlay').classList.remove('open'); mvAfterClose(); }
function addCapMoney(backChoice){
  const n = document.getElementById('cmName').value.trim(), amt = Number(document.getElementById('cmAmt').value) || 0;
  if(!n || amt <= 0){ showToast('من فضلك أدخل اسم ومبلغ صحيحين', false); return; }
  if(mvEd()){ const dv = document.getElementById('cmDate').value; if(dv && dv > mvInputDate()){ showToast('التاريخ لازم يكون في اليوم المعروض أو قبله', false); return; } }
  const rec = {name: n, amount: amt, cat: 'money', sub: _cmSub, date: inputValueToDate(document.getElementById('cmDate').value, Date.now())};
  const gv = document.getElementById('cmGrp').value; if(gv && _cmSub !== 'pension') rec.grp = gv;
  let payNew = ''; if(_cmSub === 'pension'){ const pv = (document.getElementById('cmPayAcc') || {}).value; if(pv){ rec.payAcc = pv; payNew = pv; } }
  const pgc0 = document.getElementById('cmPenGen'), wantGen = pgc0 ? !!pgc0.checked : true;
  { const zc = document.getElementById('cmZk'); if(zc && !zc.checked) rec.noZk = true; }
  if(_cmSub === 'bank'){ rec.rate = Number(document.getElementById('cmRate').value) || 0; const rv = document.getElementById('cmRem').value; rec.monthlyInt = (_cmRemTouched && rv !== '') ? Number(rv) || 0 : undefined; { const io = document.getElementById('cmIntOut'); rec.intKeep = (io && !io.checked) ? true : undefined; } }
  const wasEdit = !!_cmEditId;
  // ربط معاش بحساب لأول مرة: الشهور اللي استحقت من أول موعد بتتضاف لرصيد الحساب فورًا (لو أكتر من ١٢ شهر بنسأل الأول)
  const oldX = wasEdit ? capList().find(z=> z.id === _cmEditId) : null;
  const newLink = _cmSub === 'pension' && !!payNew && !(oldX && oldX.payAcc);
  const back = newLink ? penBackList(rec.date) : [];
  if(newLink && back.length > 12 && backChoice === undefined){
    openConfirm('المعاش ده استحق ' + toArabicDigits(back.length) + ' شهر', 'من أول موعد (' + formatDate(rec.date) + ') لحد النهارده استحق ' + toArabicDigits(back.length) + ' شهر = ' + fmt(back.length * cgInt(amt)) + '. تضيفهم كلهم لرصيد الحساب؟',
      ()=> addCapMoney('all'), 'ضيفهم كلهم', 'لا، من النهارده بس', ()=> addCapMoney('none'));
    return;
  }
  const today0 = new Date(new Date().getFullYear(), new Date().getMonth(), new Date().getDate()).getTime();
  const linkFrom = (backChoice === 'none') ? today0 : penStart({date: rec.date}).getTime();
  const nAdded = (newLink && backChoice !== 'none') ? back.length : 0;
  if(newLink){ rec.payFrom = linkFrom; rec.depBack = 1; }
  if(wasEdit){ const x = oldX; if(x){ const oldPay = x.payAcc; delete x.grp; delete x.rate; delete x.remInt; delete x.monthlyInt; delete x.intKeep; delete x.noZk; let penH0 = null, penOld = true, penF = penFutureFrom(); if(_cmSub === 'pension'){ penH0 = Array.isArray(x.penGenH) ? x.penGenH.slice() : []; if(!penH0.length && (x.penGen === true || x.penGen === false)) penH0.push({f: 0, v: x.penGen}); penOld = penGenAt(Object.assign({}, x, {penGenH: penH0}), penF, new Date(penF).getFullYear(), new Date(penF).getMonth()); } delete x.penGen; if(_cmSub === 'pension'){ delete x.payAcc; } rec.edAt = Date.now(); Object.assign(x, rec); if(_cmSub === 'pension'){ if(wantGen !== penOld || penH0.length){ const last = penH0[penH0.length - 1]; if(wantGen !== penOld){ if(last && last.f === penF) last.v = wantGen; else penH0.push({f: penF, v: wantGen}); } x.penGenH = penH0; } } } }
  else { if(_cmSub === 'pension') rec.penGenH = [{f: 0, v: wantGen}]; capList().push(Object.assign({id: uid()}, rec)); }
  try{ if(_cmSub === 'bank' || _cmSub === 'pension'){ const it2 = wasEdit ? oldX : capList()[capList().length - 1]; ovFormApply('cmNextOv', it2, wasEdit); } }catch(e){}
  try{ if(penDepositSync()) save(); }catch(e){}
  save(); cmReset(); renderCapMoney(); renderCap();
  showToast(wasEdit ? 'تم حفظ التعديل' : 'تمت الإضافة إلى ' + (_cmSub === 'bank' ? 'البنوك' : (_cmSub === 'pension' ? 'المعاشات' : 'النقدي')) + (nAdded ? ' — واتضاف ' + toArabicDigits(nAdded) + (nAdded === 1 ? ' شهر' : ' شهور') + ' (' + fmt(nAdded * cgInt(amt)) + ') لرصيد الحساب' : ''), true);
}

// ---- ذهب: اسم القطعة، العيار، الوزن، ثمن الجرام، إجمالي الثمن، التاريخ، زينة/ادخار
let _cgEditId = null, _cgUse = 'save', _cgFk = null, _cgFu = null;
const cgUseOf = x => x.use === 'jewel' ? 'jewel' : 'save';
const cgRound = v => Math.round(v * 100) / 100;
const cgInt = v => Math.round(Number(v) || 0);   // ذهب: بدون قروش

/* ===== 8490: بيع قطعة ذهب — المبلغ يتسجّل بس، أو يتحوّل لنقدي، أو يتودّع في حساب بنكي؛ والمبيعات بتتحسب في أرباح الذهب السنوية ===== */
var _gsId = null, _gsTo = 'none', _gsEd = null, _gsEdSale = null;
function gsSaleById(id){ return (Array.isArray(data.goldSales) ? data.goldSales : []).find(function(q){ return q && q.id === id; }); }
function gsPiece(){ if(_gsEd){ const sl = gsSaleById(_gsEd); return sl ? sl.piece : null; } return capRaw().find(function(z){ return z && z.id === _gsId; }); }
function gsBanks(){ try{ return depItems(); }catch(e){ return []; } }
function gsOpen(x, sale){
  if(capIsPast()){ showToast('سنة ' + toArabicDigits(currentYear) + ' للرجوع فقط 🔒 — البيع في السنة الحالية', false); return; }
  _gsId = x.id; _gsTo = 'none'; _gsEd = sale ? sale.id : null;
  document.getElementById('gsTtl').textContent = sale ? '✏️ تعديل البيع' : '🏷️ بيع قطعة ذهب'; document.getElementById('gsSaveBtn').textContent = sale ? '💾 حفظ التعديل' : '🏷️ بيع';
  const cost = cgInt(x.amount), cp = glSellPpg(x.karat), nowV = cp > 0 ? cgInt((Number(x.grams) || 0) * cp) : 0;
  document.getElementById('gsInfo').innerHTML = '';
  { const i = document.getElementById('gsInfo'), b = document.createElement('b'), s1 = document.createElement('small'), s2 = document.createElement('small');
    b.textContent = (cgUseOf(x) === 'jewel' ? '💍 ' : '🪙 ') + x.name;
    [['عيار ' + toArabicDigits(x.karat || '')], [fmt(x.grams) + ' جم'], ['شراء ' + fmt(cost)]].forEach(function(a){ const sp = document.createElement('span'); sp.style.cssText = 'display:inline-block;margin:0 7px;'; sp.textContent = a[0]; s1.appendChild(sp); });
    s2.textContent = nowV > 0 ? 'قيمتها الآن بسعر البيع: ' + fmt(nowV) : 'سعر الذهب الحالي مش متاح — اكتب مبلغ البيع بنفسك';
    i.appendChild(b); i.appendChild(s1); i.appendChild(document.createElement('br')); i.appendChild(s2); }
  document.getElementById('gsAmt').value = sale ? sale.amount : (nowV > 0 ? nowV : ''); document.getElementById('gsPpg').value = sale ? (sale.ppgSell || '') : (cp > 0 ? cp : '');
  const dt = document.getElementById('gsDate'); dt.value = sale ? sale.date : dateToInputValue(Date.now()); dt.max = dateToInputValue(Date.now());
  const sel = document.getElementById('gsBankSel'); sel.innerHTML = '';
  gsBanks().forEach(function(z){ const o = document.createElement('option'); o.value = z.id; o.textContent = (z.isSub ? '🗂 ' : '🏦 ') + z.name + (z.isSub ? ' (فرعي)' : (z.isAcc ? ' (أساسي)' : '')); sel.appendChild(o); });
  gsDest(sale && (sale.to === 'cash' || (sale.to === 'bank' && gsBanks().length)) ? sale.to : 'none'); if(sale && sale.to === 'bank'){ try{ sel.value = sale.toId; }catch(e){} gsPrev(); }
  document.getElementById('gsOverlay').classList.add('open');
  try{ document.querySelector('#gsOverlay .modal-box').scrollTop = 0; }catch(e){}
}
function closeGoldSell(){ document.getElementById('gsOverlay').classList.remove('open'); _gsId = null; _gsEd = null; }
function gsFromPpg(){ const x = gsPiece(); if(!x) return; const g = Number(x.grams) || 0, p = Number(document.getElementById('gsPpg').value) || 0; document.getElementById('gsAmt').value = (p > 0 && g > 0) ? cgInt(g * p) : ''; gsPrev(); }
function gsFromAmt(){ const x = gsPiece(); if(!x) return; const g = Number(x.grams) || 0, a = Number(document.getElementById('gsAmt').value) || 0; document.getElementById('gsPpg').value = (a > 0 && g > 0) ? Math.round(a / g * 100) / 100 : ''; gsPrev(); }
function gsDest(d){
  if(d === 'bank' && !gsBanks().length){ showToast('اعمل حساب بنكي الأول في «أموال» وبعدين حوّل له', false); return; }
  _gsTo = d;
  ['none', 'cash', 'bank'].forEach(function(k){ const b = document.getElementById('gsD_' + k); if(b) b.classList.toggle('on', k === d); });
  document.getElementById('gsBankRow').style.display = d === 'bank' ? '' : 'none';
  gsPrev();
}
function gsPrev(){
  const x = gsPiece(), el = document.getElementById('gsPrev'); if(!x || !el) return;
  el.classList.remove('bad');
  const raw = Number(document.getElementById('gsAmt').value) || 0, amt = cgInt(raw), cost = cgInt(x.amount);
  if(raw > 0 && amt <= 0){ el.textContent = 'المبلغ لازم يكون جنيه صحيح على الأقل'; el.classList.add('bad'); return; }
  if(!(amt > 0)){ el.textContent = 'اكتب مبلغ البيع'; return; }
  const pl = amt - cost;
  let t = (pl >= 0 ? '✅ ربح البيع ' : '🔻 خسارة البيع ') + glSigned(pl) + (cost > 0 ? ' (' + (pl >= 0 ? '+' : '−') + fmt(Math.abs(Math.round(pl / cost * 1000) / 10)) + '٪)' : '');
  if(_gsTo === 'cash') t += '\nهيتضاف ' + fmt(amt) + ' في «أموال ← نقدي»';
  else if(_gsTo === 'bank'){ const z = gsBanks().find(function(q){ return q.id === document.getElementById('gsBankSel').value; }); t += z ? '\nهيتودّع ' + fmt(amt) + ' في «' + z.name + '»' : ''; }
  else t += '\nالمبلغ هيتسجّل بس من غير ما يتضاف لأي حساب';
  el.textContent = t;
}
function gsSave(){
  if(capIsPast()){ showToast('سنة ' + toArabicDigits(currentYear) + ' للرجوع فقط 🔒', false); return; }
  const x = gsPiece(); if(!x){ showToast('القطعة مش موجودة', false); return; }
  const amt = cgInt(Number(document.getElementById('gsAmt').value) || 0); if(!(amt > 0)){ showToast('اكتب مبلغ بيع صحيح', false); return; }
  const date = document.getElementById('gsDate').value || dateToInputValue(Date.now());
  if(date > dateToInputValue(Date.now())){ showToast('تاريخ البيع مينفعش يكون في المستقبل', false); return; }
  let acc = null; if(_gsTo === 'bank'){ acc = gsBanks().find(function(q){ return q.id === document.getElementById('gsBankSel').value; }); if(!acc){ showToast('اختار الحساب البنكي', false); return; } }
  if(_gsEd){ gsEditDo(_gsEd, amt, date, _gsTo, acc ? acc.id : ''); return; }
  const destTxt = _gsTo === 'cash' ? 'ويتضاف في النقدي' : (_gsTo === 'bank' ? 'ويتودّع في «' + acc.name + '»' : 'ويتسجّل بس');
  openConfirm('بيع القطعة', 'تبيع «' + x.name + '» (' + fmt(x.grams) + ' جم) بمبلغ ' + fmt(amt) + ' ' + destTxt + '؟ القطعة هتتشال من الذهب.', function(){ gsDo(x.id, amt, date, _gsTo, acc ? acc.id : ''); }, 'بيع');
}
/* المبلغ: بيتحط في النقدي أو بيتودّع في الحساب البنكي (وبيتسجّل في سجل البيع علشان يتعكس لو اتعدّل أو اتلغى) */
function gsApplyMoney(sl, accId){
  const amt = sl.amount; sl.toId = ''; sl.depId = ''; sl.toName = '';
  if(sl.to === 'cash'){
    const cid = uid(); capRaw().push({id: cid, name: '🏷️ بيع ' + sl.name, amount: amt, cat: 'money', sub: 'cash', date: sl.t, gsId: sl.id}); sl.toId = cid; sl.toName = 'نقدي';
  } else if(sl.to === 'bank'){
    const a = capRaw().find(function(z){ return z && z.id === accId; });
    if(a){
      const did = uid(); a.amount = cgInt((Number(a.amount) || 0) + amt);
      if(!Array.isArray(a.chg)) a.chg = [];
      a.chg.push({id: did + 'd', t: sl.t, delta: amt, dep: 1});
      if(!Array.isArray(data.moneyDeposits)) data.moneyDeposits = [];
      data.moneyDeposits.push({id: did, to: a.id, tn: a.name, amount: amt, date: sl.date, note: 'بيع ' + sl.name, ts: Date.now(), gsId: sl.id});
      sl.toId = a.id; sl.depId = did; sl.toName = a.name;
    } else sl.to = 'none';
  }
}
function gsRevMoney(sl){
  if(sl.to === 'cash'){ const i = capRaw().findIndex(function(z){ return z && z.id === sl.toId; }); if(i >= 0) capRaw().splice(i, 1); return true; }
  if(sl.to === 'bank'){
    const a = capRaw().find(function(z){ return z && z.id === sl.toId; }), di = (data.moneyDeposits || []).findIndex(function(r){ return r.id === sl.depId; });
    if(di >= 0){
      if(a){
        if((Number(a.amount) || 0) + 0.001 < sl.amount){ showToast('رصيد «' + a.name + '» أقل من مبلغ البيع — اتصرف منه، فمينفعش يتعدّل أو يتلغي', false); return false; }
        a.amount = cgInt((Number(a.amount) || 0) - sl.amount); if(Array.isArray(a.chg)) a.chg = a.chg.filter(function(c){ return c.id !== sl.depId + 'd'; });
      }
      data.moneyDeposits.splice(di, 1);
    }
  }
  return true;
}
function gsRefresh(){ try{ renderCapGold(); }catch(e){} try{ renderCap(); }catch(e){} try{ renderCapMoney(); }catch(e){} try{ renderZakat(); }catch(e){} }
function gsDo(pid, amt, date, to, accId){
  const x = capRaw().find(function(z){ return z && z.id === pid; }); if(!x) return;
  const t = inputValueToDate(date, Date.now());
  const sale = {piece: JSON.parse(JSON.stringify(x)), ppgSell: (Number(x.grams) > 0 ? Math.round(amt / Number(x.grams) * 100) / 100 : 0), id: uid(), pid: x.id, name: x.name, karat: x.karat, grams: Number(x.grams) || 0, cost: cgInt(x.amount), buyT: opsMs(x.date) || 0, use: cgUseOf(x), amount: amt, date: date, t: t, ts: Date.now(), to: to};
  gsApplyMoney(sale, accId);
  if(!Array.isArray(data.goldSales)) data.goldSales = [];
  data.goldSales.push(sale);
  data.capital = capRaw().filter(function(z){ return z.id !== pid; });
  try{ if(_cgEditId === pid) cgReset(); }catch(e){}
  try{ autoIncSync(); }catch(e){}
  save(); closeGoldSell(); gsRefresh();
  showToast('تم بيع «' + x.name + '» بمبلغ ' + fmt(amt) + (sale.to === 'cash' ? ' واتضاف للنقدي ✅' : (sale.to === 'bank' ? ' واتودّع في الحساب ✅' : ' ✅')), true);
}
function gsEditDo(sid, amt, date, to, accId){
  const sl = gsSaleById(sid); if(!sl) return;
  if(!gsRevMoney(sl)) return;
  sl.amount = amt; sl.date = date; sl.t = inputValueToDate(date, Date.now()); sl.to = to; sl.edAt = Date.now();
  sl.ppgSell = (Number(sl.grams) > 0 ? Math.round(amt / Number(sl.grams) * 100) / 100 : 0);
  gsApplyMoney(sl, accId);
  try{ autoIncSync(); }catch(e){}
  save(); closeGoldSell(); gsRefresh(); showToast('تم تعديل البيع ✅', true);
}
function gsUndo(sid){
  const sl = gsSaleById(sid); if(!sl) return;
  if(!gsRevMoney(sl)) return;
  if(sl.piece && !capRaw().some(function(z){ return z && z.id === sl.piece.id; })) capRaw().push(JSON.parse(JSON.stringify(sl.piece)));
  data.goldSales = (data.goldSales || []).filter(function(q){ return q.id !== sid; });
  try{ autoIncSync(); }catch(e){}
  save(); gsRefresh(); showToast('اتلغى البيع ورجعت القطعة للذهب ✅', true);
}

/* 8491: سطر التاريخ والوقت: كل واحد فيهم متماسك (ما يتقطعش على سطرين) */
function gsDtLine(ts, tm, lead){
  const el = document.createElement('small'); el.className = 'pc-date';
  let d = ''; try{ d = new Date(ts).toLocaleDateString(dateLocale(), {day: 'numeric', month: 'long', year: 'numeric'}); }catch(e){ try{ d = formatDate(ts); }catch(e2){} }
  const add = function(t){ const sp = document.createElement('span'); sp.textContent = t; el.appendChild(sp); };
  add((lead ? lead + ' ' : '') + d); if(tm) add('🕒 ' + tm);
  return el;
}
/* 8491: كارت قطعة اتباعت: بيفضل في القايمة بعلامة ✕ كبيرة وبيكتب «تم البيع بمبلغ …» */
function gsSoldCard(p){
  const s = p.__sale, cost = cgInt(s.cost), amt = cgInt(s.amount), pl = amt - cost, pc = cost > 0 ? pl / cost * 100 : 0;
  const d = document.createElement('div'); d.className = 'gi-row gd-pc sold ' + (cgUseOf(p) === 'jewel' ? 'jw' : 'sv'); d.dataset.id = p.id; d.dataset.grp = p.grp || '';
  d.innerHTML = '<div class="pc-top"><span class="pc-ic"></span><div class="pc-nm"><b class="pc-name"></b><small class="pc-tags"></small></div><b class="pc-val"></b><div class="pc-acts"><button type="button">✏️</button><button type="button">🗑</button><button type="button" class="pc-sell" aria-label="تعديل البيع">🏷️</button></div></div><div class="pc-soldmsg"></div><div class="pc-grid"></div>';
  d.querySelector('.pc-ic').textContent = cgUseOf(p) === 'jewel' ? '💍' : '🪙';
  d.querySelector('.pc-name').textContent = p.name;
  d.querySelector('.pc-tags').textContent = 'عيار ' + toArabicDigits(p.karat || '') + ' · ' + fmt(p.grams) + ' جم · ' + (cgUseOf(p) === 'jewel' ? 'زينة' : 'ادخار');
  if(p.date) d.querySelector('.pc-nm').appendChild(gsDtLine(p.date, entryTimeTxt(p), '🛒 اشتريت'));
  d.querySelector('.pc-val').textContent = fmt(amt);
  let tmS = ''; try{ tmS = s.ts ? clkFmt(s.ts, false) : ''; }catch(e){}
  const m = d.querySelector('.pc-soldmsg'), mb = document.createElement('b'); mb.textContent = '✖ تم البيع بمبلغ ' + fmt(amt); m.appendChild(mb);
  m.appendChild(gsDtLine(s.t, tmS, '🏷️ بيعت'));
  const dest = s.to === 'cash' ? 'اتضاف في النقدي' : (s.to === 'bank' ? 'اتودّع في «' + (s.toName || 'الحساب') + '»' : 'اتسجّل بس'); const ds = document.createElement('small'); ds.textContent = dest; ds.className = 'pc-date'; m.appendChild(ds);
  const grid = d.querySelector('.pc-grid');
  const cell = function(cls, lb, big, sm){ const c = document.createElement('div'); c.className = 'pc-c ' + cls; const l = document.createElement('small'); l.textContent = lb; const bb = document.createElement('b'); bb.textContent = big; c.appendChild(l); c.appendChild(bb); if(sm){ const em = document.createElement('em'); em.textContent = sm; c.appendChild(em); } grid.appendChild(c); };
  cell('buy', '🛒 الشراء', fmt(cost), p.ppg ? fmt(cgInt(p.ppg)) + '/جم' : '');
  cell('now', '🏷️ البيع', fmt(amt), s.ppgSell ? fmt(cgInt(s.ppgSell)) + '/جم' : '');
  cell('pl ' + (pl >= 0 ? 'gl-pos' : 'gl-neg'), pl >= 0 ? '✅ الربح' : '🔻 الخسارة', glSigned(pl), (pl >= 0 ? '+' : '−') + fmt(Math.abs(Math.round(pc * 10) / 10)) + '٪');
  const acts = d.querySelectorAll('.pc-acts button');
  acts[0].onclick = function(){   // ✏️ تعديل بيانات القطعة (الاسم/العيار/الوزن/السعر/التاريخ)
    _cgEditId = p.id; _gsEdSale = s.id;
    document.getElementById('cgName').value = p.name; document.getElementById('cgKarat').value = String(p.karat || 21);
    document.getElementById('cgGramsIn').value = p.grams || ''; document.getElementById('cgPpg').value = p.ppg || '';
    document.getElementById('cgDate').value = dateToInputValue(p.date || Date.now());
    _cgFormOpen = true; setCgUse(cgUseOf(p)); fillGrpSel('cgGrp', 'gold', p.grp || '');
    document.getElementById('cgSaveBtn').textContent = '💾 حفظ التعديل'; cgCalc();
    document.getElementById('cgName').scrollIntoView({block: 'center'});
  };
  acts[1].onclick = function(){ openConfirm('حذف كارت البيع', 'هيتلغي البيع: «' + p.name + '» هترجع للذهب' + (s.to === 'cash' ? ' والمبلغ يتشال من النقدي' : (s.to === 'bank' ? ' والمبلغ يتشال من «' + (s.toName || 'الحساب') + '»' : '')) + '، والكارت يتمسح. متأكد؟', function(){ gsUndo(s.id); }, 'إلغاء البيع'); };
  acts[2].onclick = function(){ gsOpen(p, s); };   // 🏷️ تعديل البيع (المبلغ / سعر الجرام / التاريخ / الوجهة)
  return d;
}
function goldPieces(){ const mv = mvPast(); return (mv ? mv.list : capList()).filter(x=> capCatOf(x) === 'gold'); }
function goldKaratStats(arr){
  const o = {24:0, 21:0, 18:0, other:0};
  arr.forEach(x=>{ const k = Number(x.karat) || 0, g = Number(x.grams) || 0; if(k === 24 || k === 21 || k === 18) o[k] += g; else o.other += g; });
  return o;
}
var _cgFormOpen = false;
function setCgUse(u){
  _cgUse = u;
  document.getElementById('cgUseJewel').classList.toggle('active', _cgFormOpen && u === 'jewel');
  document.getElementById('cgUseSave').classList.toggle('active', _cgFormOpen && u === 'save');
  document.getElementById('cgForm').style.display = _cgFormOpen ? '' : 'none';
}
function cgUseTap(u){
  if(_cgFormOpen && _cgUse === u){ cgReset(); return; }   // دوسة تانية على نفس الزرار = إخفاء النموذج
  _cgFormOpen = true; setCgUse(u);
  setTimeout(()=>{ const f = document.getElementById('cgForm'); if(f) f.scrollIntoView({behavior:'auto', block:'nearest'}); }, 60);
}
function setCgFk(k){ _cgFk = (k === _cgFk) ? null : k; renderCapGold(); }
function setCgFu(u){ _cgFu = (u === _cgFu) ? null : u; renderCapGold(); }
function cgCalc(){
  const g = Number(document.getElementById('cgGramsIn').value) || 0, pr = Number(document.getElementById('cgPpg').value) || 0;
  document.getElementById('cgCalcTotal').textContent = fmt(cgInt(g * pr));
}
function cgReset(){
  _cgEditId = null; _gsEdSale = null; _cgFormOpen = false;
  ['cgName','cgGramsIn','cgPpg'].forEach(id=> document.getElementById(id).value = '');
  document.getElementById('cgKarat').value = '21';
  document.getElementById('cgDate').value = mvInputDate();
  document.getElementById('cgSaveBtn').textContent = '＋ إضافة';
  setCgUse('save'); fillGrpSel('cgGrp', 'gold', '');
  cgCalc();
}

// ---- سعر الذهب الحالي من الإنترنت (بيتحدّث أول ما التطبيق يفتح) + حساب الربح
var GL_KEY = 'masrofati_gold_live_v1', GL_ADJ_KEY = 'masrofati_gold_adj_v1', GL_OZ = 31.1034768;
var _gl = null, _glAdj = {adj: 0, manual: 0, sarUsd: 0, usdManual: 0, spread: 1, spreadSet: false}, _glBusy = false, _glInfoOpen = false;
try{ _gl = JSON.parse(localStorage.getItem(GL_KEY)) || null; }catch(e){}
try{ _glAdj = Object.assign({adj: 0, manual: 0, sarUsd: 0, usdManual: 0, spread: 1, spreadSet: false}, JSON.parse(localStorage.getItem(GL_ADJ_KEY)) || {}); }catch(e){}
function glSigned(v){ v = cgInt(v); return (v > 0 ? '+' : (v < 0 ? '−' : '')) + fmt(Math.abs(v)); }
function glF2(v){ return (Number(v) || 0).toLocaleString(DIGITS_MODE === 'en' ? 'en-US' : 'ar-EG', {minimumFractionDigits: 2, maximumFractionDigits: 2}); }
function glTmS(ts){ try{ return new Date(ts).toLocaleTimeString(DIGITS_MODE === 'en' ? 'en-US' : 'ar-EG', {hour: '2-digit', minute: '2-digit', second: '2-digit'}); }catch(e){ return ''; } }
function glTm(ts){ try{ return new Date(ts).toLocaleTimeString(DIGITS_MODE === 'en' ? 'en-US' : 'ar-EG', {hour: '2-digit', minute: '2-digit'}); }catch(e){ return ''; } }
// دولار البنوك المستخدم: اليدوي لو مكتوب، وإلا آخر سعر بيع من البنوك المصرية
function glRate(){ if(_glAdj && Number(_glAdj.usdManual) > 0) return Number(_glAdj.usdManual); return (_gl && _gl.rate > 0) ? _gl.rate : 0; }
// دولار الصاغة المستخدم: اليدوي لو مكتوب، وإلا التلقائي (محسوب من سعر عيار 24 في الصاغة ÷ جرام الأونصة بالدولار)
function glSarEff(){
  if(_glAdj && Number(_glAdj.sarUsd) > 0) return {v: Number(_glAdj.sarUsd), mode: 'manual'};
  if(_gl && _gl.autoSar > 0 && _gl.usd > 0) return {v: (_gl.autoSarPx > 0 ? _gl.autoSarPx : _gl.autoSar), mode: 'auto'};
  return {v: 0, mode: ''};
}
function glBase24(){
  if(_glAdj && Number(_glAdj.manual) > 0) return Number(_glAdj.manual);
  const se = glSarEff();
  if(se.v > 0 && _gl && _gl.usd > 0) return _gl.usd / GL_OZ * se.v;   // جرام 24 = السعر العالمي للجرام بالدولار × دولار الصاغة
  const r = glRate(), adj = (Number(_glAdj && _glAdj.adj) || 0) / 100;
  if(r > 0 && _gl && _gl.usd > 0) return _gl.usd / GL_OZ * r * (1 + adj);   // بدولار البنوك
  if(_gl && _gl.p24 > 0) return _gl.p24 * (1 + adj);
  return 0;
}
function glSpreadEff(){
  if(_glAdj && _glAdj.spreadSet) return Math.max(0, Number(_glAdj.spread) || 0);
  if(_gl && typeof _gl.spreadAuto === 'number' && _gl.spreadAuto >= 0) return _gl.spreadAuto;
  return Math.max(0, _glAdj && _glAdj.spread !== undefined ? (Number(_glAdj.spread) || 0) : 1);
}
function glSellPpg(karat){ const base = glBase24(), k = Number(karat) || 0; return (base > 0 && k > 0) ? cgInt(base * k / 24 * (1 - glSpreadEff() / 100)) : 0; }
function glPpg(karat){ const b = glBase24(), k = Number(karat) || 0; return (b > 0 && k > 0) ? cgInt(b * k / 24) : 0; }
function goldPnl(){
  const arr = goldPieces(); let buy = 0, now = 0;
  arr.forEach(x=>{ buy += cgInt(x.amount); now += cgInt((Number(x.grams) || 0) * glSellPpg(x.karat)); });
  const ok = glBase24() > 0 && arr.length > 0;
  return {ok, buy: cgInt(buy), now: cgInt(now), pnl: cgInt(now - buy), pct: buy > 0 ? (now - buy) / buy * 100 : 0};
}
async function glFetchJson(url){
  const c = new AbortController(), t = setTimeout(()=> c.abort(), 9000);
  try{ const r = await fetch(url, {cache: 'no-store', signal: c.signal}); if(!r.ok) throw new Error('HTTP ' + r.status); return await r.json(); }
  finally{ clearTimeout(t); }
}
// ===== مصادر الأسعار: الذهب العالمي لحظي + دولار البنوك المصرية + سعر الصاغة =====
var GL_SCRAPE_MS = 3 * 60 * 1000, _glScrapeTs = 0;
var GL_PROXIES = [
  function(u){ return 'https://corsproxy.io/?url=' + encodeURIComponent(u); },
  function(u){ return 'https://api.allorigins.win/raw?url=' + encodeURIComponent(u); },
  function(u){ return 'https://api.codetabs.com/v1/proxy/?quest=' + encodeURIComponent(u); }
];
// بنجيب الصفحة مباشرة، ولو المتصفح منعها (CORS) بنجرّب وسطاء بالتوازي وناخد أسرع رد سليم
async function glFetchText(url){
  const tries = [url].concat(GL_PROXIES.map(function(f){ return f(url); }));
  const one = async function(u){
    const c = new AbortController(), t = setTimeout(function(){ c.abort(); }, 9000);
    try{ const r = await fetch(u, {cache: 'no-store', signal: c.signal}); if(!r.ok) throw new Error('HTTP'); const tx = await r.text(); if(!tx || tx.length < 800) throw new Error('short'); return tx; }
    finally{ clearTimeout(t); }
  };
  if(typeof Promise.any === 'function') return Promise.any(tries.map(one));
  for(const u of tries){ try{ return await one(u); }catch(e){} }
  throw new Error('fetch failed');
}
function glArNum(s){ return String(s || '').replace(/[٠-٩]/g, function(d){ return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); }).replace(/٫/g, '.').replace(/[٬،]/g, ','); }
function glHtmlText(html){
  let t = '';
  html = String(html).replace(/<br\s*\/?>/gi, ' ').replace(/></g, '> <');
  try{ const d = new DOMParser().parseFromString(html, 'text/html'); d.querySelectorAll('script,style,noscript,svg').forEach(function(n){ n.remove(); }); t = d.body ? d.body.textContent : ''; }
  catch(e){ t = html.replace(/<[^>]+>/g, ' '); }
  return glArNum(t).replace(/\s+/g, ' ');
}
// أول رقمين عشريين (شراء/بيع) بعد اسم العملة؛ الأصغر شراء والأكبر بيع
function glParseUsd(text, labels){
  for(const lb of labels){
    let from = 0;
    for(let n = 0; n < 8; n++){
      const i = text.indexOf(lb, from); if(i < 0) break; from = i + lb.length;
      const nums = (text.substr(from, 180).match(/\b\d{2,3}\.\d{1,4}\b/g) || []).map(Number).filter(function(v){ return v >= 20 && v <= 200; }).slice(0, 2);
      if(nums.length === 2){ const buy = Math.min(nums[0], nums[1]), sell = Math.max(nums[0], nums[1]); if((sell - buy) / sell <= 0.02) return {buy: buy, sell: sell}; }
    }
  }
  return null;
}
var GL_USD_SRC = [
  {id: 'isagha', n: 'iSagha', urls: ['https://market.isagha.com/prices/currencies'], labels: ['الدولار الأمريكي']}
];
// ترتيب أولوية دولار البنوك (الرسمي): الأهلي ← مصر ← القاهرة ← العربي الأفريقي ← iSagha (آخر حاجة). بنستخدم أول مصدر متاح بس، من غير متوسط ولا خلط بين المصادر
var GL_USD_ORDER = ['bk-nbe', 'bk-misr', 'bk-cairo', 'bk-aaib', 'isagha'];
var GL_SARF = 'https://sarflive.com/currencies/usd';
var GL_BANKS = [
  {id: 'bk-nbe', n: 'البنك الأهلي', keys: ['البنك الاهلي المصري']},
  {id: 'bk-misr', n: 'بنك مصر', keys: ['بنك مصر']},
  {id: 'bk-cairo', n: 'بنك القاهرة', keys: ['بنك القاهره']},
  {id: 'bk-aaib', n: 'العربي الأفريقي', keys: ['البنك العربي الافريقي الدولي', 'العربي الافريقي']}
];
function glNorm(s){ return String(s).replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه'); }
// بنقرا شراء/بيع كل بنك من جدول أسعار البنوك (الأهلي، مصر، القاهرة، العربي الأفريقي)
function glParseBanks(text){
  const t = glNorm(text), out = [];
  GL_BANKS.forEach(function(b){
    let found = null;
    for(const k of b.keys){
      let from = 0;
      for(let i = 0; i < 10 && !found; i++){
        const ix = t.indexOf(k, from); if(ix < 0) break; from = ix + k.length;
        const nums = (t.substr(from, 70).match(/\b\d{2,3}\.\d{1,4}\b/g) || []).map(Number).filter(function(v){ return v >= 20 && v <= 200; }).slice(0, 2);
        if(nums.length === 2){ const buy = Math.min(nums[0], nums[1]), sell = Math.max(nums[0], nums[1]); if((sell - buy) / sell <= 0.02) found = {buy: buy, sell: sell}; }
      }
      if(found) break;
    }
    if(found) out.push({id: b.id, n: b.n, buy: found.buy, sell: found.sell});
  });
  return out;
}
async function glScrapeIsaghaUsd(){
  for(const sr of GL_USD_SRC){
    for(const u of sr.urls){
      try{ const r = glParseUsd(glHtmlText(await glFetchText(u)), sr.labels); if(r) return {id: sr.id, n: sr.n, buy: r.buy, sell: r.sell}; }catch(e){}
    }
  }
  return null;
}
/* 8494: مواقع دولار البنوك (بالأولوية): موقع الأهلي ← موقع بنك مصر ← جدول sarflive ← iSagha */
var GL_NBE_URL = 'https://www.nbe.com.eg/NBE/E';
var GL_MISR_URL = 'https://www.banquemisr.com/ar-EG/CAPITAL-MARKETS/Exchange-Rates-and-Currencies';
var GL_USD_LABELS = ['دولار أمريكي', 'دولار امريكي', 'الدولار الأمريكي', 'الدولار الامريكي', 'USD'];
async function glScrapeNbe(){
  const r = glParseUsd(glHtmlText(await glFetchText(GL_NBE_URL)), GL_USD_LABELS);
  return r ? {id: 'bk-nbe', n: 'البنك الأهلي (موقع البنك)', buy: r.buy, sell: r.sell} : null;
}
async function glScrapeMisr(){
  const r = glParseUsd(glHtmlText(await glFetchText(GL_MISR_URL)), GL_USD_LABELS);
  return r ? {id: 'bk-misr', n: 'بنك مصر (موقع البنك)', buy: r.buy, sell: r.sell} : null;
}
async function glScrapeSarfList(){ return glParseBanks(glHtmlText(await glFetchText(GL_SARF))); }
async function glScrapeBank(){
  const rs = await Promise.all([glScrapeNbe().catch(function(){ return null; }), glScrapeMisr().catch(function(){ return null; }), glScrapeSarfList().catch(function(){ return null; })]);
  const out = [], put = function(x){ if(x && !out.some(function(o){ return o.id === x.id; })) out.push(x); };
  put(rs[0]); put(rs[1]); (rs[2] || []).forEach(put);   // الأولوية: موقع البنك نفسه، بعده sarflive
  if(!out.length){ const is = await glScrapeIsaghaUsd(); if(is) out.push(is); }   // iSagha آخر مصدر
  return out;
}
function glMedian(a){ const x = a.slice().sort(function(p, q){ return p - q; }), m = x.length >> 1; return x.length % 2 ? x[m] : (x[m - 1] + x[m]) / 2; }
// الدولار الرسمي: أول مصدر متاح بالترتيب (الأهلي ← مصر ← القاهرة ← العربي الأفريقي ← iSagha)
// حارس واحد بس: لو بنك سعره بعيد أكتر من ٣٪ عن وسيط باقي البنوك المقروءة (بنكين على الأقل) يبقى غالبًا قراءة غلط فنعدّي للي بعده
function glPickBank(list){
  if(!list || !list.length) return null;
  const bks = list.filter(function(x){ return x.id.indexOf('bk-') === 0; }), skipped = [];
  const nameOf = function(id){ const b = GL_BANKS.find(function(z){ return z.id === id; }); return b ? b.n : 'iSagha'; };
  for(const id of GL_USD_ORDER){
    const x = list.find(function(z){ return z.id === id; });
    if(!x){ skipped.push(nameOf(id) + ' مش متاح'); continue; }
    if(id.indexOf('bk-') === 0){
      const oth = bks.filter(function(o){ return o.id !== id; });
      if(oth.length >= 2){ const med = glMedian(oth.map(function(o){ return o.sell; })); if(Math.abs(x.sell - med) / med > 0.03){ skipped.push(x.n + ' سعره بعيد عن باقي البنوك'); continue; } }
    }
    return {buy: x.buy, sell: x.sell, src: x.n + (skipped.length ? ' — بدل: ' + skipped.join('، ') : '')};
  }
  const f = GL_USD_ORDER.map(function(id){ return list.find(function(z){ return z.id === id; }); }).find(Boolean);   // كلهم استُبعدوا بالحارس: ناخد أول واحد بالأولوية
  return f ? {buy: f.buy, sell: f.sell, src: f.n} : null;
}
// سعر عيار 24 (بيع/شراء التاجر) وأونصة الذهب: المصدر الأول iSagha (نفس أسعار تطبيق آي صاغة) وبعده eDahab احتياطي
async function glScrapeIsagha(){
  const num = function(x){ return Number(String(x).replace(/,/g, '')); };
  const tx = glHtmlText(await glFetchText('https://market.isagha.com/prices'));
  let sell = 0, buy = 0, m = tx.match(/عيار\s*24\s*([\d,.]+)\s*ج\.م\s*([\d,.]+)\s*ج\.م\s*([\d,.]+)\s*ج\.م/);
  if(m){ sell = num(m[1]); buy = num(m[3]); }
  else { m = tx.match(/عيار\s*24[^\d]{0,60}?([\d,]+(?:\.\d+)?)\s*ج\.م/); if(m) sell = num(m[1]); }
  // أوقية الذهب: نقرا سعر «بيع» بالظبط (نفس اللي iSagha بيحسب بيه)، ولو الشكل اتغيّر نرجع لأول رقم بالدولار
  let o = tx.match(/أوقية الذهب[^\d]{0,12}[\d,]+(?:\.\d+)?\s*\$\s*بيع\s*([\d,]+(?:\.\d+)?)\s*\$/);
  if(!o) o = tx.match(/أوقية الذهب[^\d]{0,12}([\d,]+(?:\.\d+)?)\s*\$/);
  const oz = o ? num(o[1]) : 0;
  const st = tx.match(/آخر تحديث:\s*(\d{1,2}\s+\S+\s+\d{4}\s*-\s*\d{1,2}:\d{2}\s*[صم])/);
  return (sell > 1000 && oz > 500) ? {sell: sell, buy: (buy > 0 && buy < sell) ? buy : 0, oz: oz, src: 'iSagha', stamp: st ? st[1] : '', stampMs: st ? glParseStamp(st[1]) : 0} : null;
}
async function glScrapeEdahab(){
  const num = function(x){ return Number(String(x).replace(/,/g, '')); };
  const tx = glHtmlText(await glFetchText('https://edahabapp.com/'));
  const m = tx.match(/الذهب عيار\s*24\s*:?\s*بيع\s*:?\s*([\d,.]+)\s*جنيه\s*شراء\s*:?\s*([\d,.]+)/);
  const o = tx.match(/سعر الأوقية[^\d]{0,25}([\d,.]+)/);
  if(m){ const sell = num(m[1]), buy = num(m[2]), oz = o ? num(o[1]) : 0; if(sell > 1000 && oz > 500) return {sell: sell, buy: (buy > 0 && buy < sell) ? buy : 0, oz: oz, src: 'eDahab'}; }
  return null;
}
async function glScrapeSagha(){
  try{ const r = await glScrapeIsagha(); if(r) return r; }catch(e){}
  try{ const r = await glScrapeEdahab(); if(r) return r; }catch(e){}
  return null;
}
// جلب JSON من مصدر خارجي: مباشرة، ولو المتصفح منعه (CORS) بنجرّب وسطاء بالتوازي
async function glFetchJsonAny(url){
  const tries = [url].concat(GL_PROXIES.map(function(f){ return f(url); }));
  const one = async function(u){
    const c = new AbortController(), t = setTimeout(function(){ c.abort(); }, 7000);
    try{ const r = await fetch(u, {cache: 'no-store', signal: c.signal}); if(!r.ok) throw new Error('HTTP'); return JSON.parse(await r.text()); }
    finally{ clearTimeout(t); }
  };
  if(typeof Promise.any === 'function') return Promise.any(tries.map(one));
  for(const u of tries){ try{ return await one(u); }catch(e){} }
  throw new Error('fetch failed');
}
// ===== سعر الذهب العالمي (أونصة): المصادر مرتّبة =====
// 1) Investing.com (XAU/USD)  2) gold-api  3) goldprice  4) أونصة iSagha (وقت تحديث الصفحة)
// بنختار الأحدث وقتًا، وبنستبعد أي سعر بعيد أكتر من ١٪ عن باقي المصادر، وInvesting.com ليه الأولوية لو مش متأخر عن الأحدث بأكتر من دقيقتين
var _glInvCache = {v: 0, t: 0, at: 0};
function glParseStamp(st){
  const m = String(st || '').match(/(\d{1,2})\s+(\S+)\s+(\d{4})\s*-\s*(\d{1,2}):(\d{2})\s*([صم])/); if(!m) return 0;
  const mo = {'يناير': 0, 'فبراير': 1, 'مارس': 2, 'أبريل': 3, 'ابريل': 3, 'مايو': 4, 'يونيو': 5, 'يوليو': 6, 'أغسطس': 7, 'اغسطس': 7, 'سبتمبر': 8, 'أكتوبر': 9, 'اكتوبر': 9, 'نوفمبر': 10, 'ديسمبر': 11}[m[2]];
  if(mo === undefined) return 0;
  let h = Number(m[4]) % 12; if(m[6] === 'م') h += 12;
  const t = new Date(Number(m[3]), mo, Number(m[1]), h, Number(m[5])).getTime();
  return t > 0 ? t : 0;
}
async function glXauInvesting(){
  const now = Date.now();
  if(_glInvCache.v > 0 && now - _glInvCache.at < 45 * 1000) return {v: _glInvCache.v, t: _glInvCache.t, src: 'Investing.com'};
  const raw = await glFetchText('https://sa.investing.com/currencies/xau-usd');
  const num = function(x){ return Number(String(x).replace(/,/g, '')); };
  let m = raw.match(/XAU USD\s*تسجل\s*([\d,]+(?:\.\d+)?)/) || raw.match(/للزوج XAU\/USD هو\s*([\d,]+(?:\.\d+)?)/) || raw.match(/instrument-price-last[^>]*>\s*([\d,]+(?:\.\d+)?)/);
  const v = m ? num(m[1]) : 0; if(!(v > 500 && v < 50000)) throw new Error('inv parse');
  let t = now; const tm = raw.match(/بيانات الوقت الحالي[^\d]{0,12}(\d{1,2}):(\d{2}):(\d{2})/);
  if(tm){ const d = new Date(); d.setHours(Number(tm[1]), Number(tm[2]), Number(tm[3]), 0); t = d.getTime(); if(t > now + 5 * 60 * 1000) t -= 24 * 3600 * 1000; }
  _glInvCache = {v: v, t: t, at: now};
  return {v: v, t: t, src: 'Investing.com'};
}
/* 8479: TradingView (TVC:GOLD ثم OANDA:XAUUSD) كمصدر تاني للذهب العالمي — من واجهة الماسح العامة (بدون مفتاح). لو القراءة متأخرة (delayed) بنأخّر وقتها فما تتقدمش على المصدر الحي */
var _glTvCache = {v: 0, t: 0, at: 0};
async function glXauTradingView(){
  const now = Date.now();
  if(_glTvCache.v > 0 && now - _glTvCache.at < 15 * 1000) return {v: _glTvCache.v, t: _glTvCache.t, src: 'TradingView'};
  let lastErr = null;
  for(const sym of ['TVC:GOLD', 'OANDA:XAUUSD']){
    try{
      const j = await glFetchJsonAny('https://scanner.tradingview.com/symbol?symbol=' + encodeURIComponent(sym) + '&fields=close,update_mode&no_404=true&_=' + now);
      let v = Number(j && j.close), um = String((j && j.update_mode) || '');
      if(!(v > 0) && j && j.data && j.data[0] && j.data[0].d){ v = Number(j.data[0].d[0]); um = String(j.data[0].d[1] || ''); }
      if(!(v > 500 && v < 50000)) throw new Error('tv parse');
      let t = now; const dm = um.match(/delayed[^\d]*(\d+)/i); if(dm) t = now - Number(dm[1]) * 1000; else if(/delayed|eod|pulsed/i.test(um)) t = now - 15 * 60 * 1000;
      _glTvCache = {v: v, t: t, at: now};
      return {v: v, t: t, src: 'TradingView'};
    }catch(e){ lastErr = e; }
  }
  throw lastErr || new Error('tv');
}
async function glXauSources(){
  const defs = [
    ['Investing.com', glXauInvesting],
    ['TradingView', glXauTradingView],
    ['gold-api', async function(){ const j = await glFetchJson('https://api.gold-api.com/price/XAU?_=' + Date.now()); const v = Number(j && j.price); if(!(v > 500)) throw new Error('bad'); const t = j && j.updatedAt ? Date.parse(j.updatedAt) : 0; return {v: v, t: t > 0 ? t : Date.now(), src: 'gold-api'}; }],
    ['goldprice', async function(){ const j = await glFetchJsonAny('https://data-asg.goldprice.org/dbXRates/USD'); const it = j && j.items && j.items[0], v = Number(it && it.xauPrice); if(!(v > 500)) throw new Error('bad'); const t = Number(j.ts) > 0 ? Number(j.ts) : Date.now(); return {v: v, t: t, src: 'goldprice'}; }]
  ];
  const res = await Promise.allSettled(defs.map(function(d){ return d[1](); }));
  return defs.map(function(d, i){ const r = res[i]; return (r.status === 'fulfilled' && r.value && r.value.v > 0) ? {name: d[0], ok: true, v: r.value.v, t: r.value.t, src: r.value.src} : {name: d[0], ok: false}; });
}
var GL_XAU_ORDER = ['Investing.com', 'TradingView', 'gold-api', 'goldprice', 'iSagha'];
var GL_REJ_KEY = 'amwali_xau_rej_v1';
function glRejLog(x, ref){
  try{
    var a = JSON.parse(localStorage.getItem(GL_REJ_KEY) || '[]') || [], last = a[a.length - 1];
    if(last && last.s === x.src && last.v === x.v) return;
    a.push({at: Date.now(), s: x.src, v: x.v, t: x.t || 0, ref: ref});
    while(a.length > 12) a.shift();
    localStorage.setItem(GL_REJ_KEY, JSON.stringify(a));
  }catch(e){}
}
function glPickXau(list){
  if(!list || !list.length) return null;
  let use = list;
  if(list.length >= 3){ const med = glMedian(list.map(function(x){ return x.v; })); const g = list.filter(function(x){ return Math.abs(x.v - med) / med <= 0.01; }); if(g.length) use = g; }
  else if(list.length === 2){   /* 8477: مصدرين بس — لو بينهم فرق أكتر من ١٪ نعتمد على الأقرب لآخر سعر معروف، ولو مفيش نفضّل مصدر السوق على iSagha */
    const a = list[0], b = list[1];
    if(Math.abs(a.v - b.v) / Math.min(a.v, b.v) > 0.01){
      let ref = 0; try{ if(_gl && _gl.usd > 0 && _gl.usdTs && Date.now() - _gl.usdTs < 24 * 3600 * 1000 && _gl.usdSrc !== 'تقريبي (يومي)') ref = _gl.usd; }catch(e){}
      if(ref > 0) use = [Math.abs(a.v - ref) <= Math.abs(b.v - ref) ? a : b];
      else { const m = list.filter(function(x){ return x.src !== 'iSagha'; }); if(m.length === 1) use = m; }
    }
  }
  /* 8478: أي قراءة بعيدة عن آخر سعر حي أكتر من المسموح (١٫٢٪ + ٠٫٨٪ لكل ساعة، بحد أقصى ٦٪) ومحدش أكّدها = قراءة غلط → نتجاهلها ونسجّل مصدرها في سجل الفحص */
  try{
    if(_gl && _gl.usd > 0 && _gl.usdTs && _gl.usdSrc !== 'تقريبي (يومي)'){
      const ageH = (Date.now() - _gl.usdTs) / 3600000, tol = Math.min(0.06, 0.012 + 0.008 * Math.max(0, ageH));
      const far = use.filter(function(x){ return Math.abs(x.v - _gl.usd) / _gl.usd > tol; });
      if(far.length){
        const ok = use.filter(function(x){ return far.indexOf(x) < 0; });
        const confirmed = use.length >= 2 && Math.max.apply(null, use.map(function(x){ return x.v; })) / Math.min.apply(null, use.map(function(x){ return x.v; })) - 1 <= 0.004;
        if(!confirmed){
          far.forEach(function(x){ glRejLog(x, _gl.usd); });
          if(ok.length) use = ok; else return null;
        }
      }
    }
  }catch(e){}
  const newest = Math.max.apply(null, use.map(function(x){ return x.t || 0; }));
  const inv = use.find(function(x){ return x.src === 'Investing.com'; });
  if(inv && (inv.t || 0) >= newest - 120 * 1000) return inv;
  return use.slice().sort(function(a, b){ return ((b.t || 0) - (a.t || 0)) || (GL_XAU_ORDER.indexOf(a.src) - GL_XAU_ORDER.indexOf(b.src)); })[0];
}
async function glGetXauLive(extra){
  const ok = (await glXauSources()).filter(function(r){ return r.ok; });
  if(extra && extra.v > 0) ok.push(extra);
  return glPickXau(ok);
}
async function glGetXauUsd(){
  try{ const r = await glGetXauLive(); if(r) return r.v; }catch(e){}
  try{ const j = await glFetchJson('https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/xau.json'); const v = Number(j && j.xau && j.xau.usd); if(v > 500) return v; }catch(e){}
  return 0;
}
// تحديث خفيف وسريع للأونصة بس (كل ثواني وإنت فاتح شاشة الذهب) من غير ما نلمس باقي الأسعار
var _glTickBusy = false;
async function goldTick(){
  if(_glTickBusy || _glBusy) return; _glTickBusy = true;
  try{
    const r = await glGetXauLive();
    if(r && r.v > 0){
      const k0 = glKey(), nl = Object.assign({}, _gl || {});
      nl.usd = r.v; nl.usdTs = Date.now(); nl.usdT = r.t || Date.now(); nl.usdSrc = r.src;
      if(nl.rate > 0) nl.p24 = cgRound(r.v / GL_OZ * nl.rate);
      _gl = nl;   // ملحوظة: ما بنغيّرش nl.ts عشان التحديث الكامل ما يتأخرش
      try{ localStorage.setItem(GL_KEY, JSON.stringify(_gl)); }catch(e){}
      try{ glPanel(); glInfoPanel(); }catch(e){}
      if(glKey() !== k0) glRefreshUI();
    }
  }catch(e){}
  _glTickBusy = false;
}
function goldScreenOpen(){ const o = document.getElementById('capGoldOverlay'), q = document.getElementById('gdPrOverlay'); return !!((o && o.classList.contains('open')) || (q && q.classList.contains('open'))); }
async function glDiagnose(){
  const el = document.getElementById('glDiag'); if(!el) return;
  el.style.display = ''; el.style.whiteSpace = 'pre-line'; el.textContent = '⏳ بيفحص المصادر...';
  const L = [], f2 = glF2; let dl = [];
  try{
    const ss = await glXauSources(), ago = function(t){ const d = Math.max(0, Math.round((Date.now() - t) / 1000)); return d < 90 ? toArabicDigits(d) + ' ث' : toArabicDigits(Math.round(d / 60)) + ' د'; };
    ss.forEach(function(r){ L.push(r.ok ? '✅ ذهب عالمي · ' + r.name + ': $' + f2(r.v) + ' · ' + glTmS(r.t) + ' (منذ ' + ago(r.t) + ')' : '❌ ذهب عالمي · ' + r.name + ': ما وصلش'); });
    try{ const rj = JSON.parse(localStorage.getItem(GL_REJ_KEY) || '[]') || []; if(rj.length){ L.push('🚫 قراءات اتتجاهلت (بعيدة عن السعر الحي):'); rj.slice(-6).forEach(function(q){ L.push('   ' + q.s + ' $' + f2(q.v) + ' بدل ~$' + f2(q.ref) + ' · ' + glTmS(q.at)); }); } }catch(e){}
    const pk = glPickXau(ss.filter(function(r){ return r.ok; }));
    L.push(pk ? '⭐ المعتمد للذهب العالمي: ' + pk.src + ' $' + f2(pk.v) : '❌ الذهب العالمي: كل المصادر فشلت');
  }catch(e){ L.push('❌ الذهب العالمي: مش شغال'); }
  {
    const srcs = [['موقع البنك الأهلي', glScrapeNbe], ['موقع بنك مصر', glScrapeMisr], ['جدول البنوك sarflive', glScrapeSarfList]];
    const res = await Promise.all(srcs.map(function(q){ return q[1]().then(function(v){ return {n: q[0], ok: true, v: v}; }).catch(function(){ return {n: q[0], ok: false}; }); }));
    res.forEach(function(r){
      const arr = r.ok ? (Array.isArray(r.v) ? r.v : (r.v ? [r.v] : [])) : [];
      if(!r.ok) L.push('❌ دولار ' + r.n + ': ما وصلش');
      else if(!arr.length) L.push('⚠️ دولار ' + r.n + ': الصفحة وصلت لكن ما قدرتش أقرا السعر');
      else { L.push('✅ دولار ' + r.n + ':\n' + arr.map(function(x){ return '   ' + x.n.split(' (')[0] + ': ' + f2(x.buy) + ' / ' + f2(x.sell); }).join('\n')); arr.forEach(function(x){ if(!dl.some(function(o){ return o.id === x.id; })) dl.push(x); }); }
    });
  }
  { const is = await glScrapeIsaghaUsd(); L.push(is ? '✅ دولار iSagha (آخر أولوية): ' + f2(is.buy) + ' / ' + f2(is.sell) : '❌ دولار iSagha: مش متاح'); if(is) dl.push(is); }
  { const pk = glPickBank(dl); L.push(pk ? '⭐ دولار البنوك المعتمد: ' + f2(pk.sell) + ' (بيع) · ' + pk.src : '❌ دولار البنوك: كل المصادر فشلت (اكتبه يدوي)'); }
  for(const gs of [['iSagha (المصدر الأول)', glScrapeIsagha], ['eDahab (احتياطي)', glScrapeEdahab]]){
    try{ const sg = await gs[1](); L.push(sg ? '✅ ذهب ' + gs[0] + ': عيار 24 بيع ' + fmt(sg.sell) + (sg.buy ? ' / شراء ' + fmt(sg.buy) : '') + ' · 21 ≈ ' + fmt(Math.round(sg.sell * 21 / 24)) + ' · 18 ≈ ' + fmt(Math.round(sg.sell * 18 / 24)) + ' · أونصة $' + f2(sg.oz) + ' → دولار الصاغة ' + f2(sg.sell / (sg.oz / GL_OZ)) : '⚠️ ذهب ' + gs[0] + ': الصفحة وصلت لكن ما قدرتش أقرا السعر'); }catch(e){ L.push('❌ ذهب ' + gs[0] + ': ما وصلتش'); }
  }
  el.textContent = L.join('\n');
}
function glKey(){ return [Math.round(glBase24() * 100), Math.round(glRate() * 100), glSellPpg(21)].join('|'); }
async function goldLiveRefresh(manual){
  if(_glBusy) return;
  if(!manual && _gl && _gl.ts && Date.now() - _gl.ts < 45 * 1000) return;
  _glBusy = true;
  const btn = document.getElementById('glRefreshBtn'); if(btn){ btn.disabled = true; btn.textContent = '⏳ ...'; }
  const k0 = glKey();
  let ok = false, rateOk = false, sarOk = false;
  try{
    const doScrape = manual || (Date.now() - _glScrapeTs > GL_SCRAPE_MS);
    const [xs, bank, sg] = await Promise.all([
      glXauSources(),
      doScrape ? glScrapeBank().catch(function(){ return []; }) : Promise.resolve(null),
      doScrape ? glScrapeSagha().catch(function(){ return null; }) : Promise.resolve(null)
    ]);
    if(doScrape) _glScrapeTs = Date.now();
    const nl = Object.assign({}, _gl || {});
    const now = Date.now();
    const cands = xs.filter(function(r){ return r.ok; });
    if(sg && sg.oz > 0 && sg.stampMs > 0) cands.push({v: sg.oz, t: sg.stampMs, src: 'iSagha'});
    let xp = glPickXau(cands), xau = xp ? xp.v : 0;
    if(!xau){
      /* 8477: السعر اليومي التقريبي (قديم) ما ينفعش يحل محل سعر حي موجود — ده كان بيعمل قمة غلط في المؤشر */
      const keep = !!(_gl && _gl.usd > 0 && _gl.usdTs && now - _gl.usdTs < 12 * 3600 * 1000 && _gl.usdSrc !== 'تقريبي (يومي)');
      if(!keep){ xau = await glGetXauUsd(); if(xau > 0) xp = {v: xau, t: 0, src: 'تقريبي (يومي)'}; }
    }
    const usd = xau || (sg && sg.oz) || 0;
    if(usd > 0){ nl.usd = usd; nl.usdTs = now; nl.usdT = (xp && xp.t) || now; nl.usdSrc = xp ? xp.src : (sg ? 'iSagha' : ''); }
    if(bank && bank.length){
      const pk = glPickBank(bank);
      if(pk){ nl.rate = pk.sell; nl.rateBuy = pk.buy; nl.rateSrc = pk.src; nl.rateList = bank; nl.rateTs = now; nl.mid = false; rateOk = true; }
    }
    if(sg){
      nl.localP24 = sg.sell; nl.localBuy24 = sg.buy; nl.sarTs = now;
      // دولار الصاغة المعروض = سعر عيار 24 (بيع) ÷ جرام الأونصة من نفس مصدر الصاغة (نفس طريقة iSagha)؛ والتسعير بيستخدم النسخة المربوطة بالسعر العالمي الحي
      nl.sarSrc = sg.src; nl.sarOz = sg.oz; nl.sarStamp = sg.stamp || '';
      const sd = sg.sell / (((sg.oz > 0 ? sg.oz : xau)) / GL_OZ), sdPx = sg.sell / (((xau > 0 ? xau : sg.oz)) / GL_OZ), ref = nl.rate > 0 ? nl.rate : 0;
      if(sd >= 20 && sd <= 200 && (!ref || (sd >= ref * 0.97 && sd <= ref * 1.10))){
        // لو سعر عيار 24 عند الصاغة ما اتغيّرش من آخر مرة (السوق المحلي مقفول)، دولار الصاغة يفضل ثابت على آخر تسعير للتجار، لأن الأونصة العالمية بتتحرك وهم لسه ما سعّروش
        const pv = _gl || {};
        const same = pv.sarStick === true && pv.sarSrc === sg.src && pv.autoSar > 0 && Math.abs((Number(pv.localP24) || 0) - sg.sell) < 0.5;
        if(same){ nl.autoSar = pv.autoSar; }
        else { nl.autoSar = sd; nl.sarChangeTs = now; nl.sarChangeStamp = sg.stamp || ''; }
        nl.sarStick = true; nl.autoSarPx = sdPx; sarOk = true;
      }
      nl.spreadAuto = (sg.buy > 0) ? Math.min(5, Math.max(0, (1 - sg.buy / sg.sell) * 100)) : undefined;
    }
    if(usd > 0 && nl.rate > 0) nl.p24 = cgRound(usd / GL_OZ * nl.rate);
    if(usd > 0 || nl.rate > 0){ nl.ts = now; _gl = nl; ok = true; try{ localStorage.setItem(GL_KEY, JSON.stringify(_gl)); }catch(e){} }
  }catch(e){}
  _glBusy = false;
  if(btn){ btn.disabled = false; btn.textContent = '🔄 تحديث'; }
  if(manual){
    if(!ok) showToast('تعذّر تحديث الأسعار — تأكد من الإنترنت', false);
    else if(!rateOk) showToast('اتحدّث الذهب العالمي، لكن دولار البنوك ما وصلش — جرّب تاني أو اكتبه يدوي', false);
    else showToast('تم تحديث الأسعار' + (sarOk ? ' (دولار البنوك + دولار الصاغة)' : ' (دولار البنوك)'), true);
  }
  try{ glPanel(); glInfoPanel(); }catch(e){}
  if(manual || glKey() !== k0) glRefreshUI();
}
function goldAdjChange(){
  _glAdj.adj = Number(document.getElementById('glAdj').value) || 0;
  _glAdj.manual = Number(document.getElementById('glManual').value) || 0;
  _glAdj.sarUsd = Number(document.getElementById('glSarUsd').value) || 0;
  _glAdj.usdManual = Number(document.getElementById('glUsdManual').value) || 0;
  { const sv = document.getElementById('glSpread').value; _glAdj.spreadSet = (sv !== ''); _glAdj.spread = sv !== '' ? Math.max(0, Number(sv) || 0) : 1; }
  try{ localStorage.setItem(GL_ADJ_KEY, JSON.stringify(_glAdj)); }catch(e){}
  glRefreshUI();
}
function glBasisTap(){
  if(!_glInfoOpen) glInfoToggle();
  setTimeout(()=>{ const i = document.getElementById('glSarUsd'); if(i){ i.scrollIntoView({behavior:'auto', block:'center'}); i.focus(); } }, 80);
}
var _glPanelOpen = true;
try{ if(localStorage.getItem('masrofati_gold_panel_v1') === '0') _glPanelOpen = false; }catch(e){}
function glPanelApply(){
  const bd = document.getElementById('glBody'), sl = document.getElementById('glSumLine'), pb = document.getElementById('glPanelPlus');
  if(!bd) return;
  bd.style.display = _glPanelOpen ? '' : 'none'; sl.style.display = _glPanelOpen ? 'none' : '';
  setBadgeState(pb, _glPanelOpen);
}
function glPanelToggle(){
  _glPanelOpen = !_glPanelOpen;
  try{ localStorage.setItem('masrofati_gold_panel_v1', _glPanelOpen ? '1' : '0'); }catch(e){}
  glPanelApply();
}
function glInfoToggle(){
  _glInfoOpen = !_glInfoOpen;
  document.getElementById('glInfo').style.display = _glInfoOpen ? '' : 'none';
  const b = document.getElementById('glInfoPlus'); b.textContent = _glInfoOpen ? '−' : '+'; b.classList.toggle('is-open', _glInfoOpen);
}
function glKaratBox(k){
  const sp = document.createElement('span');
  const kk = document.createElement('span'); kk.className = 'gl-k'; kk.textContent = 'عيار ' + toArabicDigits(k); sp.appendChild(kk);
  [['شراء', glPpg(k), 'gl-buy'], ['بيع (التقييم)', glSellPpg(k), 'gl-sell']].forEach(([lb, v, cls])=>{
    const r = document.createElement('span'); r.className = 'gl-row ' + cls; r.appendChild(document.createTextNode(lb));
    const bb = document.createElement('b'); bb.textContent = fmt(v); r.appendChild(bb); sp.appendChild(r);
  });
  return sp;
}
function glStatusRender(){
  const el = document.getElementById('glStatus'); if(!el) return; el.innerHTML = '';
  if(!(_gl && (_gl.usd > 0 || _gl.rate > 0))){ const t = document.createElement('div'); t.className = 'gd-time'; t.textContent = navigator.onLine ? 'دوس «تحديث» لتحميل الأسعار' : 'محتاج إنترنت لأول تحميل'; el.appendChild(t); return; }
  const r = glRate(), se = glSarEff(), f2 = glF2, chips = [];
  if(_gl.usd > 0) chips.push(['🌍', 'الأونصة', '$' + f2(_gl.usd)]);
  if(r > 0) chips.push(['💵', 'دولار البنوك', f2(r)]);
  if(se.v > 0) chips.push(['🏪', 'دولار الصاغة', f2(se.v)]);
  const row = document.createElement('div'); row.className = 'gd-chips3';
  chips.forEach(function(c){ const d = document.createElement('div'); d.innerHTML = '<span></span><small></small><b></b>'; d.children[0].textContent = c[0]; d.children[1].textContent = c[1]; d.children[2].textContent = c[2]; row.appendChild(d); });
  el.appendChild(row);
  const parts = []; if(_gl.usd > 0 && _gl.usdTs) parts.push(glTmS(_gl.usdT || _gl.usdTs)); if(_gl.usd > 0 && _gl.usdSrc) parts.push(_gl.usdSrc); if(_gl.usd > 0) parts.push(glMarketState().long);
  if(!navigator.onLine) parts.push('أوفلاين');
  if(parts.length){ const tm = document.createElement('div'); tm.className = 'gd-time'; tm.textContent = parts.join(' · '); el.appendChild(tm); }
}
function glInfoPanel(){
  const w = document.getElementById('glInfoWorld'); if(!w) return;
  try{ glStatusRender(); }catch(e){}
  const usd = _gl && _gl.usd > 0 ? _gl.usd : 0, r = glRate(), b24 = glBase24(), se = glSarEff(), f2 = glF2;
  w.textContent = usd ? '$' + f2(usd) : '—';
  const wn = document.getElementById('glWorldNote');
  if(wn){ const parts = []; if(usd && _gl.usdSrc) parts.push('المصدر: ' + _gl.usdSrc); if(usd && _gl.usdTs) parts.push(glTmS(_gl.usdT || _gl.usdTs)); if(usd) parts.push(glMarketState().long); wn.textContent = parts.join(' · '); }
  document.getElementById('glInfoUsd').textContent = r ? (Number(_glAdj.usdManual) > 0 ? f2(r) + ' ج (يدوي)' : f2(_gl.rateBuy) + ' / ' + f2(r) + ' ج') : '—';
  let un = '';
  if(Number(_glAdj.usdManual) > 0) un = 'بتستخدم الدولار اللي كتبته بإيدك' + (_gl && _gl.rate > 0 ? ' (التلقائي دلوقتي: ' + f2(_gl.rate) + ')' : '') + ' — امسح الخانة للرجوع للتلقائي';
  else if(_gl && _gl.rate > 0){
    un = 'شراء / بيع · المصدر: ' + _gl.rateSrc + (_gl.rateTs ? ' · ' + glTm(_gl.rateTs) : '');
    if(_gl.rateTs && Date.now() - _gl.rateTs > 30 * 60 * 1000) un += ' ⚠️ السعر قديم (آخر تحديث ناجح)';
    if(_gl.rateList && _gl.rateList.length > 1) un += '\n' + _gl.rateList.map(function(x){ return x.n + ': ' + f2(x.buy) + ' / ' + f2(x.sell); }).join('\n');
    un += '\nترتيب الاعتماد: الأهلي ← مصر ← القاهرة ← العربي الأفريقي ← iSagha';
    if(_gl.mid) un += '\n⚠️ ده سعر عالمي تقريبي مش سعر بنك — اكتب دولار البنك يدوي لو عايز دقة';
  } else un = 'لسه ما اتحمّلش دولار البنوك — دوس 🔄 تحديث أو اكتبه يدوي';
  const un2 = document.getElementById('glUsdNote'); if(un2){ un2.style.whiteSpace = 'pre-line'; un2.textContent = un; }
  const pm = document.getElementById('glUsdManual'); if(pm) pm.placeholder = (_gl && _gl.rate > 0) ? 'تلقائي ' + f2(_gl.rate) : 'اكتبه';
  const ps = document.getElementById('glSarUsd'); if(ps) ps.placeholder = (_gl && _gl.autoSar > 0) ? 'تلقائي ' + f2(_gl.autoSar) : 'اكتبه';
  const pp = document.getElementById('glSpread'); if(pp) pp.placeholder = (_gl && typeof _gl.spreadAuto === 'number') ? 'تلقائي ' + f2(_gl.spreadAuto) : '1';
  let note = '';
  if(Number(_glAdj.manual) > 0) note = usd ? 'محسوب من سعر الجرام اليدوي: ' + f2(Number(_glAdj.manual) / (usd / GL_OZ)) + ' ج للدولار' : '';
  else if(se.mode === 'manual' && usd) note = 'يدوي: ' + f2(usd / GL_OZ) + ' $ × ' + f2(se.v) + ' = ' + fmt(cgInt(usd / GL_OZ * se.v)) + ' ج' + (_gl.autoSar > 0 ? ' · التلقائي دلوقتي: ' + f2(_gl.autoSar) + ' — امسح الخانة للرجوع للتلقائي' : '');
  else if(se.mode === 'auto'){
    note = 'تلقائي (' + (_gl.sarSrc || '') + '): عيار 24 بيع ' + fmt(_gl.localP24) + ' ج ÷ جرام الأونصة' + (_gl.sarOz > 0 ? ' (' + f2(_gl.sarOz) + ' $ ÷ ' + f2(GL_OZ) + ' = ' + f2(_gl.sarOz / GL_OZ) + ' $)' : '') + ' = ' + f2(_gl.autoSar > 0 ? _gl.autoSar : se.v) + ' ج للدولار' + (_gl.sarTs ? ' · ' + glTm(_gl.sarTs) : '');
    if(_gl.sarStamp) note += '\nآخر تحديث على موقع ' + _gl.sarSrc + ': ' + _gl.sarStamp;
    { const calc = (_gl.sarOz > 0 && _gl.localP24 > 0) ? _gl.localP24 / (_gl.sarOz / GL_OZ) : 0;
      if(calc > 0 && _gl.autoSar > 0 && Math.abs(calc - _gl.autoSar) > 0.005) note += '\n📌 دولار الصاغة المعتمد ' + f2(_gl.autoSar) + ' = آخر تسعير للتجار' + (_gl.sarChangeStamp ? ' (' + _gl.sarChangeStamp + ')' : '') + ' — الأونصة اتحركت بعده والصاغة لسه ما سعّرتش (لو اتحسب بالأونصة دلوقتي = ' + f2(calc) + ')'; }
    if(_gl.sarTs && Date.now() - _gl.sarTs > 30 * 60 * 1000) note += '\n⚠️ السعر قديم (آخر تحديث ناجح) — دوس 🔄 تحديث';
    if(_gl.rate > 0 && _gl.autoSar > 0) note += '\nفرق الصاغة عن البنك: ' + f2(_gl.autoSar - _gl.rate) + ' ج';
  }
  else if(usd) note = 'دولار الصاغة التلقائي مش متاح دلوقتي (التسعير بدولار البنوك' + ((Number(_glAdj.adj) || 0) ? ' ' + (_glAdj.adj > 0 ? '+' : '') + _glAdj.adj + '٪' : '') + ') — اكتبه يدوي أو دوس تحديث';
  else note = 'محتاج تحميل السعر العالمي (اتصل بالنت ودوس تحديث)';
  const sn = document.getElementById('glSarNote'); if(sn){ sn.style.whiteSpace = 'pre-line'; sn.textContent = note; }
  const box = document.getElementById('glInfoSar'); box.innerHTML = '';
  if(b24 > 0) [24, 21, 18].forEach(function(k){ box.appendChild(glKaratBox(k)); });
}
function glRefreshUI(){
  try{ renderCap(); }catch(e){}
  const ov = document.getElementById('capGoldOverlay');
  if(ov && ov.classList.contains('open')){
    // تثبيت مكان التمرير وارتفاع القايمة أثناء إعادة الرسم عشان الصفحة ما تهتزّش مع كل تحديث أسعار
    const pcv = document.getElementById('gdPcOverlay'), prv = document.getElementById('gdPrOverlay');
    const sc = [ov, pcv, prv].concat(Array.from(ov.querySelectorAll('*')).concat(Array.from(pcv.querySelectorAll('*'))).concat(Array.from(prv.querySelectorAll('*'))).filter(function(n){ return n.scrollHeight > n.clientHeight + 2 && /(auto|scroll)/.test(getComputedStyle(n).overflowY); }));
    const pos = sc.map(function(n){ return n.scrollTop; }), lb = document.getElementById('cgList'), hh = lb ? lb.offsetHeight : 0;
    if(lb) lb.style.minHeight = hh + 'px';
    renderCapGold();
    const back = function(){ sc.forEach(function(n, i){ if(Math.abs(n.scrollTop - pos[i]) > 1) n.scrollTop = pos[i]; }); };
    back(); requestAnimationFrame(function(){ back(); if(lb) lb.style.minHeight = ''; });
  }
}
function glPanel(){
  const pr = document.getElementById('glPrices'), meta = document.getElementById('glMeta');
  if(!pr) return;
  pr.innerHTML = '';
  const b = glBase24();
  if(b > 0){
    [24, 21, 18].forEach(k=> pr.appendChild(glKaratBox(k)));
  }
  const lines = [], r = glRate(), se = glSarEff(), f2 = glF2;
  if(Number(_glAdj.manual) > 0) lines.push('✍️ سعر يدوي لعيار 24 (بدون تحديث تلقائي)');
  if(_gl && _gl.usd > 0) lines.push('🌍 الأونصة $' + f2(_gl.usd) + ' · ' + glTmS(_gl.usdTs || _gl.ts));
  if(Number(_glAdj.usdManual) > 0) lines.push('💵 دولار البنك (يدوي) ' + f2(r) + ' ج');
  else if(r > 0){ const st = _gl.rateTs && Date.now() - _gl.rateTs > 30 * 60 * 1000; lines.push('💵 دولار البنوك ' + f2(_gl.rateBuy) + ' / ' + f2(r) + ' ج (' + _gl.rateSrc + (_gl.rateTs ? ' · ' + glTm(_gl.rateTs) : '') + ')' + (st ? ' ⚠️ قديم' : '') + (_gl.mid ? ' ⚠️ تقريبي' : '')); }
  if(se.v > 0) lines.push('🏪 دولار الصاغة ' + f2(se.v) + ' ج (' + (se.mode === 'manual' ? 'يدوي' : 'تلقائي') + ')');
  if(!lines.length) lines.push(navigator.onLine ? '⏳ لسه ما اتحمّلتش الأسعار، دوس «تحديث»' : 'محتاج إنترنت لأول تحميل للأسعار');
  else if(!navigator.onLine) lines.push('(أوفلاين — آخر أسعار محفوظة)');
  meta.style.display = 'none'; meta.textContent = lines.join('\n');
  const bs = document.getElementById('glBasis'), sp = glSpreadEff();
  const sellTxt = '';
  if(b <= 0){ bs.style.display = 'none'; }
  else {
    bs.style.display = '';
    if(Number(_glAdj.manual) > 0){ bs.className = 'gl-basis ok'; bs.textContent = '✍️ التقييم بسعر يدوي'; }
    else if(se.v > 0 && _gl && _gl.usd > 0){ bs.className = 'gl-basis ok'; bs.textContent = '🏪 التقييم بتسعير الصاغة'; }
    else { bs.className = 'gl-basis warn'; bs.textContent = '⚠️ التقييم بدولار البنوك'; }
  }
  const g = goldPnl();
  document.getElementById('glBuy').textContent = fmt(g.buy);
  document.getElementById('glNow').textContent = g.ok ? fmt(g.now) : '—';
  const pe = document.getElementById('glProfit'), pb = document.getElementById('glProfitBox');
  pe.textContent = g.ok ? glSigned(g.pnl) : '—'; { const pp = document.getElementById('glProfitPct'); if(pp) pp.textContent = g.ok ? (g.pnl >= 0 ? '+' : '−') + fmt(Math.abs(Math.round(g.pct * 10) / 10)) + '٪' : ''; }
  pb.classList.toggle('gl-pos', g.ok && g.pnl >= 0); pb.classList.toggle('gl-neg', g.ok && g.pnl < 0);
  const sl = document.getElementById('glSumLine');
  if(sl){ sl.textContent = g.ok ? 'إجمالي الآن: ' + fmt(g.now) + ' · ' + (g.pnl >= 0 ? 'ربح ' : 'خسارة ') + glSigned(g.pnl) + ' (' + (g.pnl >= 0 ? '+' : '−') + fmt(Math.abs(Math.round(g.pct * 10) / 10)) + '٪)' : 'دوس عشان تشوف سعر الذهب الحالي'; sl.classList.toggle('gl-pos', g.ok && g.pnl >= 0); sl.classList.toggle('gl-neg', g.ok && g.pnl < 0); }
  glPanelApply();
}
function renderCapGold(){
  mvBarRender();
  const mvs = mvPast(), all = goldPieces().filter(x=> (!window._cgIco || x.ico === window._cgIco) && (!window._cgGrp || x.grp === window._cgGrp)), box = document.getElementById('cgList'), t = mvs ? mvs.t : capTotals();   // ٨٥٥٨: لما تفتح أيقونة (جنيه/سبيكة) تظهر بياناتها هي بس
  document.getElementById('cgTotal').textContent = fmt(t.gold);
  document.getElementById('cgGrams').textContent = fmt(cgRound(t.grams)) + ' جم';
  glPanel(); glInfoPanel();
  try{ glYearRender(); }catch(e){}
  try{ goldPageZigRender(); }catch(e){}
  // وزن كل عيار
  const ks = goldKaratStats(all), kr = document.getElementById('cgKaratRow'); kr.innerHTML = '';
  const live = glBase24() > 0;
  const pieceNow = x => cgInt((Number(x.grams) || 0) * glSellPpg(x.karat));   // الوزن × سعر البيع الحالي لعيار القطعة
  const sumNow = a => a.reduce((t2, x)=> t2 + pieceNow(x), 0);
  const mkChip = (label, grams, on, fn, val, sub, vc, labelOnly)=>{
    const c = document.createElement('span'); c.className = 'gi-chip gl-chip2 ' + (vc || 'v-gold') + (on ? ' on' : ''); c.onclick = fn;
    const l1 = document.createElement('span'); l1.className = 'gc-l'; l1.textContent = labelOnly ? label : label + ' ' + fmt(cgRound(grams)) + ' جم'; c.appendChild(l1);
    if(sub){ const l2 = document.createElement('span'); l2.className = 'gc-s'; l2.textContent = sub; c.appendChild(l2); }
    const l3 = document.createElement('b'); l3.className = 'gc-v'; l3.textContent = val; c.appendChild(l3);
    return c;
  };
  [24, 21, 18].forEach(k=>{
    const sp = glSellPpg(k);
    kr.appendChild(mkChip('عيار ' + toArabicDigits(k), ks[k], _cgFk === k, ()=> setCgFk(k), live ? fmt(cgInt(ks[k] * sp)) : '—', fmt(cgRound(ks[k])) + ' جم', 'v-gold', true));
  });
  if(ks.other > 0) kr.appendChild(mkChip('أخرى', ks.other, _cgFk === 'other', ()=> setCgFk('other'),
    live ? fmt(sumNow(all.filter(x=> { const k = Number(x.karat) || 0; return !(k === 24 || k === 21 || k === 18); }))) : '—', fmt(cgRound(ks.other)) + ' جم', 'v-gold', true));
  // زينة / ادخار
  const jw = all.filter(x=> cgUseOf(x) === 'jewel'), sv = all.filter(x=> cgUseOf(x) === 'save'), sumG = a => a.reduce((t2,x)=> t2 + (Number(x.grams)||0), 0);
  const ur = document.getElementById('cgUseRow'); ur.innerHTML = '';
  [['💍 زينة', jw, 'jewel'], ['💰 ادخار', sv, 'save']].forEach(([lb, arr, key])=>{
    ur.appendChild(mkChip(lb, sumG(arr), _cgFu === key, ()=> setCgFu(key), live ? fmt(sumNow(arr)) : fmt(cgInt(giSum(arr))), fmt(cgRound(sumG(arr))) + ' جم', key === 'jewel' ? 'v-pink' : 'v-green', true));
  });
  // القايمة بعد الفلترة
  const soldP = (mvs || capIsPast()) ? [] : (Array.isArray(data.goldSales) ? data.goldSales : []).filter(q=> q && q.piece).map(q=> Object.assign({}, q.piece, {__sale: q}));
  const arr = sortDescByDate(all.concat(soldP)).filter(x=> {
    const k = Number(x.karat) || 0, okK = !_cgFk || (_cgFk === 'other' ? !(k === 24 || k === 21 || k === 18) : k === _cgFk);
    return okK && (!_cgFu || cgUseOf(x) === _cgFu) && (!window._cgIco || x.ico === window._cgIco) && (!window._cgGrp || x.grp === window._cgGrp);
  });
  box.innerHTML = arr.length ? '' : '<div style="color:var(--muted);font-size:12px;text-align:center;">لا توجد قطع ذهب' + ((_cgFk || _cgFu) ? ' بهذا الفلتر' : ' بعد') + '</div>';
  arr.forEach(x=>{
    if(x.__sale){ box.appendChild(gsSoldCard(x)); return; }
    const d = document.createElement('div'); d.className = 'gi-row gd-pc ' + (cgUseOf(x) === 'jewel' ? 'jw' : 'sv'); d.dataset.id = x.id; d.dataset.grp = x.grp || '';
    d.innerHTML = '<div class="pc-top"><span class="pc-ic"></span><div class="pc-nm"><b class="pc-name"></b><small class="pc-tags"></small></div><b class="pc-val"></b><div class="pc-acts"><button type="button">✏️</button><button type="button">🗑</button><button type="button" class="pc-sell" aria-label="بيع القطعة" title="بيع القطعة">🏷️</button></div></div><div class="pc-grid"></div>';
    { const _ic = d.querySelector('.pc-ic'), _ci = (typeof gdIcoGet === 'function') ? gdIcoGet(x.ico) : null; if(_ci){ _ic.innerHTML = gdIcoSvg(_ci.ico); _ic.classList.add('pc-ic3d'); } else _ic.textContent = cgUseOf(x) === 'jewel' ? '💍' : '🪙'; }
    d.querySelector('.pc-name').textContent = x.name; edAdd(d.querySelector('.pc-name'), x);
    d.querySelector('.pc-tags').textContent = 'عيار ' + toArabicDigits(x.karat || '') + ' · ' + fmt(x.grams) + ' جم · ' + (cgUseOf(x) === 'jewel' ? 'زينة' : 'ادخار');
    if(x.date) d.querySelector('.pc-nm').appendChild(gsDtLine(x.date, entryTimeTxt(x), '🛒 اشتريت'));
    const grid = d.querySelector('.pc-grid');
    const cell = (cls, lb, big, sm)=>{ const c = document.createElement('div'); c.className = 'pc-c ' + cls; const l = document.createElement('small'); l.textContent = lb; const bb = document.createElement('b'); bb.textContent = big; c.appendChild(l); c.appendChild(bb); if(sm){ const em = document.createElement('em'); em.textContent = sm; c.appendChild(em); } grid.appendChild(c); };
    const cp = glSellPpg(x.karat);
    cell('buy', '🛒 الشراء', fmt(cgInt(x.amount)), x.ppg ? fmt(cgInt(x.ppg)) + '/جم' : '');
    let valTxt = fmt(cgInt(x.amount));
    if(cp > 0){
      const nowT = cgInt((Number(x.grams) || 0) * cp), pl = cgInt(nowT - cgInt(x.amount)), pc = (Number(x.amount) || 0) > 0 ? pl / Number(x.amount) * 100 : 0;
      valTxt = fmt(nowT);
      cell('now', '📈 الآن', fmt(nowT), fmt(cp) + '/جم');
      cell('pl ' + (pl >= 0 ? 'gl-pos' : 'gl-neg'), pl >= 0 ? '✅ الربح' : '🔻 الخسارة', glSigned(pl), (pl >= 0 ? '+' : '−') + fmt(Math.abs(Math.round(pc * 10) / 10)) + '٪');
    } else grid.classList.add('one');
    d.querySelector('.pc-val').textContent = valTxt;
    const acts = d.querySelectorAll('.pc-acts button');
    acts[0].onclick = ()=>{
      _cgEditId = x.id;
      document.getElementById('cgName').value = x.name; document.getElementById('cgKarat').value = String(x.karat || 21);
      document.getElementById('cgGramsIn').value = x.grams || ''; document.getElementById('cgPpg').value = x.ppg || '';
      document.getElementById('cgDate').value = dateToInputValue(x.date || Date.now());
      _cgFormOpen = true; setCgUse(cgUseOf(x)); fillGrpSel('cgGrp', 'gold', x.grp || '');
      document.getElementById('cgSaveBtn').textContent = '💾 حفظ التعديل'; cgCalc();
      document.getElementById('cgName').scrollIntoView({block:'center'});
    };
    acts[1].onclick = ()=> openConfirm('حذف القطعة', 'هل تريد حذف "' + x.name + '"؟', ()=>{ capDel(x.id); if(_cgEditId === x.id) cgReset(); renderCapGold(); });
    if(acts[2]) acts[2].onclick = ()=> gsOpen(x);
    box.appendChild(d);
  });
  if(!window._cgIco) capGroupize(box, 'gold');   // ٨٥٦٠: جوه أيقونة: البطاقات بس من غير تقسيم مجموعات
}
function openCapGold(){ _mv = _mvPending; _mvPending = null; _mvCache = null; try{ setTimeout(goldTick, 50); }catch(e){} _cgFk = null; _cgFu = null; cgReset(); document.getElementById('glAdj').value = _glAdj.adj || ''; document.getElementById('glManual').value = _glAdj.manual || ''; document.getElementById('glSarUsd').value = _glAdj.sarUsd || ''; document.getElementById('glUsdManual').value = _glAdj.usdManual || ''; document.getElementById('glSpread').value = _glAdj.spreadSet ? _glAdj.spread : ''; renderCapGold(); document.getElementById('capGoldOverlay').classList.add('open'); }
function closeCapGold(){ try{ closeGdPc(); }catch(e){} try{ closeGdPr(); }catch(e){} document.getElementById('capGoldOverlay').classList.remove('open'); mvAfterClose(); }
function saveCapGold(){
  const n = document.getElementById('cgName').value.trim(), g = Number(document.getElementById('cgGramsIn').value) || 0, pr = Number(document.getElementById('cgPpg').value) || 0;
  if(!n || g <= 0 || pr <= 0){ showToast('اكتب اسم القطعة والوزن وثمن الجرام', false); return; }
  if(mvEd()){ const dv = document.getElementById('cgDate').value; if(dv && dv > mvInputDate()){ showToast('التاريخ لازم يكون في اليوم المعروض أو قبله', false); return; } }
  const rec = {name: n, cat: 'gold', karat: Number(document.getElementById('cgKarat').value), grams: g, ppg: pr, use: _cgUse, grp: document.getElementById('cgGrp').value || undefined, amount: cgInt(g * pr), date: inputValueToDate(document.getElementById('cgDate').value, Date.now())};
  if(window._cgIco) rec.ico = window._cgIco;
  if(_cgEditId && _gsEdSale){ const sl = gsSaleById(_gsEdSale); if(sl){ sl.piece = Object.assign({}, sl.piece, rec, {id: sl.pid, edAt: Date.now()}); sl.name = rec.name; sl.karat = rec.karat; sl.grams = rec.grams; sl.cost = rec.amount; sl.buyT = opsMs(rec.date) || 0; sl.use = rec.use; sl.ppgSell = rec.grams > 0 ? Math.round((Number(sl.amount) || 0) / rec.grams * 100) / 100 : 0; save(); cgReset(); renderCapGold(); showToast('تم حفظ التعديل', true); return; } }
  if(_cgEditId){ const x = capList().find(z=> z.id === _cgEditId); if(x){ delete x.grp; rec.edAt = Date.now(); Object.assign(x, rec); } }
  else capList().push(Object.assign({id: uid()}, rec));
  const wasEdit = !!_cgEditId;
  save(); cgReset(); renderCapGold(); renderCap(); showToast(wasEdit ? 'تم حفظ التعديل' : 'تمت إضافة القطعة', true);
}
function toggleMonthsGrid(){
  const off = document.getElementById('yrMS').classList.toggle('off');
  document.getElementById('months').classList.toggle('months-off', off);
}
function giMonthOut(i){
  const y = data.genIncome && data.genIncome[currentYear];
  if(!y || typeof y !== 'object') return 0;
  const r = y[i];
  return (r && typeof r === 'object' && Array.isArray(r.out)) ? giCnt(r.out) : 0;
}
function toggleYr(){ const o = document.getElementById('yrGI').classList.toggle('open'), hs = document.getElementById('homeStats'); if(hs) hs.classList.toggle('yr-show', o); }   // بتظهر بطاقتا المنصرف والعجز حتى لو ترتيب البطاقات اتغيّر
function ysRec(i){
  const y = data.genIncome && data.genIncome[currentYear]; if(!y || typeof y !== 'object') return {src: [], out: []};
  const r = y[i]; if(typeof r === 'number') return {src: r > 0 ? [{name: 'دخل عام', amount: r}] : [], out: []};
  return (r && typeof r === 'object') ? {src: Array.isArray(r.src) ? r.src : [], out: Array.isArray(r.out) ? r.out : []} : {src: [], out: []};
}
function ysEl(tag, cls, txt){ const e = document.createElement(tag); if(cls) e.className = cls; if(txt !== undefined) e.textContent = txt; return e; }
function ysToggleAll(){
  const ms = document.querySelectorAll('#yrList .ys-m'), anyClosed = Array.prototype.some.call(ms, function(m){ return !m.classList.contains('open'); });
  Array.prototype.forEach.call(ms, function(m){ m.classList.toggle('open', anyClosed); });
  const b = document.getElementById('ysAllBtn'); if(b) b.textContent = anyClosed ? '🔽 طي الكل' : '🔼 فتح الكل';
}
function openYrSummary(){
  const box = document.getElementById('yrList'); box.innerHTML = '';
  const recs = MONTHS.map(function(n, i){ return ysRec(i); }), vals = recs.map(function(r){ return giCnt(r.src); }), outs = recs.map(function(r){ return giCnt(r.out); });
  const tot = vals.reduce(function(a, b){ return a + b; }, 0), outTot = outs.reduce(function(a, b){ return a + b; }, 0), mx = Math.max.apply(null, vals.concat([0])), act = vals.filter(function(v){ return v > 0; }).length, hi = mx > 0 ? vals.indexOf(mx) : -1;
  const now = new Date(), curM = now.getFullYear() === Number(currentYear) ? now.getMonth() : -1;
  const hero = document.getElementById('yrHero'); hero.innerHTML = '';
  hero.appendChild(ysEl('small', '', 'إجمالي الدخل العام — ' + toArabicDigits(currentYear)));
  hero.appendChild(ysEl('span', 'ys-big', fmt(tot)));
  const st = ysEl('div', 'ys-stats');
  [[hi >= 0 ? fmt(mx) : '—', hi >= 0 ? 'أعلى شهر · ' + MONTHS[hi] : 'أعلى شهر'], [act ? fmt(cgInt(tot / act)) : '—', 'متوسط الشهر'], [fmt(outTot), 'المنصرف']].forEach(function(a){ const d = ysEl('div'); d.appendChild(ysEl('b', '', a[0])); d.appendChild(ysEl('span', '', a[1])); st.appendChild(d); });
  hero.appendChild(st);
  MONTHS.forEach(function(n, i){
    const r = recs[i], v = vals[i], o = outs[i], m = ysEl('div', 'ys-m' + (v > 0 ? ' has' : '') + (i === curM ? ' now' : ''));
    const h = ysEl('div', 'ys-h'); h.setAttribute('role', 'button');
    h.appendChild(ysEl('div', 'ys-n', toArabicDigits(i + 1)));
    const t = ysEl('div', 'ys-t'), nb = ysEl('b', '', n); if(i === curM) nb.appendChild(ysEl('span', 'ys-cur', 'الشهر الحالي')); t.appendChild(nb);
    const bar = ysEl('div', 'ys-bar'), fill = ysEl('i'); fill.style.width = (mx > 0 ? Math.round(v / mx * 100) : 0) + '%'; bar.appendChild(fill); t.appendChild(bar); h.appendChild(t);
    const vv = ysEl('div', 'ys-v', v > 0 ? fmt(v) : '—'); if(r.src.length) vv.appendChild(ysEl('small', '', toArabicDigits(r.src.length) + (r.src.length === 1 ? ' مدخل' : ' مدخلات'))); h.appendChild(vv);
    h.appendChild(ysEl('div', 'ys-c', '▼'));
    h.addEventListener('click', function(){ m.classList.toggle('open'); });
    m.appendChild(h);
    const d = ysEl('div', 'ys-d'), di = ysEl('div', 'ys-di'), dd = ysEl('div', 'ys-dd');
    if(!r.src.length) dd.appendChild(ysEl('div', 'ys-empty', 'مفيش دخل مسجّل في الشهر ده'));
    r.src.forEach(function(s){
      const row = ysEl('div', 'ys-s' + (s.counted === false ? ' unc' : '')), nm = String(s.name || 'دخل');
      row.appendChild(ysEl('span', 'ic', String(s.id || '').indexOf('ai:') === 0 ? '🏦' : (nm.indexOf('من الدخل العام') === 0 ? '🔁' : '💵')));
      const tx = ysEl('div', 'tx'); tx.appendChild(ysEl('b', '', nm)); if(s.counted === false) tx.appendChild(ysEl('em', '', '🚫 غير محسوب')); row.appendChild(tx);
      row.appendChild(ysEl('span', 'am', (s.counted === false ? '' : '+') + fmt(Number(s.amount) || 0))); dd.appendChild(row);
    });
    if(r.src.length || r.out.length){
      const ft = ysEl('div', 'ys-ft'), left = v - o, bad = left < 0;
      [['إجمالي الدخل', fmt(v), ''], ['المنصرف', fmt(o), ''], [bad ? 'العجز' : 'المتبقي', fmt(Math.abs(left)), bad ? 'bad' : '']].forEach(function(a){ const c = ysEl('div', a[2]); c.appendChild(ysEl('b', '', a[1])); c.appendChild(document.createTextNode(a[0])); ft.appendChild(c); });
      dd.appendChild(ft);
    }
    di.appendChild(dd); d.appendChild(di); m.appendChild(d); box.appendChild(m);
  });
  const ab = document.getElementById('ysAllBtn'); if(ab) ab.textContent = '🔼 فتح الكل';
  document.getElementById('yrTitle').textContent = '💵 ملخص الدخل العام — ' + toArabicDigits(currentYear);
  document.getElementById('yrOverlay').classList.add('open');
  try{ document.querySelector('#yrOverlay .modal-box').scrollTop = 0; }catch(e){}
}
function closeYrSummary(){ document.getElementById('yrOverlay').classList.remove('open'); }
const giCnt = arr => arr.filter(x=> x.counted !== false).reduce((a,x)=> a + (Number(x.amount)||0), 0);
const giUnc = arr => arr.filter(x=> x.counted === false).reduce((a,x)=> a + (Number(x.amount)||0), 0);
const giSum = arr => arr.reduce((a,x)=> a + (Number(x.amount)||0), 0);
function giMeter(id, pct, color){
  const el = document.getElementById(id); if(!el) return;
  el.style.width = Math.max(0, Math.min(100, pct)) + '%'; el.style.setProperty('--mc', color);
}
function giPctTxt(p){ return toArabicDigits(Math.round(p)) + '٪'; }
/* 8612: معادلة واحدة لعجز/متبقي الدخل العام (صفحة الشهر وبطاقة الشهر): العجز = المنصرف الزيادة عن الدخل العام + المصروف المنزلي الزيادة عن اللي اتحوّل له منه */
function giBalance(i){
  const y = data.genIncome && data.genIncome[currentYear], r = y && typeof y === 'object' ? y[i] : null;
  const inc = giMonthTotal(i), exp = giMonthOut(i), left = inc - exp;
  let excess = 0;
  try{ if(inc > 0 || exp > 0){ const out = r && Array.isArray(r.out) ? r.out : []; excess = Math.max(0, totalIncome(data[currentYear][i]) - giCnt(out.filter(x=> x.dest === 'income'))); } }catch(e){ excess = 0; }
  const bad = (left < 0 && (inc > 0 || exp > 0)) || excess > 0.005;
  return {left: left, excess: excess, bad: bad, def: Math.max(0, -left) + excess};
}
function renderGI(){
  const a = document.getElementById('giAmt'); if(!a || !data[currentYear] || currentMonth === null) return;
  if(!document.documentElement.style.getPropertyValue('--gi-b')) applySettings(_draftSettings || settings);
  const r = giRec(), inc = giCnt(r.src), exp = giCnt(r.out), left = inc - exp;
  // المصروف المنزلي لو أكتر من المنصرف من الدخل العام إلى المصروف المنزلي → الزيادة تتحسب عجز في بطاقة المتبقي/العجز
  const gb = giBalance(currentMonth), giExcess = gb.excess, bad = gb.bad, defAmt = gb.def;
  const uI = giUnc(r.src), uO = giUnc(r.out), uL = uI - uO;
  const setUnc = (id, txt, bad2)=>{ const e = document.getElementById(id); if(!e) return; e.textContent = txt; e.style.display = txt ? 'inline-block' : 'none'; e.classList.toggle('bad', !!bad2); };
  setUnc('giUncInc', uI > 0 ? '🚫 غير محسوب: ' + fmt(uI) : '');
  setUnc('giUncOut', uO > 0 ? '🚫 غير محسوب: ' + fmt(uO) : '');
  setUnc('giUncLeft', (uI > 0 || uO > 0) ? '🚫 ' + (uL < 0 ? 'العجز غير المحسوب: ' : 'المتبقي غير المحسوب: ') + fmt(Math.abs(uL)) : '', uL < 0);
  a.textContent = fmt(inc);
  document.getElementById('giSpent').textContent = fmt(exp);
  document.getElementById('giLeftSq').classList.toggle('bad', bad);
  document.getElementById('giLeftIco').textContent = bad ? '⚠️' : '✅';
  document.getElementById('giLeftLbl').textContent = bad ? 'العجز' : 'المتبقي';
  document.getElementById('giLeft').textContent = (inc > 0 || exp > 0) ? fmt(bad ? defAmt : Math.abs(left)) : '—';
  const gln = document.getElementById('giLeftNote');
  if(gln){ gln.textContent = giExcess > 0.005 ? 'مصرف زيادة عن الدخل العام' : ''; gln.style.display = giExcess > 0.005 ? 'block' : 'none'; }
  const sp = inc > 0 ? exp / inc * 100 : (exp > 0 ? 100 : 0);
  const spCol = sp < 60 ? '#00e676' : (sp < 90 ? '#ffb300' : '#ff3d3d');
  giMeter('giMeterMain', sp, spCol); giMeter('giMeterSpent', sp, spCol);
  document.getElementById('giPctMain').textContent = inc > 0 ? 'صُرف ' + giPctTxt(sp) : '';
  document.getElementById('giPctSpent').textContent = inc > 0 ? giPctTxt(sp) + ' من الدخل' : '';
  let lp, lc, lt;
  if(bad){ lp = inc > 0 ? Math.min(100, defAmt / inc * 100) : 100; lc = '#ff1744'; lt = inc > 0 ? giPctTxt(defAmt / inc * 100) + ' عجز' : ''; }
  else { lp = inc > 0 ? left / inc * 100 : 0; lc = lp > 40 ? '#00e676' : (lp > 10 ? '#ffb300' : '#ff3d3d'); lt = inc > 0 ? giPctTxt(lp) + ' متبقي' : ''; }
  giMeter('giMeterLeft', lp, lc);
  document.getElementById('giPctLeft').textContent = lt;
  try{ const gpg = document.getElementById('giPage'); if(gpg && gpg.classList.contains('open')) renderGIPage(); }catch(e){ console.error(e); }
}
function toggleGI(){ document.getElementById('giWrap').classList.toggle('open'); }

// مصادر الدخل العام
function renderGISources(){
  const r = giRec(), box = document.getElementById('giSrcList');
  document.getElementById('giSrcTotal').textContent = fmt(giCnt(r.src)) + (giUnc(r.src) > 0 ? '   🚫 غير محسوب: ' + fmt(giUnc(r.src)) : '');
  box.innerHTML = r.src.length ? '' : '<div style="color:var(--muted);font-size:12px;text-align:center;">لا توجد مصادر دخل بعد</div>';
  r.src.forEach(x=>{
    const d = document.createElement('div'); d.className = 'gi-row'; if(x.id && !x.auto) d.dataset.id = x.id;
    d.innerHTML = '<span>💵</span><b></b><span></span><button type="button">✏️</button><button type="button">🗑</button>';
    d.children[1].textContent = x.name + (x.date ? ' · ' + dtx(x.date, x) : ''); d.children[2].textContent = fmt(x.amount);
    if(x.auto){
      d.children[0].textContent = x.auto === 'pension' ? '💳' : '🏦';
      const tg = document.createElement('span'); tg.className = 'gi-tag'; tg.textContent = x.counted === false ? '⏳ جاية في موعدها' : '🔄 من أموال'; d.children[1].prepend(tg);
      d.children[3].remove(); d.children[3].remove();
      box.appendChild(d); return;
    }
    if(x.counted === false){ d.classList.add('unc'); const tg = document.createElement('span'); tg.className = 'gi-tag'; tg.textContent = '🚫 غير محسوب'; d.children[1].prepend(tg); }
    d.children[3].onclick = ()=> openGenEdit('✏️ تعديل مصدر الدخل', 'الاسم', x.name, x.amount, (n,a,dt,cn)=>{
      x.name = n || x.name; x.amount = a; if(dt) x.date = dt; if(cn !== undefined) x.counted = cn; save(); renderGISources(); renderGI();
    }, x.date || Date.now(), x.counted !== false);
    d.children[4].onclick = ()=> openConfirm('حذف مصدر الدخل', 'هل تريد حذف "' + x.name + '"؟', ()=>{
      const rr = giRec(); rr.src = rr.src.filter(z=> z.id !== x.id); save(); renderGISources(); renderGI();
    });
    box.appendChild(d);
  });
}
function openGI(){ openGIPage(); }
function openGIAdd(){
  const gd = document.getElementById('giSrcDate'); if(gd) gd.value = dateToInputValue(Date.now());
  const ov = document.getElementById('giOverlay');
  { const h = ov.querySelector('h3'); if(h) h.textContent = '＋ إضافة مصدر دخل'; const sr = ov.querySelector('.gi-sumrow'), ls = document.getElementById('giSrcList'); if(sr) sr.style.display = 'none'; if(ls) ls.style.display = 'none'; }
  ov.classList.add('open');
}
var _gpHide = {src: false, out: false};
try{ Object.assign(_gpHide, JSON.parse(localStorage.getItem('masrofati_gp_hide_v1')) || {}); }catch(e){}
function gpApplyHide(){
  [['src', 'gpSrc', 'gpSrcH'], ['out', 'gpOutList', 'gpOutH']].forEach(function(a){
    const box = document.getElementById(a[1]), h = document.getElementById(a[2]); if(!box || !h) return;
    box.style.display = _gpHide[a[0]] ? 'none' : '';
    h.classList.toggle('closed', !!_gpHide[a[0]]); h.setAttribute('aria-expanded', _gpHide[a[0]] ? 'false' : 'true');
  });
}
function gpToggle(k){ _gpHide[k] = !_gpHide[k]; try{ localStorage.setItem('masrofati_gp_hide_v1', JSON.stringify(_gpHide)); }catch(e){} gpApplyHide(); }
function openGIPage(){ const pg = document.getElementById('giPage'); if(!pg) return; pg.classList.add('open'); pg.scrollTop = 0; renderGIPage(); }
function closeGIPage(){ const pg = document.getElementById('giPage'); if(pg) pg.classList.remove('open'); }
function gpRow(o){
  const d = document.createElement('div'); d.className = 'gp-row ' + (o.cls || '');
  d.innerHTML = '<span class="gp-ic"></span><div class="gp-main"><div class="gp-name"></div><div class="gp-sub"></div><div class="gp-tags"></div></div><div class="gp-amt"></div>';
  d.children[0].textContent = o.ic; d.querySelector('.gp-name').textContent = o.name; d.querySelector('.gp-sub').textContent = o.sub || '';
  if(!o.sub) d.querySelector('.gp-sub').style.display = 'none';
  (o.tags || []).forEach(t=>{ const g = document.createElement('span'); g.className = 'gp-tag ' + (t.c || ''); g.textContent = t.t; d.querySelector('.gp-tags').appendChild(g); });
  edAdd(d.querySelector('.gp-tags'), o.ed);
  d.querySelector('.gp-amt').textContent = fmt(o.amt);
  if(o.acts){ const a = document.createElement('div'); a.className = 'gp-acts'; o.acts.forEach(x=>{ const b = document.createElement('button'); b.type = 'button'; b.className = 'gp-mb'; b.textContent = x.t; b.onclick = x.fn; a.appendChild(b); }); d.appendChild(a); }
  return d;
}
function renderGIPage(){
  const pg = document.getElementById('giPage'); if(!pg || currentMonth === null || !data[currentYear]) return;
  const r = giRec(), inc = giCnt(r.src), exp = giCnt(r.out), left = inc - exp, bad = left < 0 && (inc > 0 || exp > 0);
  document.getElementById('gpMonth').textContent = MONTHS[currentMonth] + ' ' + toArabicDigits(currentYear);
  document.getElementById('gpInc').textContent = fmt(inc);
  document.getElementById('gpOut').textContent = fmt(exp);
  document.getElementById('gpLeft').textContent = (inc > 0 || exp > 0) ? fmt(Math.abs(left)) : '—';
  document.getElementById('gpLeftLbl').textContent = bad ? '⚠️ العجز' : '✅ المتبقي';
  document.getElementById('gpHero').classList.toggle('bad', bad);
  const sp = inc > 0 ? Math.min(100, exp / inc * 100) : (exp > 0 ? 100 : 0);
  document.getElementById('gpBar').style.width = sp + '%';
  document.getElementById('gpPct').textContent = inc > 0 ? 'صُرف ' + giPctTxt(exp / inc * 100) + ' من الدخل' : 'لسه مفيش دخل مسجّل في الشهر ده';
  const sum = f => r.src.filter(f).reduce((a,x)=> a + (Number(x.amount) || 0), 0);
  document.getElementById('gpManual').textContent = fmt(sum(x=> !x.auto && x.counted !== false));
  document.getElementById('gpBank').textContent = fmt(sum(x=> x.auto === 'bank' && x.counted !== false));
  document.getElementById('gpPen').textContent = fmt(sum(x=> x.auto === 'pension' && x.counted !== false));
  document.getElementById('gpPend').textContent = fmt(sum(x=> x.auto && x.counted === false));
  const box = document.getElementById('gpSrc'); box.innerHTML = '';
  document.getElementById('gpSrcCnt').textContent = r.src.length ? toArabicDigits(r.src.length) + ' بند' : '';
  if(!r.src.length){ const e = document.createElement('div'); e.className = 'gp-empty'; e.textContent = 'لسه مفيش مصادر دخل. دوس «＋ إضافة دخل» أو سجّل فوائد ومعاشات في «أموال» وهتظهر هنا لوحدها.'; box.appendChild(e); }
  sortDescByDate(r.src).forEach(x=>{
    const dt = x.date ? dtx(x.date, x) : '';
    if(x.auto){
      const pend = x.counted === false, day = x.date ? toArabicDigits(new Date(x.date).getDate()) : '';
      box.appendChild(gpRow({cls: x.auto + (pend ? ' pend' : ''), ic: x.auto === 'pension' ? '💳' : '🏦', name: x.name, sub: (x.auto === 'pension' ? 'معاش' : 'فايدة بنك') + ' \u200f·\u200f من «أموال» \u200f·\u200f ' + dt, amt: x.amount,
        tags: [pend ? {t: '⏳ هتتحوّل يوم ' + day, c: 'w'} : {t: '✅ تم التحويل والصرف'}]}));
    } else {
      box.appendChild(gpRow({ed: x, cls: x.counted === false ? 'unc' : '', ic: '💵', name: x.name, sub: dt, amt: x.amount, tags: x.counted === false ? [{t: '🚫 غير محسوب في الإجمالي', c: 'n'}] : [],
        acts: [{t: '✏️', fn: ()=> gpEditSrc(x)}, {t: '🗑', fn: ()=> gpDelSrc(x)}]}));
    }
  });
  gpApplyHide();
  const ob = document.getElementById('gpOutList'); ob.innerHTML = '';
  document.getElementById('gpOutCnt').textContent = r.out.length ? toArabicDigits(r.out.length) + ' عملية' : '';
  if(!r.out.length){ const e = document.createElement('div'); e.className = 'gp-empty'; e.textContent = 'لسه ماصرفتش من الدخل العام في الشهر ده.'; ob.appendChild(e); }
  sortDescByDate(r.out).forEach(x=>{
    const dd = GI_DEST[x.dest] || GI_DEST.income;
    ob.appendChild(gpRow({cls: 'out' + (x.counted === false ? ' unc' : ''), ic: dd.ic, name: 'إلى ' + dd.n, sub: (x.note ? x.note + ' \u200f·\u200f ' : '') + (x.date ? dtx(x.date, x) : ''), amt: x.amount, tags: x.counted === false ? [{t: '🚫 غير محسوب', c: 'n'}] : []}));
  });
}
function gpEditSrc(x){ openGenEdit('✏️ تعديل مصدر الدخل', 'الاسم', x.name, x.amount, (n,a,dt,cn)=>{ x.name = n || x.name; x.amount = a; x.edAt = Date.now(); if(dt) x.date = dt; if(cn !== undefined) x.counted = cn; save(); renderGISources(); renderGI(); }, x.date || Date.now(), x.counted !== false); }
function gpDelSrc(x){ openConfirm('حذف مصدر الدخل', 'هل تريد حذف "' + x.name + '"؟', ()=>{ { const mr = (data.moneyOut || []).find(z=> z.dest === 'gen' && !z.gi && (z.id + 's') === x.id); if(mr){ cmoUndo(mr); data.moneyOut = data.moneyOut.filter(z=> z.id !== mr.id); try{ cmoRender(); renderDetail(); }catch(e){} } } const rr = giRec(); rr.src = rr.src.filter(z=> z.id !== x.id); save(); renderGISources(); renderGI(); }); }
function closeGI(){ document.getElementById('giOverlay').classList.remove('open'); }
function addGISource(){
  const n = document.getElementById('giSrcName').value.trim(), amt = Number(document.getElementById('giSrcAmt').value) || 0;
  if(!n || amt <= 0){ showToast('من فضلك أدخل اسم ومبلغ صحيحين', false); return; }
  giRec().src.push({id: uid(), name: n, amount: amt, counted: document.getElementById('giSrcCounted').checked, date: inputValueToDate(document.getElementById('giSrcDate').value, Date.now())});
  document.getElementById('giSrcCounted').checked = true;
  document.getElementById('giSrcName').value = ''; document.getElementById('giSrcAmt').value = ''; document.getElementById('giSrcDate').value = dateToInputValue(Date.now());
  save(); renderGISources(); renderGI(); showToast('تمت إضافة مصدر الدخل', true);
}

// الصرف من الدخل العام: إلى المصروف المنزلي أو زكاتي
const GI_DEST = { income:{n:'المصروف المنزلي', ic:'💰'}, zakat:{n:'زكاتي', ic:'🕌'}, charity:{n:'صدقات وتبرعات', ic:'🎁'}, other:{n:'أخرى', ic:'📦'}, grp:{n:'مجموعة من المصروف المنزلي', ic:'📁'} };
let _giDest = 'income', _giFilter = null;
function setGIFilter(f){
  _giFilter = (f === _giFilter) ? null : f;
  renderGIOut();
}
function setGIDest(d){
  _giDest = d; _giFilter = d; renderGIOut();
  document.getElementById('giDestInc').classList.toggle('active', d === 'income');
  document.getElementById('giDestZk').classList.toggle('active', d === 'zakat');
  document.getElementById('giDestOth').classList.toggle('active', d === 'other');
}
function giDateTxt(d){
  if(!d) return 'بدون تاريخ';
  try{ return new Date(d + 'T12:00:00').toLocaleDateString(dateLocale(), {weekday:'long', day:'numeric', month:'long'}); }catch(e){ return d; }
}
function renderGIOut(){
  const r = giRec(), box = document.getElementById('giOutList'), inc = giCnt(r.src), tot = giCnt(r.out);
  const uI = giUnc(r.src), uO = giUnc(r.out), ur = document.getElementById('giOutUncRow');
  ur.style.display = (uI > 0 || uO > 0) ? 'flex' : 'none';
  document.getElementById('giOutUnc').textContent = '🚫 غير محسوب — دخل: ' + fmt(uI) + ' · صرف: ' + fmt(uO) + ' · ' + (uI - uO < 0 ? 'عجز: ' : 'متبقي: ') + fmt(Math.abs(uI - uO));
  document.getElementById('giOutInc').textContent = fmt(inc);
  document.getElementById('giOutTot').textContent = fmt(tot);
  document.getElementById('giOutToInc').textContent = fmt(giCnt(r.out.filter(x=> x.dest === 'income')));
  document.getElementById('giOutToZk').textContent = fmt(giCnt(r.out.filter(x=> x.dest === 'zakat')));
  document.getElementById('giOutToOth').textContent = fmt(giCnt(r.out.filter(x=> x.dest === 'other')));
  box.innerHTML = r.out.length ? '' : '<div style="color:var(--muted);font-size:12px;text-align:center;">لا يوجد صرف بعد</div>';
  ['giChipAll','giChipInc','giChipZk','giChipOth'].forEach((id,k)=> document.getElementById(id).classList.toggle('on', (k === 0 && !_giFilter) || (k === 1 && _giFilter === 'income') || (k === 2 && _giFilter === 'zakat') || (k === 3 && _giFilter === 'other')));
  const shown = _giFilter ? r.out.filter(x=> x.dest === _giFilter) : r.out;
  if(_giFilter && !shown.length) box.innerHTML = '<div style="color:var(--muted);font-size:12px;text-align:center;">لا يوجد صرف إلى ' + (GI_DEST[_giFilter] || GI_DEST.income).n + ' بعد</div>';
  const sorted = sortDescByDate(shown);
  let last = null;
  sorted.forEach(x=>{
    if(x.date !== last){ last = x.date; const h = document.createElement('div'); h.className = 'date-sep'; h.textContent = '📅 ' + giDateTxt(x.date); box.appendChild(h); }
    const d = document.createElement('div'); d.className = 'gi-row';
    d.innerHTML = '<span></span><b></b><span></span><button type="button">✏️</button><button type="button">🗑</button>';
    d.children[0].textContent = (GI_DEST[x.dest] || GI_DEST.income).ic;
    d.children[1].textContent = x.note || (GI_DEST[x.dest] || GI_DEST.income).n;
    if(x.counted === false){ d.classList.add('unc'); const tg = document.createElement('span'); tg.className = 'gi-tag'; tg.textContent = '🚫 غير محسوب'; d.children[1].prepend(tg); }
    d.children[2].textContent = fmt(x.amount);
    edAdd(d.children[1], x);
    d.children[3].onclick = ()=> openGenEdit('✏️ تعديل الصرف', 'ملاحظة', x.note, x.amount, (n,a)=> editGIOut(x.id, n, a));
    d.children[4].onclick = ()=> openConfirm('حذف عملية الصرف', (x.dest === 'other' ? 'هتتحذف عملية الصرف دي. متأكد؟' : 'سيتم التراجع عنها من ' + (GI_DEST[x.dest] || GI_DEST.income).n + '. متأكد؟'), ()=> deleteGIOut(x.id));
    box.appendChild(d);
  });
}
function openGIOut(){ _giFilter = null; renderGIOut(); document.getElementById('giOutOverlay').classList.add('open'); }
function closeGIOut(){ document.getElementById('giOutOverlay').classList.remove('open'); }
function giLabel(note){ return 'من الدخل العام' + (note ? ' — ' + note : ''); }
function giAfter(){ save(); renderGIOut(); renderGI(); renderZakat(); try{ renderZM(); }catch(e){} if(typeof renderDetail === 'function') renderDetail(); }
function addGIOut(){
  const amt = Number(document.getElementById('giOutAmt').value) || 0, note = document.getElementById('giOutNote').value.trim();
  if(amt <= 0){ showToast('اكتب مبلغ الصرف', false); return; }
  const counted = document.getElementById('giOutCounted').checked;
  const rec = {id: uid(), dest: _giDest, amount: amt, note, counted, date: new Date().toISOString().slice(0,10)};
  if(!counted || _giDest === 'other'){ /* غير محسوب أو «أخرى»: بيتسجل بس من غير تحويل */ }
  else if(_giDest === 'zakat'){ zkGet().adds.push({id: rec.id, name: giLabel(note), amount: amt, date: rec.date}); }
  else { const mon = data[currentYear][currentMonth]; if(!mon.incomeSources) mon.incomeSources = []; mon.incomeSources.push({id: rec.id, name: giLabel(note), amount: amt, counted: true, date: opsMs(rec.date)}); }
  giRec().out.push(rec);
  document.getElementById('giOutAmt').value = ''; document.getElementById('giOutNote').value = ''; document.getElementById('giOutCounted').checked = true;
  giAfter();
  showToast(counted ? 'تم الصرف إلى ' + (GI_DEST[_giDest] || GI_DEST.income).n + ' ✅' : 'اتسجّل صرف غير محسوب 🚫', true);
}
function editGIOut(id, note, amt){
  const rec = giRec().out.find(x=> x.id === id); if(!rec) return;
  rec.note = note; rec.amount = amt; rec.edAt = Date.now();
  const mon = data[currentYear][currentMonth];
  const inc = (mon.incomeSources || []).find(x=> x.id === id); if(inc){ inc.name = giLabel(note); inc.amount = amt; }
  { const f = findNode(mon.groups || [], id); if(f && f.node.type === 'expense'){ f.node.name = giLabel(note); f.node.amount = amt; } }
  const z = zkGet(), za = z.adds.find(x=> x.id === id); if(za){ za.name = giLabel(note); za.amount = amt; }
  const zp = z.payments.find(x=> x.id === id); if(zp){ zp.note = giLabel(note); zp.amount = amt; }
  edStampIds([id]);
  giAfter();
}
function deleteGIOut(id){
  { const mr = (data.moneyOut || []).find(z=> z.id === id && z.dest === 'gen' && !z.gi); if(mr){ cmoUndo(mr); data.moneyOut = data.moneyOut.filter(z=> z.id !== id); } }
  const r = giRec(), mon = data[currentYear][currentMonth];
  [id, id + 'g'].forEach(function(k){ const f = findNode(mon.groups || [], k); if(f && f.node.type === 'expense') f.arr.splice(f.index, 1); });
  r.out = r.out.filter(x=> x.id !== id);
  mon.incomeSources = (mon.incomeSources || []).filter(x=> x.id !== id);
  const z = zkGet(); z.adds = z.adds.filter(x=> x.id !== id); z.payments = z.payments.filter(x=> x.id !== id);
  giAfter();
}
function groupItemDates(){
  // التاريخ بيظهر مرة واحدة فوق كل يوم (day-header)، فنخفي تكراره تحت كل مصروف
  document.querySelectorAll('#groupsList .day-header').forEach(h=>{
    let n = h.nextElementSibling;
    while(n && n.classList.contains('item-row')){ n.classList.add('sep-done'); n = n.nextElementSibling; }
  });
}
// ===== GENERAL INCOME JS END =====
// ===== MODAL SCROLL LOCK JS =====
(function(){
  let locked = false, savedY = 0;
  function anyOpen(){ return !!document.querySelector('.modal-overlay.open'); }
  function lock(){
    if(locked || document.body.classList.contains('scroll-locked')) return; locked = true;
    document.addEventListener('touchstart', onTS, {passive:true}); document.addEventListener('touchend', onTE, {passive:true}); document.addEventListener('touchcancel', onTE, {passive:true});
    document.addEventListener('touchmove', onTM, {passive:false}); document.addEventListener('wheel', onWH, {passive:false});
    savedY = window.pageYOffset || document.documentElement.scrollTop || 0;
    document.body.style.top = (-savedY) + 'px';
    document.body.classList.add('modal-locked');
  }
  function unlock(){
    if(!locked) return; locked = false;
    document.removeEventListener('touchmove', onTM, {passive:false}); document.removeEventListener('wheel', onWH, {passive:false});
    document.removeEventListener('touchstart', onTS, {passive:true}); document.removeEventListener('touchend', onTE, {passive:true}); document.removeEventListener('touchcancel', onTE, {passive:true}); _blk = null;
    document.body.classList.remove('modal-locked');
    document.body.style.top = '';
    window.scrollTo(0, savedY);
  }
  function sync(){ anyOpen() ? lock() : unlock(); }
  var _syncQ = false; new MutationObserver(function(){ if(_syncQ) return; _syncQ = true; requestAnimationFrame(function(){ _syncQ = false; sync(); }); }).observe(document.body, {attributes:true, attributeFilter:['class'], subtree:true});
  // اللمس على الخلفية أو على محتوى مش بيتحرك ما يحرّكش الصفحة اللي تحتيه
  function scrollableUp(el, overlay){
    while(el && el.nodeType === 1){
      const cs = getComputedStyle(el);
      if((cs.overflowY === 'auto' || cs.overflowY === 'scroll') && el.scrollHeight > el.clientHeight + 1) return true;
      if(el === overlay) break;
      el = el.parentElement;
    }
    return false;
  }
  // 8404: القرار بيتاخد مرة واحدة أول ما الصباع ينزل (بدل فحص الأنماط مع كل حركة لمس، وده كان بيبطّأ ويعلّق السحب)
  var _blk = null;
  function decide(t){
    const overlay = t && t.closest ? t.closest('.modal-overlay.open, .gp.open') : null;
    return !overlay || !scrollableUp(t, overlay);
  }
  function onTS(e){ _blk = locked ? decide(e.target) : null; }
  function onTE(){ _blk = null; }
  function onTM(e){
    if(!locked) return;
    if(_blk === null) _blk = decide(e.target);
    if(_blk && e.cancelable) e.preventDefault();
  }
  function onWH(e){
    if(!locked) return;
    const overlay = e.target.closest ? e.target.closest('.modal-overlay.open, .gp.open') : null;
    if(!overlay || !scrollableUp(e.target, overlay)) e.preventDefault();
  }
  sync();
})();
// ===== MODAL SCROLL LOCK JS END =====


// ===== ZAKAT JS START =====
function zkGet(){
  if(!data.zakat || typeof data.zakat !== 'object') data.zakat = {};
  const y = String(currentYear), m = (currentMonth === null || currentMonth === undefined) ? 0 : currentMonth;
  let yr = data.zakat[y];
  if(!yr || typeof yr !== 'object') yr = data.zakat[y] = {};
  if('payments' in yr || 'total' in yr){ // بيانات قديمة على مستوى السنة -> الشهر الحالي
    const leg = {total: Number(yr.total) || 0, payments: Array.isArray(yr.payments) ? yr.payments : []};
    yr = data.zakat[y] = {};
    yr[m] = {adds: leg.total > 0 ? [{id:'lgz', name:'إجمالي الزكاة', amount: leg.total}] : [], payments: leg.payments};
  }
  let z = yr[m]; if(!z || typeof z !== 'object') z = yr[m] = {};
  if(!Array.isArray(z.adds)) z.adds = [];
  if(!Array.isArray(z.payments)) z.payments = [];
  if(Number(z.total) > 0) z.adds.unshift({id:'lgt' + m, name:'إجمالي الزكاة', amount: Number(z.total)});
  delete z.total;
  return z;
}
const zkSum = arr => arr.reduce((a,p)=> a + (Number(p.amount) || 0), 0);
/* 8518: أرقام بطاقات الزكاة في الشهر الحالي = نفس أرقام سطر «قسط الزكاة الشهري» (القسط / المنصرف / باقي القسط) */
function zkCardVals(){
  const z = zkGet(), tot = zkSum(z.adds), paid = zkSum(z.payments);
  try{
    const now = new Date();
    const pl = zkPlan();
    if(pl){
      const cur = now.getFullYear() * 12 + now.getMonth(), v = currentYear * 12 + currentMonth, endI = pl.end.getFullYear() * 12 + pl.end.getMonth();
      if(v === cur) return {tot: Math.round(pl.inst), paid: Math.round(pl.paidNow), left: Math.round(pl.remMonth)};
      if(v > cur && v <= endI){   // 8519: كل الشهور الجاية لحد قبل الاستحقاق بشهر بتتحدّث لحظيًا مع أي صرف
        const pv = zkSum(z.payments);
        return {tot: Math.round(pl.instNext), paid: Math.round(pv), left: Math.round(Math.max(0, pl.instNext - pv))};
      }
    }
  }catch(e){}
  return {tot: tot, paid: paid, left: tot - paid};
}
function renderZakat(){
  const el = document.getElementById('zkTotal'); if(!el || currentMonth === null || !data[currentYear]) return;
  if(!document.documentElement.style.getPropertyValue('--zk-b')) applySettings(_draftSettings || settings);
  const cv = zkCardVals(), tot = cv.tot, paid = cv.paid, left = cv.left;
  document.getElementById('zkTotLbl').textContent = 'زكاتي لشهر ' + MONTHS[currentMonth];
  el.textContent = fmt(tot);
  document.getElementById('zkPaid').textContent = fmt(paid);
  document.getElementById('zkLeft').textContent = fmt(Math.max(left, 0));
  try{ renderZkPlan(); }catch(e){}
}
function toggleZakat(){ document.getElementById('zkWrap').classList.toggle('open'); }
function toggleZakatNote(){ const z = zkGet(); showToast('الباقي = الإجمالي − المنصرف (' + fmt(zkCardVals().left) + ')', true); }
let _zkMode = 'adds';
function openZakatModal(mode){
  _zkMode = mode;
  const adds = mode === 'adds';
  document.getElementById('zkTitle').textContent = adds ? '💰 زكاتي لشهر ' + MONTHS[currentMonth] : '🤲 منصرف الزكاة — ' + MONTHS[currentMonth];
  document.getElementById('zkSumLbl').firstChild.textContent = adds ? 'الإجمالي: ' : 'المنصرف: ';
  document.getElementById('zkNameLbl').textContent = adds ? 'الاسم (اختياري)' : 'ملاحظة (اختياري)';
  document.getElementById('zkNameIn').value = ''; document.getElementById('zkAmtIn').value = '';
  renderZakatList();
  document.getElementById('zkOverlay').classList.add('open');
}
function openZakatTotal(){ openZakatModal('adds'); }
function openZakatPaid(){ openZakatModal('payments'); }
function renderZakatList(){
  const z = zkGet(), arr = sortDescByDate(z[_zkMode]), box = document.getElementById('zkList');
  document.getElementById('zkSumVal').textContent = fmt(zkSum(arr));
  box.innerHTML = arr.length ? '' : '<div style="color:var(--muted);font-size:12px;text-align:center;">لا توجد بنود بعد</div>';
  arr.forEach(x=>{
    const d = document.createElement('div'); d.className = 'gi-row'; if(x.id) d.dataset.id = x.id;
    d.innerHTML = '<span></span><b></b><span></span><button type="button">✏️</button><button type="button">🗑</button>';
    d.children[0].textContent = _zkMode === 'adds' ? '💰' : '🤲';
    d.children[1].textContent = (_zkMode === 'adds' ? (x.name || 'زكاتي') : (x.note || 'دفعة'));
    d.children[2].textContent = fmt(x.amount);
    d.children[3].onclick = ()=> openGenEdit('✏️ تعديل', _zkMode === 'adds' ? 'الاسم' : 'ملاحظة', _zkMode === 'adds' ? x.name : x.note, x.amount, (n,a)=>{
      if(_zkMode === 'adds') x.name = n || 'زكاتي'; else x.note = n; x.amount = a;
      save(); renderZakatList(); renderZakat();
    });
    d.children[4].onclick = ()=> openConfirm('حذف البند', 'هل تريد حذف هذا البند؟', ()=>{
      z[_zkMode] = z[_zkMode].filter(q=> q.id !== x.id); save(); renderZakatList(); renderZakat();
    });
    box.appendChild(d);
  });
}
function addZakatItem(){
  const amt = Number(document.getElementById('zkAmtIn').value) || 0, txt = document.getElementById('zkNameIn').value.trim();
  if(amt <= 0){ showToast('اكتب المبلغ', false); return; }
  const z = zkGet(), date = new Date().toISOString().slice(0,10);
  if(_zkMode === 'adds') z.adds.push({id: uid(), name: txt || 'زكاتي', amount: amt, date});
  else z.payments.push({id: uid(), amount: amt, note: txt, date});
  document.getElementById('zkNameIn').value = ''; document.getElementById('zkAmtIn').value = '';
  save(); renderZakatList(); renderZakat(); showToast('تم الحفظ ✅', true);
}
// ===== صفحة إجمالي منصرف الزكاة: صرف (جهة + قيمة + تاريخ) بيتخصم من زكاة المال =====
function zkGetAt(y, m){ const sy = currentYear, sm = currentMonth; currentYear = y; currentMonth = m; try{ return zkGet(); } finally{ currentYear = sy; currentMonth = sm; } }
function zpYearPays(y){
  const out = [], z = data.zakat; y = Number(y); if(!z || typeof z !== 'object') return out;
  Object.keys(z).forEach(function(k){
    if(!z[k] || typeof z[k] !== 'object') return;
    if('payments' in z[k] || 'total' in z[k]) zkGetAt(Number(k), 0);   // تحويل البيانات القديمة لمستوى الشهر
    Object.keys(z[k]).forEach(function(mk){ const mo = z[k][mk]; if(mo && typeof mo === 'object' && Array.isArray(mo.payments)) mo.payments.forEach(function(p){ if((p.zy !== undefined ? Number(p.zy) : Number(k)) === y) out.push({p: p, m: Number(mk), bucket: mo}); }); });
  });
  out.sort(function(a, b){ return String(b.p.date || '').localeCompare(String(a.p.date || '')) || (b.m - a.m); });
  return out;
}
var _zpYear = null;
/* 8512: مبالغ «إضافة رصيد زكاة» (zd) بتتحسب كمان على المستحق */
function zmExtraList(y){ try{ return zpYearAdds(y).filter(function(x){ return x.p && x.p.zd; }); }catch(e){ return []; } }
function zmExtraFor(y){ return zmExtraList(y).reduce(function(s, x){ return s + (Number(x.p.amount) || 0); }, 0); }
function zpDueTotal(y){ return zpZmOf(y) + zmExtraFor(y); }
function zpZmOf(y){
  if(y === currentYear) return zmGet();
  const sn = data.zakatSnap && data.zakatSnap[y];
  return Number(data.zakatMal && data.zakatMal[y]) || (sn && sn.c ? Number(sn.c.zk) || 0 : 0);
}
function zpYears(){
  const set = {}; set[currentYear] = 1;
  for(let y = currentYear - 1; y >= currentYear - 5; y--){ if(zpZmOf(y) > 0 || zmPaidFor(y) > 0) set[y] = 1; }
  return Object.keys(set).map(Number).sort(function(a, b){ return b - a; });
}
function zpSetYear(y){ _zpYear = y; renderZmPay(); }
function zpMonthFor(date, zy){ return Number(date.slice(0, 4)) === zy ? Number(date.slice(5, 7)) - 1 : 11; }
function openZmPay(){
  const pg = document.getElementById('zpPage'); if(!pg) return;
  document.getElementById('zpDate').value = dateToInputValue(Date.now()); document.getElementById('zpDest').value = ''; document.getElementById('zpAmt').value = '';
  _zpYear = currentYear; pg.classList.add('open'); pg.scrollTop = 0; renderZmPay();
}
function closeZmPay(){ const pg = document.getElementById('zpPage'); if(pg) pg.classList.remove('open'); }
function zpPick(t){ const i = document.getElementById('zpDest'); i.value = t; i.focus(); }
function renderZmPay(){
  if(!_zpYear) _zpYear = currentYear;
  const y = _zpYear, zmBase = zpZmOf(y), zm = zpDueTotal(y), paid = zmPaidFor(y), left = zm - paid, bad = left < 0;
  { const yb = document.getElementById('zpYears'); yb.innerHTML = '';
    const ys = zpYears(); if(ys.length > 1) ys.forEach(function(yy){ const b = document.createElement('button'); b.type = 'button'; const lf = zpZmOf(yy) - zmPaidFor(yy); b.innerHTML = '<span></span><small></small>'; b.children[0].textContent = 'زكاة ' + toArabicDigits(yy); b.children[1].textContent = lf > 0.5 ? 'متبقي ' + fmt(lf) : (zpZmOf(yy) > 0 ? '✅ اتخرجت' : '—'); if(yy === y) b.classList.add('active'); b.onclick = function(){ zpSetYear(yy); }; yb.appendChild(b); }); }
  document.getElementById('zpFormT').textContent = '🤲 صرف زكاة عن سنة ' + toArabicDigits(y);
  document.getElementById('zpYear').textContent = 'زكاة المال ' + toArabicDigits(y);
  document.getElementById('zpZm').textContent = fmt(zm);
  { const bx = document.getElementById('zpBrk'), ex = zmExtraList(y); bx.innerHTML = '';
    if(ex.length){ bx.style.display = '';
      const r0 = document.createElement('div'); r0.innerHTML = '<span>⚖️ الزكاة المستحقة</span><b></b>'; r0.children[1].textContent = fmt(zmBase); bx.appendChild(r0);
      ex.forEach(function(x){ const r = document.createElement('div'); r.innerHTML = '<span></span><b></b>'; r.children[0].textContent = '📝 ' + (x.p.note || x.p.name || 'إضافة'); r.children[1].textContent = fmt(x.p.amount); bx.appendChild(r); });
    } else bx.style.display = 'none'; }
  document.getElementById('zpPaid').textContent = fmt(paid);
  { const av = zmAvailFor(y); document.getElementById('zpAvail').textContent = fmt(av); document.getElementById('zpAvBox').classList.toggle('neg', av < -0.5); document.getElementById('zpAvLbl').textContent = av < -0.5 ? '⚠️ عجز' : '💳 المتاح';
    document.getElementById('zfFormT').textContent = '💳 إضافة رصيد لزكاة ' + toArabicDigits(y);
    const fa = zpYearAdds(y), fb = document.getElementById('zfList'); fb.innerHTML = '';
    document.getElementById('zfCnt').textContent = fa.length ? toArabicDigits(fa.length) + ' عملية' : '';
    if(!fa.length){ const e = document.createElement('div'); e.className = 'gp-empty'; e.textContent = 'مفيش رصيد داخل للزكاة في ' + toArabicDigits(y) + ' لسه.'; fb.appendChild(e); }
    fa.forEach(function(x){ const q = x.p, dt = q.date ? dtx(new Date(q.date + 'T12:00:00').getTime(), q) : MONTHS[x.m];
      const mv = {t: '🗓', fn: function(){ zfPickYear(x); }}; fb.appendChild(gpRow({ed: q, cls: '', ic: '💳', name: q.name || 'رصيد زكاة', sub: (q.na ? '⚖️ للاستحقاق فقط · ' : (q.zd ? '' : '💳 للرصيد فقط · ')) + (q.note ? '📝 ' + q.note + ' · ' : '') + dt + (x.by !== y ? ' · اتسجّل في ' + toArabicDigits(x.by) : ''), amt: q.amount, acts: q.zf ? [mv, {t: '✏️', fn: function(){ zfEdit(x); }}, {t: '🗑', fn: function(){ zfDel(x); }}] : [mv]})); }); }
  document.getElementById('zpLeft').textContent = fmt(Math.abs(left));
  document.getElementById('zpLeftLbl').textContent = bad ? '⚠️ زيادة عن المطلوب' : '⏳ المتبقي';
  document.getElementById('zpHero').classList.toggle('bad', bad);
  document.getElementById('zpBar').style.width = (zm > 0 ? Math.min(100, paid / zm * 100) : (paid > 0 ? 100 : 0)) + '%';
  document.getElementById('zpPct').textContent = zm > 0 ? 'اتصرف ' + toArabicDigits(Math.round(paid / zm * 100)) + '٪ من الزكاة' : 'زكاة المال لسه مش محسوبة لهذه السنة';
  const arr = zpYearPays(y), box = document.getElementById('zpList'); box.innerHTML = '';
  document.getElementById('zpCnt').textContent = arr.length ? toArabicDigits(arr.length) + ' عملية' : '';
  if(!arr.length){ const e = document.createElement('div'); e.className = 'gp-empty'; e.textContent = 'لسه ما صرفتش زكاة في ' + toArabicDigits(y) + '.'; box.appendChild(e); }
  const dests = {}; arr.forEach(function(x){ if(x.p.note) dests[x.p.note] = 1; });
  const dl = document.getElementById('zpDestList'); dl.innerHTML = ''; Object.keys(dests).slice(0, 20).forEach(function(n){ const o = document.createElement('option'); o.value = n; dl.appendChild(o); });
  const chips = document.getElementById('zpChips'); chips.innerHTML = '';
  Object.keys(dests).slice(0, 4).concat(['أسرة محتاجة', 'أقارب', 'جمعية خيرية', 'علاج']).filter(function(v, i, a){ return a.indexOf(v) === i; }).slice(0, 7).forEach(function(n){ const b = document.createElement('button'); b.type = 'button'; b.textContent = n; b.onclick = function(){ zpPick(n); }; chips.appendChild(b); });
  arr.forEach(function(x){
    const p = x.p, dt = p.date ? dtx(new Date(p.date + 'T12:00:00').getTime(), p) : MONTHS[x.m];
    box.appendChild(gpRow({ed: p, cls: 'out', ic: '🤲', name: p.note || 'دفعة زكاة', sub: dt, amt: p.amount, acts: [{t: '✏️', fn: function(){ zpEdit(x); }}, {t: '🗑', fn: function(){ zpDel(x); }}]}));
  });
}
function zpYearAdds(y){
  const out = [], z = data.zakat; y = Number(y); if(!z || typeof z !== 'object') return out;
  Object.keys(z).forEach(function(k){
    if(!z[k] || typeof z[k] !== 'object') return;
    if('payments' in z[k] || 'total' in z[k]) zkGetAt(Number(k), 0);
    Object.keys(z[k]).forEach(function(mk){
      zkGetAt(Number(k), Number(mk)); const mo = z[k][mk];
      if(mo && Array.isArray(mo.adds)) mo.adds.forEach(function(p){ const zy = p.zy !== undefined ? Number(p.zy) : Number(k); if(zy === y) out.push({p: p, m: Number(mk), by: Number(k), bucket: mo}); });
    });
  });
  out.sort(function(a, b){ return String(b.p.date || '').localeCompare(String(a.p.date || '')) || (b.m - a.m); });
  return out;
}
// تغيير سنة الزكاة اللي المبلغ ده بيتحسب عليها
var _zfYrX = null;
function zfPickYear(x){
  _zfYrX = x; const box = document.getElementById('zfYrChips'); box.innerHTML = '';
  const ry = new Date().getFullYear(), set = {}; set[ry] = 1; set[ry - 1] = 1; set[ry - 2] = 1; zpYears().forEach(function(y){ set[y] = 1; });
  const cur = x.p.zy !== undefined ? Number(x.p.zy) : x.by;
  Object.keys(set).map(Number).sort(function(a, b){ return b - a; }).forEach(function(yy){
    const b = document.createElement('button'); b.type = 'button'; b.innerHTML = '<span></span><small></small>'; b.children[0].textContent = 'زكاة ' + toArabicDigits(yy);
    const lf = zpZmOf(yy) - zmPaidFor(yy); b.children[1].textContent = 'المتاح ' + fmt(zmAvailFor(yy)); if(yy === cur) b.classList.add('active');
    b.onclick = function(){ if(_zfYrX){ _zfYrX.p.zy = yy; delete _zfYrX.p.auto; } closeZfYr(); zpAfter(); showToast('اتنقل المبلغ لرصيد زكاة ' + toArabicDigits(yy) + ' ✅', true); };
    box.appendChild(b);
  });
  document.getElementById('zfYrOverlay').classList.add('open');
}
function closeZfYr(){ _zfYrX = null; document.getElementById('zfYrOverlay').classList.remove('open'); }
function zfAdd(){
  const src = document.getElementById('zfSrc').value.trim(), amt = Number(document.getElementById('zfAmt').value) || 0, note = (document.getElementById('zfNote').value || '').trim(), mode = (document.getElementById('zfMode') || {}).value || 'both';
  if(amt <= 0){ showToast('اكتب القيمة', false); return; }
  const zy = _zpYear || currentYear, date = dateToInputValue(Date.now());
  zkGetAt(zy, zpMonthFor(date, zy)).adds.push({id: uid(), name: src || 'رصيد زكاة', amount: amt, date: date, zf: true, zy: zy, zd: (mode !== 'avail'), na: (mode === 'due'), note: note});
  document.getElementById('zfSrc').value = ''; document.getElementById('zfAmt').value = ''; document.getElementById('zfNote').value = ''; document.getElementById('zfMode').value = 'both';
  zpAfter(); showToast((mode === 'due' ? 'اتضاف للاستحقاق فقط' : mode === 'avail' ? 'اتضاف للرصيد المتاح فقط' : 'اتضاف للرصيد المتاح وللمستحق') + ' لزكاة ' + toArabicDigits(zy) + ' ✅', true);
}
function zfEdit(x){ const q = x.p; openGenEdit('✏️ تعديل رصيد الزكاة', 'المصدر', q.name, q.amount, function(n, a){ q.name = n || q.name || 'رصيد زكاة'; q.amount = a; q.edAt = Date.now(); zpAfter(); }); }
function zfDel(x){ openConfirm('حذف رصيد الزكاة', 'هل تريد حذف الرصيد ده؟ هيتخصم من الرصيد المتاح.', function(){ x.bucket.adds = x.bucket.adds.filter(function(q){ return q.id !== x.p.id; }); zpAfter(); }); }
/* 8321: لما المتبقي من زكاة السنة يوصل صفر نطلّع رسالة تهنئة */
function zkLeftFor(y){ return zpDueTotal(y) - zmPaidFor(y); }
function zkDoneCheck(y, before){
  try{
    if(!(zpZmOf(y) > 0) || !(before > 0.5)) return;
    const left = zkLeftFor(y); if(left > 0.5) return;
    document.getElementById('zkDoneMsg').innerHTML = '';
    const m = document.getElementById('zkDoneMsg');
    m.appendChild(document.createTextNode('تمّ أداء زكاة سنة ' + toArabicDigits(y) + ' بالكامل ✅'));
    const sm = document.createElement('small'); sm.textContent = left < -0.5 ? 'وصرفت ' + fmt(-left) + ' زيادة عن الواجب — جعلها الله صدقة مقبولة.' : 'المتبقي ٠ — جعلها الله في ميزان حسناتك.'; m.appendChild(sm);
    document.getElementById('zkDoneOverlay').classList.add('open');
  }catch(e){}
}
function closeZkDone(){ document.getElementById('zkDoneOverlay').classList.remove('open'); }
function zpAfter(){ save(); try{ renderZM(); }catch(e){} try{ renderZakat(); }catch(e){} try{ renderZmPay(); }catch(e){} }
function zpAdd(){
  const dest = document.getElementById('zpDest').value.trim(), amt = Number(document.getElementById('zpAmt').value) || 0, date = document.getElementById('zpDate').value || dateToInputValue(Date.now());
  if(!dest){ showToast('اكتب جهة الصرف', false); return; }
  if(amt <= 0){ showToast('اكتب القيمة', false); return; }
  const zy = _zpYear || currentYear, dy = Number(date.slice(0, 4)), dm = Number(date.slice(5, 7)) - 1;
  if(!(dy > 2000) || !(dm >= 0 && dm <= 11)){ showToast('التاريخ مش صح', false); return; }
  const doAdd = function(){
    const lf0 = zkLeftFor(zy);
    zkGetAt(dy, dm).payments.push({id: uid(), amount: amt, note: dest, date: date, zy: zy});
    document.getElementById('zpDest').value = ''; document.getElementById('zpAmt').value = ''; document.getElementById('zpDate').value = dateToInputValue(Date.now());
    zpAfter(); showToast('تم الصرف وخصمه من الرصيد المتاح لزكاة ' + toArabicDigits(zy) + ' ✅', true);
    zkDoneCheck(zy, lf0);
  };
  const av = zmAvailFor(zy);
  if(amt > av + 0.5){ openConfirm('الرصيد المتاح مش كفاية', 'المتاح ' + fmt(Math.max(av, 0)) + ' والمطلوب صرفه ' + fmt(amt) + '. هيبقى الرصيد بالسالب. تكمل؟', doAdd, 'كمّل'); return; }
  doAdd();
}
function zpEdit(x){
  const p = x.p, ts = p.date ? new Date(p.date + 'T12:00:00').getTime() : Date.now();
  openGenEdit('✏️ تعديل صرف الزكاة', 'جهة الصرف', p.note, p.amount, function(n, a, dt){
    const lf0 = zkLeftFor(_zpYear || currentYear);
    p.note = n || p.note || 'دفعة زكاة'; p.amount = a; p.edAt = Date.now();
    if(dt){
      const nd = dateToInputValue(dt), zy = _zpYear || currentYear, ny = Number(nd.slice(0, 4)), nm = Number(nd.slice(5, 7)) - 1;
      p.zy = zy;
      p.date = nd;
      const to = zkGetAt(ny, nm); if(to.payments !== x.bucket.payments){ x.bucket.payments = x.bucket.payments.filter(function(q){ return q.id !== p.id; }); to.payments.push(p); }
    }
    zpAfter();
    zkDoneCheck(_zpYear || currentYear, lf0);
  }, ts);
}
function zpDel(x){ openConfirm('حذف صرف الزكاة', 'هل تريد حذف الصرف ده؟ المبلغ هيرجع للمتبقي من الزكاة.', function(){ x.bucket.payments = x.bucket.payments.filter(function(q){ return q.id !== x.p.id; }); zpAfter(); }); }
function closeZakat(){ document.getElementById('zkOverlay').classList.remove('open'); }

// نافذة تعديل عامة (اسم + مبلغ)
let _gxCb = null;
function openGenEdit(title, nameLabel, name, amount, cb, dateTs, countedVal){
  _gxCb = cb;
  const cb2 = document.getElementById('gxCountedBox'); cb2.style.display = (countedVal === undefined) ? 'none' : 'flex';
  if(countedVal !== undefined) document.getElementById('gxCounted').checked = !!countedVal;
  const gb = document.getElementById('gxDateBox'); gb.style.display = (dateTs === undefined) ? 'none' : 'block';
  if(dateTs !== undefined) document.getElementById('gxDate').value = dateToInputValue(dateTs);
  document.getElementById('gxTitle').textContent = title;
  document.getElementById('gxNameLbl').textContent = nameLabel;
  document.getElementById('gxName').value = name || '';
  document.getElementById('gxAmt').value = amount || '';
  document.getElementById('gxOverlay').classList.add('open');
}
function closeGenEdit(){ document.getElementById('gxOverlay').classList.remove('open'); _gxCb = null; }
function saveGenEdit(){
  const a = Number(document.getElementById('gxAmt').value) || 0;
  if(a <= 0){ showToast('اكتب مبلغ صحيح', false); return; }
  const cb = _gxCb, n = document.getElementById('gxName').value.trim();
  const dt = document.getElementById('gxDateBox').style.display !== 'none' ? inputValueToDate(document.getElementById('gxDate').value) : undefined;
  const cn = document.getElementById('gxCountedBox').style.display !== 'none' ? document.getElementById('gxCounted').checked : undefined;
  closeGenEdit();
  if(cb) cb(n, a, dt, cn);
}
// ===== ZAKAT JS END =====


// ===== مزامنة حقيقية بين الأجهزة عبر حساب Claude (db + user) =====
// localStorage يفضل شغال دايمًا كنسخة سريعة محلية، وده بيضيف مزامنة فوق كده
let _dbDoc = null;
let _dbReady = false;
let _pushTimer = null;
let _lastPushedPayload = null;
let _unsubscribeSync = null;

function setSyncStatus(text, ok){
  const el = document.getElementById('syncStatus');
  if(!el) return;
  el.textContent = text;
  el.style.color = ok ? 'var(--accent)' : 'var(--muted)';
}

function scheduleDbPush(){
  if(!_dbReady || !_dbDoc) return;
  clearTimeout(_pushTimer);
  _pushTimer = setTimeout(async ()=>{
    try{
      const payload = JSON.stringify(data);
      if(payload === _lastPushedPayload) return;
      _lastPushedPayload = payload;
      await _dbDoc.set({ payload, updatedAt: Date.now() });
      setSyncStatus('🔄 متزامن مع أجهزتك الأخرى', true);
    }catch(e){
      console.error('db push failed', e);
      setSyncStatus('⚠️ تعذرت المزامنة، بياناتك محفوظة محليًا فقط', false);
    }
  }, 700);
}

async function initSync(){
  if(!SYNC_ENABLED) return;
  try{
    const dbCap = await claude.use('db');
    const userCap = await claude.use('user');
    if(!dbCap || !userCap){ return; } // مش متاح هنا: هيشتغل محليًا بس
    const id = await userCap.id();
    if(!id){ return; }
    _dbDoc = dbCap.doc('data/users/' + id + '/' + avCloud('budget'));
    _dbReady = true;

    const snap = await _dbDoc.get();
    if(snap.exists){
      const remote = snap.data();
      if(remote && typeof remote.payload === 'string'){
        try{
          const parsed = JSON.parse(remote.payload);
          if(!countExpensesInData(parsed) && countExpensesInData(data)) throw new Error('empty-remote');
          data = parsed;
          if(data['0'] && typeof data['0'] === 'object' && ('groups' in data['0'] || 'income' in data['0'])){
            data = { [new Date().getFullYear()]: data };
          }
          ensureAllYears();
          if(!data[currentYear]) setCurrentYear(Math.max(...Object.keys(data).map(Number).filter(n=>!isNaN(n))));
          localStorage.setItem('budget_data_v1', JSON.stringify(data));
          _lastPushedPayload = remote.payload;
          if(currentMonth !== null){ renderDetail(); } else { renderMonths(); }
        }catch(e){ console.error('sync parse failed', e); }
      }
    } else {
      // أول مرة: نرفع النسخة المحلية الحالية كبداية للمزامنة
      const payload = JSON.stringify(data);
      _lastPushedPayload = payload;
      await _dbDoc.set({ payload, updatedAt: Date.now() });
    }

    setSyncStatus('🔄 متزامن مع أجهزتك الأخرى', true);

    _unsubscribeSync = _dbDoc.onSnapshot((snap)=>{
      if(!snap.exists || snap.metadata.hasPendingWrites) return;
      const remote = snap.data();
      if(!remote || typeof remote.payload !== 'string') return;
      if(remote.payload === _lastPushedPayload) return; // نفس آخر حاجة بعتناها إحنا
      try{
        const parsed = JSON.parse(remote.payload);
        if(!countExpensesInData(parsed) && countExpensesInData(data)){ _lastPushedPayload = null; scheduleDbPush(); return; }
        data = parsed;
        if(data['0'] && typeof data['0'] === 'object' && ('groups' in data['0'] || 'income' in data['0'])){
          data = { [new Date().getFullYear()]: data };
        }
        ensureAllYears();
        if(!data[currentYear]) setCurrentYear(Math.max(...Object.keys(data).map(Number).filter(n=>!isNaN(n))));
        localStorage.setItem('budget_data_v1', JSON.stringify(data));
        _lastPushedPayload = remote.payload;
        if(currentMonth !== null){ renderDetail(); } else { renderMonths(); }
      }catch(e){ console.error('sync apply failed', e); }
    }, (err)=>{
      console.error('sync error', err);
      setSyncStatus('⚠️ توقفت المزامنة لهذه الجلسة', false);
    });
  }catch(e){
    console.error('initSync failed', e);
  }
}

// ===== أدوات شجرية للتعامل مع المجموعات والمجموعات الفرعية والمصروفات =====
function nodeTotal(node){
  if(node.type === 'expense'){
    return node.counted === false ? 0 : Number(node.amount||0);
  }
  return (node.children||[]).reduce((s,c)=> s + nodeTotal(c), 0);
}
// إجمالي المصروفات "غير المحسوبة" (المستبعدة من إجمالي الشهر)
function nodeExcludedTotal(node){
  if(node.type === 'expense'){
    return node.counted === false ? Number(node.amount||0) : 0;
  }
  return (node.children||[]).reduce((s,c)=> s + nodeExcludedTotal(c), 0);
}
function monthExcludedTotal(i){
  return (data[currentYear][i].groups||[]).reduce((s,g)=> s + nodeExcludedTotal(g), 0);
}
// يبحث عن عنصر بالـ id في أي عمق، ويرجع العنصر والمصفوفة الحاوية له وفهرسه فيها
function findNode(nodes, id, parentArr){
  parentArr = parentArr || nodes;
  for(let i=0;i<nodes.length;i++){
    const n = nodes[i];
    if(n.id === id) return {node:n, arr:nodes, index:i};
    if(n.type === 'group'){
      const found = findNode(n.children, id);
      if(found) return found;
    }
  }
  return null;
}
function flattenGroupOptions(nodes, depth){
  depth = depth || 0;
  let out = [];
  nodes.forEach(n=>{
    if(n.type === 'group'){
      out.push({id:n.id, label: '— '.repeat(depth) + n.name});
      out = out.concat(flattenGroupOptions(n.children, depth+1));
    }
  });
  return out;
}

function monthExpenses(i){
  return (data[currentYear][i].groups||[]).reduce((s,g)=> s + nodeTotal(g), 0);
}
function grandTotalExpenses(){
  return MONTHS.reduce((s,_,i)=> s + monthExpenses(i), 0);
}
function monthDeficit(i){
  const exp = monthExpenses(i);
  const income = totalIncome(data[currentYear][i]);
  return Math.max(0, exp - income);
}
function grandDeficitAllMonths(){
  return MONTHS.reduce((s,_,i)=> s + monthDeficit(i), 0);
}
function formatDate(ts){
  if(!ts) return '';
  return new Date(ts).toLocaleDateString(dateLocale(), {day:'numeric', month:'short'});
}

function renderMonths(){
  const wrap = document.getElementById('months');
  wrap.innerHTML = '';
  const now = new Date();
  const isThisYear = currentYear === now.getFullYear();
  MONTHS.forEach((name,i)=>{
    const exp = monthExpenses(i);
    const bal = Math.round((totalIncome(data[currentYear][i]) - exp) * 100) / 100 || 0;   // 8611: كسور الحساب ما تطلّعش «عجز 0»
    const div = document.createElement('div');
    div.className = 'month-card pm' + i + (isThisYear && i===now.getMonth() ? ' current' : '');
    div.onclick = ()=> openMonth(i);
    const balHtml = bal>=0
      ? `<div class="bal pos">${fmt(bal)}</div>`
      : `<div class="bal neg"><span class="deficit-tag">عجز</span>${fmt(Math.abs(bal))}</div>`;
    // 8610: المتبقي أو العجز من الدخل العام الشهري جوه بطاقة الشهر
    const gb = giBalance(i), gr = Math.round((gb.bad ? -gb.def : gb.left) * 100) / 100 || 0;
    const giHtml = `<div class="mc-gi${gr < 0 ? ' neg' : ''}"><small>الدخل العام</small><small>${gr < 0 ? 'عجز' : 'المتبقي'}</small><strong>${fmt(Math.abs(gr))}</strong></div>`;
    div.innerHTML = `<b>${name}</b><div class="exp">مصروفات: ${fmt(exp)}</div>${balHtml}${giHtml}`;
    div.style.setProperty('--i', i);
    wrap.appendChild(div);
  });
  populateYearSelect();
  let hhAll = 0, expAll = 0, genAll = 0, genOutAll = 0;
  MONTHS.forEach((_, i)=>{ hhAll += totalIncome(data[currentYear][i]); expAll += monthExpenses(i); genAll += giMonthTotal(i); genOutAll += giMonthOut(i); });
  const yrRem = Math.round((genAll - genOutAll) * 100) / 100 || 0; // الدخل العام السنوي − إجمالي المنصرف العام
  setNumAnimated(document.getElementById('grandTotal'), genOutAll);
  const yg = document.getElementById('yrGIAmt'); if(yg) yg.textContent = fmt(genAll);
  const rs = document.getElementById('deficitHeaderStat'), yrBad = yrRem < 0;
  rs.style.display = 'flex'; rs.classList.toggle('danger', yrBad);
  document.getElementById('yrRemIco').textContent = yrBad ? '⚠️' : '✅';
  document.getElementById('yrRemLbl').textContent = yrBad ? '⚠️ العجز السنوي' : '✅ المتبقي السنوي';
  setNumAnimated(document.getElementById('grandDeficit'), Math.abs(yrRem));
  renderZM(); renderCap();
  const ms = document.getElementById('msAmt'); if(ms){ ms.textContent = fmt(expAll) + ' '; const cu = document.createElement('small'); cu.className = 'ms-cur'; cu.textContent = 'ج م'; ms.appendChild(cu); }
  renderZakat();
}

function showMonths(){
  currentMonth = null;
  document.getElementById('detail').style.display='none';
  document.getElementById('months').style.display='grid';
  playEnter(document.getElementById('months'));
  playEnter(document.getElementById('homeExtras'));
  document.getElementById('homeExtras').style.display='';
  renderMonths();
}

function openMonth(i){
  try{ closeMsHero(); }catch(e){}
  currentMonth = i;
  document.getElementById('months').style.display='none';
  document.getElementById('homeExtras').style.display='none';
  playEnter(document.getElementById('detail'));
  playEnter(document.getElementById('groupsList'));
  document.getElementById('detail').style.display='block';
  document.getElementById('mTitle').textContent = MONTHS[i] + ' ' + toArabicDigits(currentYear);
  setNumAnimated(document.getElementById('incomeTotalVal'), totalIncome(data[currentYear][i]));
  renderDetail();
}

function renderDetail(){
  renderZakat();
  { const ngd = document.getElementById('newGroupDate'); if(ngd && !ngd.value) ngd.value = dateToInputValue(Date.now()); }
  renderGI();
  const i = currentMonth;
  const m = data[currentYear][i];
  const exp = monthExpenses(i);
  setNumAnimated(document.getElementById('totalExpense'), exp);
  const income = totalIncome(m);
  setNumAnimated(document.getElementById('incomeTotalVal'), income);

  // متوسط الإنفاق اليومي
  const daysInMonth = new Date(currentYear, i+1, 0).getDate();
  const today = new Date();
  const isRealCurrentMonth = (currentYear === today.getFullYear() && i === today.getMonth());
  const daysElapsed = isRealCurrentMonth ? today.getDate() : daysInMonth;
  const avgSpend = daysElapsed > 0 ? (exp / daysElapsed) : 0;
  document.getElementById('avgSpendVal').textContent = fmt(avgSpend) + ' ج.م / يوم';
  const dailyLimit = Number(m.dailyLimit) || 0;
  const avgSpendCard = document.getElementById('avgSpendCard');
  const overLimit = dailyLimit > 0 && avgSpend >= dailyLimit;
  avgSpendCard.classList.toggle('over', overLimit);
  const avgSpendOverLine = document.getElementById('avgSpendOverLine');
  if(overLimit){
    avgSpendOverLine.style.display = 'block';
    avgSpendOverLine.textContent = '⚠️ زيادة ' + fmt(avgSpend - dailyLimit) + ' ج.م عن الحد الأقصى';
  } else {
    avgSpendOverLine.style.display = 'none';
  }
  const dailyIncomeAvg = income > 0 ? (income / daysInMonth) : 0;
  let avgPct;
  if(dailyLimit > 0){
    avgPct = Math.min(100, (avgSpend/dailyLimit)*100);
  } else {
    avgPct = dailyIncomeAvg > 0 ? Math.min(100, (avgSpend/dailyIncomeAvg)*100) : (avgSpend>0 ? 100 : 0);
  }
  document.getElementById('avgSpendBar').style.width = avgPct + '%';
  try{ avgZigRender(m, i, avgSpend, dailyLimit, daysElapsed, overLimit, avgPct); }catch(e){ console.error(e); }
  const incomeExcluded = incomeExcludedTotal(m);
  const incomeExcludedLine = document.getElementById('incomeExcludedLine');
  if(incomeExcluded > 0){
    incomeExcludedLine.style.display = 'block';
    incomeExcludedLine.textContent = '🚫 غير مضاف ' + fmt(incomeExcluded);
  } else {
    incomeExcludedLine.style.display = 'none';
  }
  const pct = income>0 ? Math.min(100,(exp/income)*100) : (exp>0 ? 100 : 0);
  const bar = document.getElementById('progressBar');
  bar.style.width = pct+'%';
  const over = income>0 && exp>income;
  document.getElementById('progressWrap').className = 'progress' + (over ? ' over':'');
  const remain = income - exp;
  const banner = document.getElementById('statusBanner');
  if(remain < 0){
    banner.className = 'mini-banner bad';
    banner.innerHTML = `<span class="lbl">⚠️ عجز</span><span class="amt">${fmt(Math.abs(remain))}</span>`;
  } else {
    banner.className = 'mini-banner ok';
    banner.innerHTML = `<span class="lbl">✅ متبقي</span><span class="amt">${fmt(remain)}</span>`;
  }

  const excluded = monthExcludedTotal(i);
  const excludedBanner = document.getElementById('excludedBanner');
  if(excluded > 0){
    excludedBanner.style.display = 'block';
    excludedBanner.textContent = '🚫 غير مضاف ' + fmt(excluded);
  } else {
    excludedBanner.style.display = 'none';
  }

  const incomeExcludedForRemain = incomeExcludedTotal(m);
  const excludedRemain = incomeExcludedForRemain - excluded;
  const excludedStatusBanner = document.getElementById('excludedStatusBanner');
  excludedStatusBanner.style.display = 'none';
  if(excludedRemain < 0){
    excludedStatusBanner.className = 'mini-banner bad';
    excludedStatusBanner.innerHTML = `<span class="lbl">⚠️ عجز غير مضاف</span><span class="amt">${fmt(Math.abs(excludedRemain))}</span>`;
  } else {
    excludedStatusBanner.className = 'mini-banner muted';
    excludedStatusBanner.innerHTML = `<span class="lbl">✅ متبقي غير مضاف</span><span class="amt">${fmt(excludedRemain)}</span>`;
  }

  const list = document.getElementById('groupsList');
  const openIds = Array.from(list.querySelectorAll('.group-body.open'))
    .map(el=> el.id.replace('gbody-',''));
  list.innerHTML = '';
  if(m.groups.length===0){
    list.innerHTML = '<div class="empty">لا توجد مجموعات بعد. أضف مجموعة زي "أكل" أو "فواتير"</div>';
    return;
  }
  m.groups.forEach((g, gi)=>{
    const gEl = renderGroupEl(g, 0, gi, m.groups.length);
    gEl.style.setProperty('--i', gi);
    list.appendChild(gEl);
  });
  openIds.forEach(id=>{
    const el = document.getElementById('gbody-'+id);
    if(el) el.classList.add('open');
  });
  groupItemDates();
  const ngd = document.getElementById('newGroupDate'); if(ngd && !ngd.value) ngd.value = dateToInputValue(Date.now());
}

// أيقونة "⠿" هي نقطة السحب الوحيدة - باقي الصف يفضل قابل للسكرول عادي 100%
function dragHandleHtml(){
  return `<span class="drag-handle">⠿</span>`;
}

function compareChildrenDateDesc(a, b){
  const aIsGroup = a.type === 'group', bIsGroup = b.type === 'group';
  if(aIsGroup && bIsGroup) return 0;
  if(aIsGroup) return -1;
  if(bIsGroup) return 1;
  return ((b.date||0) - (a.date||0)) || ((b.createdAt||0) - (a.createdAt||0));
}

function renderGroupEl(g, depth, indexInParent, siblingCount){
  if(g.children && g.children.length) g.children.sort(compareChildrenDateDesc);
  const gtotal = nodeTotal(g);
  const gExcluded = nodeExcludedTotal(g);
  const gEl = document.createElement('div');
  gEl.className = 'group' + (depth>0 ? ' nested' : '');
  gEl.dataset.id = g.id;

  const head = document.createElement('div');
  head.className = 'group-head';
  head.onclick = ()=> toggleGroup(g.id);
  head.innerHTML = `
    ${dragHandleHtml(g.id, indexInParent, siblingCount, 'moveNode')}
    <span class="gname"><span class="g-ico">${g.icon||'📁'}</span> <span class="txt">${g.name}</span>${edHtml(g)}${g.date ? ' <small class="gdate">📅 ' + dtx(g.date, g) + '</small>' : ''}</span>
    <span style="display:flex;align-items:center;gap:6px;">
      <span class="gtotal">${fmt(gtotal)}</span>
      ${gExcluded>0 ? `<span class="gtotal-excluded">🚫 ${fmt(gExcluded)}</span>` : ''}
      <button class="icon-btn" onclick="event.stopPropagation();openRenameGroup('${g.id}')">✏️</button>
      <button class="del-group" onclick="event.stopPropagation();delNode('${g.id}')">🗑</button>
    </span>`;
  gEl.appendChild(head);

  const body = document.createElement('div');
  body.className = 'group-body';
  body.id = 'gbody-' + g.id;

  // حاوية منفصلة للعناصر القابلة لإعادة الترتيب فقط (مجموعات فرعية + مصروفات)
  const childrenList = document.createElement('div');
  childrenList.className = 'children-list';
  childrenList.dataset.parentId = g.id;
  let lastDateKey = null;
  (g.children||[]).forEach((child, ci)=>{
    if(child.type === 'group'){
      childrenList.appendChild(renderGroupEl(child, depth+1, ci, g.children.length));
      lastDateKey = null;
    } else {
      if(child.date){
        const d = new Date(child.date);
        const key = d.getFullYear() + '-' + d.getMonth() + '-' + d.getDate();
        if(key !== lastDateKey){
          lastDateKey = key;
          const dayHeader = document.createElement('div');
          dayHeader.className = 'day-header';
          dayHeader.textContent = d.toLocaleDateString(dateLocale(), {weekday:'long', day:'numeric', month:'long'});
          childrenList.appendChild(dayHeader);
        }
      }
      childrenList.appendChild(renderItemEl(child, ci, g.children.length));
    }
  });
  body.appendChild(childrenList);

  const addCard = document.createElement('div');
  addCard.className = 'add-card';
  addCard.innerHTML = '<div class="aic-title">＋ مصروف جديد</div>';

  const addRow = document.createElement('div');
  addRow.className = 'add-item-form';
  addRow.innerHTML = `
    <input id="itName-${g.id}" type="text" enterkeyhint="next" autocomplete="off" placeholder="اسم المصروف" onfocus="document.getElementById('itIconGrid-${g.id}').style.display='flex'">
    <input id="itAmt-${g.id}" type="number" inputmode="decimal" step="any" enterkeyhint="done" placeholder="المبلغ" onkeydown="if(event.key==='Enter'){event.preventDefault();addItem('${g.id}');}">
    <button type="button" class="aic-add" onclick="addItem('${g.id}')">＋ إضافة</button>`;
  addCard.appendChild(addRow);

  const dateRow = document.createElement('div');
  dateRow.className = 'field aic-date';
  dateRow.innerHTML = `<label for="itDate-${g.id}">📅 التاريخ</label><input type="date" id="itDate-${g.id}" value="${dateToInputValue(Date.now())}">`;
  addCard.appendChild(dateRow);

  const itIconGrid = document.createElement('div');
  itIconGrid.id = 'itIconGrid-' + g.id;
  itIconGrid.style.display = 'none';
  itIconGrid.innerHTML = buildIconGrid('itIcon-'+g.id, '🧾');
  addCard.appendChild(itIconGrid);

  const checkRow = document.createElement('div');
  checkRow.className = 'check-row';
  checkRow.innerHTML = `
    <input type="checkbox" id="itCounted-${g.id}" checked>
    <label for="itCounted-${g.id}" style="margin:0;">احتسب ضمن إجمالي الشهر</label>`;
  addCard.appendChild(checkRow);
  body.appendChild(addCard);

  const subActions = document.createElement('div');
  subActions.className = 'sub-actions';
  subActions.innerHTML = `<button type="button" onclick="openNewSubgroup('${g.id}')">📁 مجموعة فرعية</button>`;
  body.appendChild(subActions);

  gEl.appendChild(body);
  return gEl;
}

function renderItemEl(it, indexInParent, siblingCount){
  const row = document.createElement('div');
  row.className = 'item-row' + (it.counted===false ? ' excluded' : '');
  row.dataset.id = it.id;
  row.innerHTML = `
    ${dragHandleHtml(it.id, indexInParent, siblingCount, 'moveNode')}
    <span class="it-ico">${it.icon||'🧾'}</span>
    <span class="item-main">
      <span class="it-name">${it.counted===false?'<span class="tag">غير محسوب</span>':''}${isBackdated(it)?'<span class="tag backdated-tag">🕓 بأثر رجعي</span>':''}${it.name}${edHtml(it)}</span>
      ${it.date?(()=>{ let dd = ''; try{ dd = formatDate(it.date); }catch(e){} const tt = entryTimeTxt(it); return `<span class="item-date"><span class="idd">${dd}${tt && dd ? ' · ' : ''}</span>${tt ? '<span class="idt">🕒 ' + tt + '</span>' : ''}</span>`; })():''}
    </span>
    <span style="display:flex;align-items:center;gap:6px;">
      <span class="it-amt">${fmt(it.amount)}</span>
      <button class="icon-btn" onclick="openEditItem('${it.id}')">✏️</button>
      <button class="del" onclick="delNode('${it.id}')">🗑</button>
    </span>`;
  return row;
}

function openDailyLimit(){
  if(currentMonth === null) return;
  const mon = data[currentYear][currentMonth];
  document.getElementById('dailyLimitInput').value = mon.dailyLimit || '';
  document.getElementById('dailyLimitOverlay').classList.add('open');
}
function closeDailyLimit(){
  document.getElementById('dailyLimitOverlay').classList.remove('open');
}
function saveDailyLimit(){
  const v = Number(document.getElementById('dailyLimitInput').value) || 0;
  data[currentYear][currentMonth].dailyLimit = v;
  save();
  closeDailyLimit();
  renderDetail();
  showToast('تم حفظ الحد الأقصى اليومي', true);
}

function toggleReportsSection(){
  const body = document.getElementById('reportsSectionBody');
  const badge = document.getElementById('reportsSectionChevron');
  const isOpen = body.style.display !== 'none';
  body.style.display = isOpen ? 'none' : 'block';
  setBadgeState(badge, !isOpen);
}

// يجمع كل عناصر المصروفات (بأي عمق) من مصفوفة مجموعات
function collectAllExpenses(nodes){
  let out = [];
  (nodes||[]).forEach(n=>{
    if(n.type === 'group') out = out.concat(collectAllExpenses(n.children));
    else out.push(n);
  });
  return out;
}
// زي collectAllExpenses لكن بيسجل اسم المجموعة الحاوية لكل مصروف
function collectExpensesWithGroup(nodes, groupName){
  let out = [];
  (nodes||[]).forEach(n=>{
    if(n.type === 'group'){
      out = out.concat(collectExpensesWithGroup(n.children, n.name));
    } else {
      out.push(Object.assign({}, n, {groupName: groupName || 'بدون مجموعة'}));
    }
  });
  return out;
}

function openYearlyReport(){
  document.getElementById('yearlyReportYear').textContent = toArabicDigits(currentYear);

  let yearIncome = 0, yearExp = 0;
  MONTHS.forEach((_,i)=>{
    const mon = data[currentYear][i];
    yearIncome += totalIncome(mon);
    yearExp += monthExpenses(i);
  });
  const yearRemain = yearIncome - yearExp;
  const over = yearRemain < 0;
  const maxVal = Math.max(1, yearIncome, yearExp);
  const incomePct = Math.round((yearIncome/maxVal)*100);
  const expPct = Math.round((yearExp/maxVal)*100);
  const remainPct = Math.round((Math.abs(yearRemain)/maxVal)*100);

  const html = `
    <div class="yearly-indicator-card">
      <div class="yi-icon" style="background:var(--c-income);">💰</div>
      <div class="yi-info">
        <div class="yi-label">إجمالي الدخل</div>
        <div class="yi-val">${fmt(yearIncome)}</div>
        <div class="yi-bar-track"><div class="yi-bar-fill" style="width:${incomePct}%; background:linear-gradient(90deg, var(--c-income), var(--accent));"></div></div>
      </div>
    </div>
    <div class="yearly-indicator-card">
      <div class="yi-icon" style="background:var(--c-expense);">🧾</div>
      <div class="yi-info">
        <div class="yi-label">إجمالي المصروفات</div>
        <div class="yi-val">${fmt(yearExp)}</div>
        <div class="yi-bar-track"><div class="yi-bar-fill" style="width:${expPct}%; background:linear-gradient(90deg, var(--c-expense), var(--expense-dark));"></div></div>
      </div>
    </div>
    <div class="yearly-indicator-card">
      <div class="yi-icon" style="background:${over?'var(--c-deficit)':'var(--accent-soft)'};">${over?'⚠️':'✅'}</div>
      <div class="yi-info">
        <div class="yi-label">${over?'عجز سنوي':'متبقي سنوي'}</div>
        <div class="yi-val">${fmt(Math.abs(yearRemain))}</div>
        <div class="yi-bar-track"><div class="yi-bar-fill" style="width:${remainPct}%; background:${over?'linear-gradient(90deg, var(--c-deficit), var(--expense-dark))':'linear-gradient(90deg, var(--accent-soft), var(--accent))'};"></div></div>
      </div>
    </div>`;

  // تجميع كل مجموعة (ومجموعاتها الفرعية) سنويًا بالاسم من كل شهور السنة
  const yearlyGroupTree = {};
  MONTHS.forEach((_,mi)=>{
    mergeGroupsByName(yearlyGroupTree, data[currentYear][mi].groups);
  });
  const yearlyGroupList = sortMergedTree(yearlyGroupTree);

  let groupsHtml = `<div class="section-title" style="margin-top:4px;"><h2 style="font-size:calc(15px * var(--fs,1));">📁 المجموعات سنويًا</h2></div>`;
  if(yearlyGroupList.length === 0){
    groupsHtml += `<div class="day-detail-empty">لا توجد مجموعات بعد</div>`;
  } else {
    groupsHtml += renderMergedTreeHtml(yearlyGroupList, 0);
  }

  const yearBtn = `<button type="button" class="report-mini-card" style="width:100%; margin-bottom:12px;" onclick="openOpsDet('year')"><span class="icon">📜</span><span>دوس هنا لسجل عمليات السنة (${toArabicDigits(currentYear)})</span></button>`;
  document.getElementById('yearlyReportContent').innerHTML = yearBtn + html + groupsHtml;
  opsIn('year');
  document.getElementById('yearlyReportOverlay').classList.add('open');
}

// يدمج مصفوفة مجموعات (ومجموعاتها الفرعية) في شجرة تراكمية مفهرسة بالاسم
function mergeGroupsByName(acc, nodes){
  (nodes||[]).forEach(g=>{
    if(g.type !== 'group') return;
    if(!acc[g.name]) acc[g.name] = {name:g.name, icon:g.icon||'📁', amount:0, sub:{}};
    acc[g.name].amount += nodeTotal(g);
    const subGroups = (g.children||[]).filter(c=> c.type==='group');
    mergeGroupsByName(acc[g.name].sub, subGroups);
  });
}
// يحول شجرة التراكم لمصفوفة مرتبة تنازليًا (بما فيها الفرعيات بشكل متداخل)
function sortMergedTree(acc){
  return Object.values(acc)
    .map(g=> ({...g, sub: sortMergedTree(g.sub)}))
    .sort((a,b)=> b.amount - a.amount);
}
function renderMergedTreeHtml(list, depth){
  let html = '';
  list.forEach(g=>{
    const indent = depth * 18;
    html += `
      <div class="day-detail-row" style="margin-right:${indent}px; ${depth>0?'background:var(--bg); box-shadow:none;':''}">
        <span class="ic">${g.icon}</span>
        <span class="nm">${g.name}</span>
        <span class="amt2">${fmt(g.amount)}</span>
      </div>`;
    if(g.sub.length) html += renderMergedTreeHtml(g.sub, depth+1);
  });
  return html;
}
function closeYearlyReport(){
  document.getElementById('yearlyReportOverlay').classList.remove('open');
}

// يبني HTML متداخل لمجموعات شهر معين وكل مجموعاتها الفرعية بأسمائها وإجماليها
function renderGroupBreakdownHtml(nodes, depth){
  let html = '';
  (nodes||[]).forEach(g=>{
    if(g.type !== 'group') return;
    const total = nodeTotal(g);
    const indent = depth * 18;
    html += `
      <div class="day-detail-row" style="margin-right:${indent}px; ${depth>0?'background:var(--bg); box-shadow:none;':''}">
        <span class="ic">${g.icon||'📁'}</span>
        <span class="nm">${g.name}</span>
        <span class="amt2">${fmt(total)}</span>
      </div>`;
    const subGroups = (g.children||[]).filter(c=> c.type==='group');
    if(subGroups.length){
      html += renderGroupBreakdownHtml(subGroups, depth+1);
    }
  });
  return html;
}

function openMonthGroupBreakdown(mi){
  const mon = data[currentYear][mi];
  document.getElementById('monthGroupBreakdownTitle').textContent = `📁 مجموعات ${MONTHS[mi]} ${toArabicDigits(currentYear)}`;
  const rootGroups = (mon.groups||[]).filter(g=> g.type==='group');
  let html;
  if(rootGroups.length === 0){
    html = '<div class="day-detail-empty">لا توجد مجموعات في هذا الشهر</div>';
  } else {
    html = renderGroupBreakdownHtml(rootGroups, 0);
  }
  document.getElementById('monthGroupBreakdownContent').innerHTML = html;
  opsFill('month', document.getElementById('opsListMonthB'), document.getElementById('opsSumMonthB'), null, currentYear, mi);
  document.getElementById('monthGroupBreakdownOverlay').classList.add('open');
}
function closeMonthGroupBreakdown(){
  document.getElementById('monthGroupBreakdownOverlay').classList.remove('open');
}

function openMonthlyReport(){
  document.getElementById('monthlyReportYear').textContent = toArabicDigits(currentYear);

  const monthsData = MONTHS.map((name,i)=>{
    const mon = data[currentYear][i];
    const income = totalIncome(mon);
    const exp = monthExpenses(i);
    const remain = income - exp;
    const pct = income>0 ? Math.min(100,(exp/income)*100) : (exp>0?100:0);
    return {name, income, exp, remain, pct};
  });
  const maxVal = Math.max(1, ...monthsData.map(m=> Math.max(m.income, m.exp)));

  let html = '';
  monthsData.forEach((m, mi)=>{
    const incomeBarPct = Math.round((m.income/maxVal)*100);
    const expBarPct = Math.round((m.exp/maxVal)*100);
    const over = m.remain < 0;
    html += `
      <div class="month-report-card" onclick="openMonthGroupBreakdown(${mi})" style="cursor:pointer;">
        <div class="month-report-head">
          <span class="mname">${m.name}</span>
          <span class="mpct ${over?'bad':'ok'}">${toArabicDigits(Math.round(m.pct))}% إنفاق</span>
        </div>
        <div class="month-report-bars">
          <div class="mr-bar-row">
            <span class="mr-bar-label">💰 دخل</span>
            <div class="mr-bar-track"><div class="mr-bar-fill income" style="width:${incomeBarPct}%"></div></div>
            <span class="mr-bar-val">${fmt(m.income)}</span>
          </div>
          <div class="mr-bar-row">
            <span class="mr-bar-label">🧾 صرف</span>
            <div class="mr-bar-track"><div class="mr-bar-fill expense" style="width:${expBarPct}%"></div></div>
            <span class="mr-bar-val">${fmt(m.exp)}</span>
          </div>
        </div>
        <div class="month-report-foot">
          <span>${over ? '⚠️ عجز ' + fmt(Math.abs(m.remain)) : '✅ متبقي ' + fmt(m.remain)}</span>
        </div>
      </div>`;
  });
  document.getElementById('monthlyReportList').innerHTML = html;
  document.getElementById('monthlyReportOverlay').classList.add('open');
}
function closeMonthlyReport(){
  document.getElementById('monthlyReportOverlay').classList.remove('open');
}

var _avgZigArgs = null;
/* 8329: لون المؤشر متدرج حسب نسبة الإنفاق من الحد (أو من متوسط الدخل لو مفيش حد): أزرق (إنفاق قليل جدًا) ← أخضر ← أصفر ← برتقالي ← أحمر عند الإنفاق الزائد جدًا (١٥٠٪ فأكتر) */
function avgSeverityColor(r){
  const st = [[0, [33,125,224]], [0.3, [22,168,112]], [0.55, [200,180,0]], [0.85, [240,138,0]], [1, [240,96,0]], [1.5, [214,22,43]]];
  r = Math.max(0, Math.min(1.5, Number(r) || 0));
  for(let k = 1; k < st.length; k++){
    if(r <= st[k][0]){ const a = st[k-1], b = st[k], t = (r - a[0]) / (b[0] - a[0]); return 'rgb(' + [0,1,2].map(j => Math.round(a[1][j] + (b[1][j] - a[1][j]) * t)).join(',') + ')'; }
  }
  return 'rgb(214,22,43)';
}
function avgZigRender(m, i, avgSpend, dailyLimit, daysElapsed, over, pct){
  if(m) _avgZigArgs = [m, i, avgSpend, dailyLimit, daysElapsed, over, pct];
  const a = _avgZigArgs, svg = document.getElementById('avgZig'); if(!a || !svg) return;
  m = a[0]; i = a[1]; daysElapsed = a[4]; over = a[5]; pct = a[6];
  if(zigStyleOf('avg') === 'off'){ zigHide(svg, null); return; }
  const n = Math.max(1, daysElapsed), vals = new Array(n).fill(0);
  collectAllExpenses(m.groups).forEach(e=>{
    if(!e.date || e.counted === false) return;
    const d = new Date(e.date);
    if(d.getFullYear() === currentYear && d.getMonth() === i){ const k = d.getDate() - 1; if(k >= 0 && k < n) vals[k] += Number(e.amount || 0); }
  });
  let cum = 0; const days = [];
  vals.forEach((v, k) => { if(v > 0){ cum += v; days.push({t: new Date(currentYear, i, k + 1).getTime(), d: v, bal: cum, k: 'x'}); } });
  zigPaint(svg, null, {days: days, empty: '', style: zigStyleOf('avg'), period: 'day', H: (zigStyleOf('avg') === 'market' ? 35 : 46), tone: over ? 'dn' : 'up', spend: true, gaugePct: pct, color: avgSeverityColor(a[3] > 0 ? a[2] / a[3] : (pct || 0) / 100)});
}
function avgZigRedraw(){ try{ avgZigRender(); }catch(e){} }
let _dailyAuto = false;
function openDailyReport(){
  if(currentMonth === null){
    /* من الصفحة الأولى مفيش شهر مفتوح: نختار الشهر الحالي (أو آخر/أول شهر لو السنة مش الحالية) لحد ما التقرير يتقفل */
    const n0 = new Date(); _dailyAuto = true;
    currentMonth = currentYear === n0.getFullYear() ? n0.getMonth() : (currentYear < n0.getFullYear() ? 11 : 0);
  }
  const mon = data[currentYear][currentMonth];
  const allExpenses = collectAllExpenses(mon.groups);
  const daysInMonth = new Date(currentYear, currentMonth+1, 0).getDate();
  const now = new Date();
  document.getElementById('dailyReportTitle').textContent = '📅 التقرير اليومي — ' + MONTHS[currentMonth] + ' ' + toArabicDigits(currentYear);

  const dayTotals = [];
  for(let day=1; day<=daysInMonth; day++){
    const dayExpenses = allExpenses.filter(e=>{
      if(!e.date) return false;
      const d = new Date(e.date);
      return d.getFullYear()===currentYear && d.getMonth()===currentMonth && d.getDate()===day;
    });
    dayTotals.push(dayExpenses.reduce((s,e)=> e.counted===false ? s : s + Number(e.amount||0), 0));
  }
  const maxTotal = Math.max(1, ...dayTotals);

  let gridHtml = '';
  let chartHtml = '';
  for(let day=1; day<=daysInMonth; day++){
    const total = dayTotals[day-1];
    const weekday = new Date(currentYear, currentMonth, day).toLocaleDateString(dateLocale(), {weekday:'short'});
    const isToday = (currentYear===now.getFullYear() && currentMonth===now.getMonth() && day===now.getDate());
    gridHtml += `
      <div class="day-card${total>0?' has-spend':''}${isToday?' today':''}" onclick="openDayDetail(${day})">
        <div class="day-weekday">${weekday}</div>
        <div class="day-num">${toArabicDigits(day)}</div>
        <div class="day-amt">${total>0 ? fmt(total) : '—'}</div>
      </div>`;
    const heightPct = Math.max(3, Math.round((total/maxTotal)*100));
    const barClass = isToday ? 'today-bar' : (total>0 ? 'has-spend' : '');
    chartHtml += `<div class="bar-col" title="${toArabicDigits(day)}: ${fmt(total)}"><div class="bar ${barClass}" style="height:${heightPct}%"></div></div>`;
  }
  document.getElementById('dailyReportChart').innerHTML = chartHtml;
  document.getElementById('dailyReportGrid').innerHTML = gridHtml;
  document.getElementById('dailyReportOverlay').classList.add('open');
}
function closeDailyReport(){
  document.getElementById('dailyReportOverlay').classList.remove('open');
  dailyAutoRestore();
}
function dailyReportShiftMonth(d){
  if(currentMonth === null) return;
  const m = currentMonth + d; if(m < 0 || m > 11) return;
  currentMonth = m; openDailyReport();
}
function dailyAutoRestore(){
  if(!_dailyAuto) return;
  const o1 = document.getElementById('dailyReportOverlay'), o2 = document.getElementById('dayDetailOverlay');
  if((o1 && o1.classList.contains('open')) || (o2 && o2.classList.contains('open'))) return;
  _dailyAuto = false; currentMonth = null;
}
(function(){
  /* لو الشباك اتقفل بأي طريقة تانية (ضغطة بره، زرار الرجوع) نرجّع «مفيش شهر مفتوح» */
  function wire(){ ['dailyReportOverlay','dayDetailOverlay'].forEach(function(id){ var el = document.getElementById(id); if(el) new MutationObserver(function(){ dailyAutoRestore(); }).observe(el, {attributes:true, attributeFilter:['class']}); }); }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wire); else wire();
})();

let _currentDayDetail = null;
function navigateDayDetail(delta){
  if(_currentDayDetail === null) return;
  const daysInMonth = new Date(currentYear, currentMonth+1, 0).getDate();
  let next = _currentDayDetail + delta;
  if(next < 1) next = daysInMonth;
  if(next > daysInMonth) next = 1;
  openDayDetail(next);
}

/* 8421: حساب المصروف المنزلي / المنصرف / المتبقي ليوم معيّن */
function dayHomeStats(y, m, day){
  const mon = data[y] && data[y][m]; if(!mon) return null;
  const end = new Date(y, m, day, 23, 59, 59, 999).getTime();
  let home = 0;
  (mon.incomeSources||[]).forEach(x=>{
    if(x.counted === false) return;
    const ms = opsMs(x.date);
    if(ms !== undefined && ms > end) return;
    home += Number(x.amount)||0;
  });
  let spentDay = 0, spentCum = 0;
  collectAllExpenses(mon.groups).forEach(e=>{
    if(e.counted === false) return;
    const a = Number(e.amount)||0;
    const ms = e.date ? new Date(e.date).getTime() : undefined;
    if(ms !== undefined && !isNaN(ms)){
      if(ms > end) return;
      const d = new Date(ms);
      if(d.getFullYear()===y && d.getMonth()===m && d.getDate()===day) spentDay += a;
    }
    spentCum += a;
  });
  return {home, spentDay, spentCum, remain: home - spentCum};
}
function dayHomeHtml(st){
  if(!st) return '';
  const rc = st.remain < 0 ? ' neg' : (st.remain > 0 ? ' pos' : '');
  return '<div class="dh-c"><small>💰 المصروف المنزلي</small><b>' + fmt(st.home) + '</b></div>'
    + '<div class="dh-c"><small>💸 المنصرف اليوم</small><b>' + fmt(st.spentDay) + '</b></div>'
    + '<div class="dh-c' + rc + '"><small>✅ المتبقي</small><b>' + fmt(st.remain) + '</b></div>'
    + '<div class="day-home-note">المنزلي والمتبقي محسوبين لحد نهاية اليوم ده (منصرف الشهر لحد اليوم: ' + fmt(st.spentCum) + ')</div>';
}
function openDayDetail(day){
  _currentDayDetail = day;
  { const hb = document.getElementById('dayDetailHome'); if(hb){ try{ hb.innerHTML = dayHomeHtml(dayHomeStats(currentYear, currentMonth, day)); }catch(e){ hb.innerHTML = ''; } } }
  { const bi = document.getElementById('dayDetailInterest'), due = bankInterestDue(currentYear, currentMonth, day), pdue = pensionDue(currentYear, currentMonth, day);
    if(bi){ const parts = []; if(due.length) parts.push('🏦 فوائد بنكية مستحقة: ' + due.map(e=> e.name + ' ' + fmt(e.amt)).join(' · ')); if(pdue.length) parts.push('💳 معاش مستحق: ' + pdue.map(e=> e.name + ' ' + fmt(e.amt)).join(' · ')); bi.style.display = parts.length ? 'block' : 'none'; bi.textContent = parts.join('  —  '); } }
  const mon = data[currentYear][currentMonth];
  const all = collectExpensesWithGroup(mon.groups);
  const dayExpenses = all.filter(e=>{
    if(!e.date) return false;
    const d = new Date(e.date);
    return d.getFullYear()===currentYear && d.getMonth()===currentMonth && d.getDate()===day;
  });

  const dateObj = new Date(currentYear, currentMonth, day);
  const weekdayFull = dateObj.toLocaleDateString(dateLocale(), {weekday:'long'});
  document.getElementById('dayDetailTitle').textContent = `📅 ${weekdayFull} — ${toArabicDigits(day)} ${MONTHS[currentMonth]} ${toArabicDigits(currentYear)}`;

  const total = dayExpenses.reduce((s,e)=> e.counted===false ? s : s + Number(e.amount||0), 0);
  document.getElementById('dayDetailTotal').textContent = fmt(total);

  const listEl = document.getElementById('dayDetailList');
  if(dayExpenses.length === 0){
    listEl.innerHTML = '<div class="day-detail-empty">لا توجد مصروفات مسجّلة في هذا اليوم</div>';
  } else {
    // تجميع حسب اسم المجموعة
    const byGroup = {};
    dayExpenses.forEach(e=>{
      if(!byGroup[e.groupName]) byGroup[e.groupName] = [];
      byGroup[e.groupName].push(e);
    });
    let html = '';
    Object.keys(byGroup).forEach(gName=>{
      const groupTotal = byGroup[gName].reduce((s,e)=> e.counted===false ? s : s + Number(e.amount||0), 0);
      html += `<div class="day-detail-group">📁 ${gName} — ${fmt(groupTotal)}</div>`;
      byGroup[gName].forEach(e=>{
        html += `
          <div class="day-detail-row">
            <span class="ic">${e.icon||'🧾'}</span>
            <span class="nm">${e.counted===false?'<span class="tag">غير محسوب</span>':''}${isBackdated(e)?'<span class="backdated-tag">🕓 بأثر رجعي</span>':''}${e.name}${entryTimeTxt(e) ? ' <small class="et">🕒 ' + entryTimeTxt(e) + '</small>' : ''}</span>
            <span class="amt2">${fmt(e.amount)}</span>
          </div>`;
      });
    });
    listEl.innerHTML = html;
  }

  opsFill('day', document.getElementById('opsListDayD'), document.getElementById('opsSumDayD'), new Date(currentYear, currentMonth, day));
  document.getElementById('dayDetailOverlay').classList.add('open');
}
function closeDayDetail(){
  document.getElementById('dayDetailOverlay').classList.remove('open');
}

function openReport(kind){
  if(currentMonth === null){ showToast('افتح أي شهر الأول', false); return; }
  const mon = data[currentYear][currentMonth];
  const allExpenses = collectAllExpenses(mon.groups);
  let title, total, sub;

  if(kind === 'daily'){
    const now = new Date();
    const todayExpenses = allExpenses.filter(e=>{
      if(!e.date) return false;
      const d = new Date(e.date);
      return d.getFullYear()===now.getFullYear() && d.getMonth()===now.getMonth() && d.getDate()===now.getDate();
    });
    total = todayExpenses.reduce((s,e)=> e.counted===false ? s : s + Number(e.amount||0), 0);
    title = '📅 تقرير اليوم — ' + now.toLocaleDateString(dateLocale(), {weekday:'long', day:'numeric', month:'long'});
    sub = toArabicDigits(todayExpenses.length) + ' عملية اليوم';
    try{ const hs = dayHomeStats(now.getFullYear(), now.getMonth(), now.getDate()); if(hs && now.getFullYear()===currentYear && now.getMonth()===currentMonth) sub += ' · 💰 المصروف المنزلي: ' + fmt(hs.home) + ' · 💸 المنصرف اليوم: ' + fmt(hs.spentDay) + ' · ✅ المتبقي: ' + fmt(hs.remain); }catch(e){}
  } else if(kind === 'monthly'){
    total = monthExpenses(currentMonth);
    title = '🗓️ تقرير ' + MONTHS[currentMonth] + ' ' + toArabicDigits(currentYear);
    sub = 'المصروف المنزلي: ' + fmt(totalIncome(mon));
  } else {
    total = grandTotalExpenses();
    title = '📆 تقرير سنة ' + toArabicDigits(currentYear);
    sub = 'إجمالي مصروفات كل شهور السنة';
  }

  document.getElementById('reportTitle').textContent = title;
  document.getElementById('reportTotal').textContent = fmt(total);
  document.getElementById('reportSub').textContent = sub + ' · 🕒 ' + clkFmt(Date.now());
  document.getElementById('reportOverlay').classList.add('open');
}
function closeReport(){
  document.getElementById('reportOverlay').classList.remove('open');
}

// حالة علامة (+/−) على بطاقات المجموعات والتقارير
function setBadgeState(el, open){
  if(!el) return;
  el.textContent = open ? '\u2212' : '+';
  el.classList.toggle('is-open', open);
  if(!prefersReducedMotion()){
    el.classList.remove('pb-pop');
    void el.offsetWidth;
    el.classList.add('pb-pop');
    setTimeout(()=> el.classList.remove('pb-pop'), 450);
  }
}
function toggleGroupsSection(){
  const body = document.getElementById('groupsSectionBody');
  const badge = document.getElementById('groupsSectionChevron');
  const isOpen = body.style.display !== 'none';
  body.style.display = isOpen ? 'none' : 'block';
  setBadgeState(badge, !isOpen);
}

function toggleGroup(id){
  const el = document.getElementById('gbody-'+id);
  if(!el) return;
  el.classList.toggle('open');
  if(el.classList.contains('open') && !prefersReducedMotion()){
    el.classList.add('anim-open');
    setTimeout(()=> el.classList.remove('anim-open'), 450);
  }
}

function addGroup(){
  const inp = document.getElementById('newGroupName');
  const name = inp.value.trim();
  if(!name) return;
  const iconInput = document.getElementById('newGroupIconInput');
  const icon = iconInput ? iconInput.value : '📁';
  const gdEl = document.getElementById('newGroupDate');
  const groupDate = inputValueToDate(gdEl ? gdEl.value : '', Date.now());

  // تضاف المجموعة تلقائيًا لكل شهور السنة الحالية - كل شهر بنسخة مستقلة تمامًا
  // (حذف أو تعديل المجموعة في شهر معين ما يأثرش على أي شهر تاني)
  MONTHS.forEach((_, mi)=>{
    const monGroups = data[currentYear][mi].groups;
    const exists = monGroups.some(g=> g.type==='group' && g.name===name);
    if(!exists){
      monGroups.push({id:uid(), type:'group', name, icon, date: groupDate, children:[]});
    }
  });

  inp.value=''; if(gdEl) gdEl.value = dateToInputValue(Date.now());
  const grid = document.getElementById('newGroupIconGrid');
  if(grid) grid.style.display = 'none';
  save(); renderDetail();
  showToast('تمت إضافة المجموعة لكل شهور السنة', true);
}

// حذف عام (مجموعة أو مصروف) بالـ id، مع رسالة تأكيد مناسبة
function delNode(id){
  const found = findNode(data[currentYear][currentMonth].groups, id);
  if(!found) return;
  const isGroup = found.node.type === 'group';
  openConfirm(
    isGroup ? 'حذف المجموعة' : 'حذف المصروف',
    isGroup
      ? `هل أنت متأكد من حذف مجموعة "${found.node.name}" وكل محتوياتها؟`
      : `هل أنت متأكد من حذف "${found.node.name}"؟`,
    ()=>{
      found.arr.splice(found.index, 1);
      save(); renderDetail();
    }
  );
}

function addItem(groupId){
  const nameEl = document.getElementById('itName-'+groupId);
  const amtEl = document.getElementById('itAmt-'+groupId);
  const countedEl = document.getElementById('itCounted-'+groupId);
  const dateEl = document.getElementById('itDate-'+groupId);
  const name = nameEl.value.trim();
  const amt = Number(amtEl.value);
  if(!name || !amt) return;
  const found = findNode(data[currentYear][currentMonth].groups, groupId);
  if(!found) return;
  const iconEl = document.getElementById('itIcon-'+groupId);
  const icon = iconEl ? iconEl.value : '🧾';
  const now = Date.now();
  const chosenDate = dateEl ? inputValueToDate(dateEl.value, now) : now;
  const newExpenseId = uid();
  const newExpenseNode = {id:newExpenseId, type:'expense', name, amount:amt, counted: countedEl.checked, date: chosenDate, createdAt: now, icon};
  found.node.children.push(newExpenseNode);
  const movedTo = relocateExpenseByDate(currentYear, currentMonth, newExpenseNode, chosenDate);
  save(); renderDetail();
  if(movedTo){
    renderMonths();
    showToast('اتسجّل المصروف في شهر ' + MONTHS[movedTo.m] + ' ' + movedTo.y + ' (حسب التاريخ)', true);
    return;
  }
  flashNew(newExpenseId);
  const body = document.getElementById('gbody-'+groupId);
  if(body) body.classList.add('open');
}


// ===== 8507: المصروف يتسجّل في الشهر اللي تاريخه فيه (مش الشهر المفتوح بس) =====
// بينقل المصروف من (سنة/شهر المصدر) للشهر اللي تاريخه فيه، في نفس المجموعة (بالاسم) وبيعملها لو مش موجودة
// بيرجع {y,m} لو اتنقل، أو null لو مفيش داعي أو السنة مش متاحة
function relocateExpenseByDate(srcY, srcM, node, ts){
  const d = new Date(ts), ty = d.getFullYear(), tm = d.getMonth();
  if(ty === srcY && tm === srcM) return null;
  if(!data[ty]) return null;
  ensureYear(ty);
  const src = findNode(data[srcY][srcM].groups, node.id);
  if(!src) return null;
  // مسار المجموعة الأب بالأسماء
  let path = [];
  (function walk(nodes, acc){
    for(const n of nodes){
      if(n.type !== 'group') continue;
      if((n.children || []).some(c => c === node)){ path = acc.concat(n.name); return true; }
      if(walk(n.children || [], acc.concat(n.name))) return true;
    }
    return false;
  })(data[srcY][srcM].groups, []);
  if(!path.length) return null;
  let arr = data[ty][tm].groups, grp = null;
  path.forEach(function(nm){
    grp = arr.find(g => g.type === 'group' && g.name === nm);
    if(!grp){ grp = {id: uid(), type: 'group', name: nm, date: Date.now(), children: []}; arr.push(grp); }
    arr = grp.children;
  });
  src.arr.splice(src.index, 1);
  grp.children.push(node);
  return {y: ty, m: tm};
}

// ===== مجموعة فرعية جديدة =====
let _newSubgroupParentId = null;
function openNewSubgroup(parentId){
  _newSubgroupParentId = parentId;
  document.getElementById('newSubgroupName').value = '';
  document.getElementById('newSubgroupIconGrid').innerHTML = buildIconGrid('newSubgroupIconInput','📁');
  document.getElementById('newSubgroupOverlay').classList.add('open');
}
function closeNewSubgroup(){
  _newSubgroupParentId = null;
  document.getElementById('newSubgroupOverlay').classList.remove('open');
}
function saveNewSubgroup(){
  const name = document.getElementById('newSubgroupName').value.trim();
  if(!name || !_newSubgroupParentId){ closeNewSubgroup(); return; }
  const found = findNode(data[currentYear][currentMonth].groups, _newSubgroupParentId);
  if(!found || found.node.type !== 'group'){ closeNewSubgroup(); return; }
  const iconInput = document.getElementById('newSubgroupIconInput');
  const icon = iconInput ? iconInput.value : '📁';
  found.node.children.push({id:uid(), type:'group', name, icon, date: Date.now(), children:[]});
  save();
  const parentId = _newSubgroupParentId;
  closeNewSubgroup();
  renderDetail();
  const body = document.getElementById('gbody-'+parentId);
  if(body) body.classList.add('open');
  showToast('تمت إضافة المجموعة الفرعية', true);
}

// ===== إعادة ترتيب أي عنصر (مجموعة أو مصروف، في أي مستوى) بالأسهم - مضمونة الشغل =====
function moveNode(id, dir){
  const found = findNode(data[currentYear][currentMonth].groups, id);
  if(!found) return;
  const { arr, index } = found;
  const newIdx = index + dir;
  if(newIdx<0 || newIdx>=arr.length) return;
  const tmp = arr[index];
  arr[index] = arr[newIdx];
  arr[newIdx] = tmp;
  save(); renderDetail();
}

// ===== سحب وإفلات لترتيب المجموعات والمصروفات معًا (لأي عمق، للماوس واللمس) =====
// يرجع المصفوفة الأصلية اللي محتوية عناصر هذا الحاوي (سواء المستوى الجذري أو داخل مجموعة)
function arrayForContainer(container){
  if(!container) return null;
  if(container.id === 'groupsList') return data[currentYear][currentMonth].groups;
  if(container.classList && container.classList.contains('children-list')){
    const parentId = container.dataset.parentId;
    const found = findNode(data[currentYear][currentMonth].groups, parentId);
    if(found && found.node.type === 'group') return found.node.children;
  }
  return null;
}

// السحب بيشتغل بس من أيقونة "⠿" الصغيرة - عشان باقي الصف يفضل قابل للسكرول عادي 100%
let _drag = null;

document.addEventListener('pointerdown', (e)=>{
  const handle = e.target.closest('.drag-handle');
  if(!handle) return;
  const row = handle.closest('.group, .item-row');
  if(!row) return;
  const container = row.parentElement;
  if(!arrayForContainer(container)) return;

  e.preventDefault();
  try{ handle.setPointerCapture(e.pointerId); }catch(err){}
  _drag = { row, container, handle, baseY: e.clientY };
  row.classList.add('dragging');
  row.style.position = 'relative';
  row.style.zIndex = 999;
  row.style.transition = 'none';
  if(navigator.vibrate){ try{ navigator.vibrate(12); }catch(err){} }
});

document.addEventListener('pointermove', (e)=>{
  if(!_drag) return;
  e.preventDefault();
  const dy = e.clientY - _drag.baseY;
  _drag.row.style.transform = 'translateY(' + dy + 'px)';

  const container = _drag.container;
  const siblings = Array.from(container.children).filter(el=> el!==_drag.row);
  for(const sib of siblings){
    const r = sib.getBoundingClientRect();
    const mid = r.top + r.height/2;
    if(e.clientY > r.top && e.clientY < r.bottom){
      if(e.clientY < mid){
        container.insertBefore(_drag.row, sib);
      } else {
        container.insertBefore(_drag.row, sib.nextElementSibling);
      }
      _drag.row.style.transform = 'none';
      _drag.baseY = e.clientY;
      break;
    }
  }
}, {passive:false});

function endDrag(){
  if(!_drag) return;
  _drag.row.style.transform = '';
  _drag.row.style.position = '';
  _drag.row.style.zIndex = '';
  _drag.row.style.transition = '';
  _drag.row.classList.remove('dragging');

  const container = _drag.container;
  const newOrderIds = Array.from(container.children).map(el=> el.dataset.id).filter(Boolean);
  const arr = arrayForContainer(container);
  if(arr && newOrderIds.length){
    const byId = {};
    arr.forEach(n=> byId[n.id]=n);
    const reordered = newOrderIds.map(id=> byId[id]).filter(Boolean);
    arr.splice(0, arr.length, ...reordered);
    save();
  }
  _drag = null;
  renderDetail();
}

document.addEventListener('pointerup', ()=>{ if(_drag) endDrag(); });
document.addEventListener('pointercancel', ()=>{
  if(_drag){
    _drag.row.style.transform = '';
    _drag.row.style.position = '';
    _drag.row.style.zIndex = '';
    _drag.row.style.transition = '';
    _drag.row.classList.remove('dragging');
    _drag = null;
  }
});

let _pendingConfirmAction = null;
let _pendingCancelAction = null;
function openConfirm(title, msg, onConfirm, okLabel, cancelLabel, onCancel){
  const _rv = document.getElementById('confirmReviewBtn'); if(_rv) _rv.style.display = 'none';
  document.getElementById('confirmOkBtn').textContent = okLabel || 'حذف';
  document.getElementById('confirmCancelBtn').textContent = cancelLabel || 'إلغاء';
  _pendingCancelAction = onCancel || null;
  document.getElementById('confirmTitle').textContent = title;
  document.getElementById('confirmMsg').textContent = msg;
  _pendingConfirmAction = onConfirm;
  document.getElementById('confirmOverlay').classList.add('open');
}
function closeConfirm(){
  const _rv2 = document.getElementById('confirmReviewBtn'); if(_rv2) _rv2.style.display = 'none';
  const _sr = document.getElementById('syncReviewOverlay'); if(_sr) _sr.classList.remove('open');
  _pendingConfirmAction = null;
  _pendingCancelAction = null;
  document.getElementById('confirmOverlay').classList.remove('open');
}
function cancelConfirm(){
  const action = _pendingCancelAction;
  closeConfirm();
  if(action) action();
}
function runConfirmedAction(){
  const action = _pendingConfirmAction;
  closeConfirm();
  if(action) action();
}
// ===== مصادر المصروف المنزلي =====
function openIncomeSources(){
  const nd = document.getElementById('newIncomeSrcDate'); if(nd) nd.value = dateToInputValue(Date.now());
  renderIncomeSourcesList();
  document.getElementById('incomeSourcesOverlay').classList.add('open');
  try{ document.querySelector('#incomeSourcesOverlay .modal-box').scrollTop = 0; }catch(e){}
}
function closeIncomeSources(){
  document.getElementById('incomeSourcesOverlay').classList.remove('open');
}
function incDayLbl(k){
  if(!k) return 'بدون تاريخ';
  const dt = new Date(k + 'T12:00:00'), t0 = dateToInputValue(Date.now()), y0 = dateToInputValue(Date.now() - 864e5);
  let wd = ''; try{ wd = dt.toLocaleDateString(dateLocale(), {weekday: 'long'}); }catch(e){}
  let ds = ''; try{ ds = dt.toLocaleDateString(dateLocale(), {day: 'numeric', month: 'long', year: 'numeric'}); }catch(e){ ds = k; }
  return (k === t0 ? 'اليوم — ' : k === y0 ? 'أمس — ' : '') + wd + ' ' + ds;
}
function renderIncomeSourcesList(){
  const mon = data[currentYear][currentMonth], list = document.getElementById('incomeSourcesList'), srcs = mon.incomeSources || [];
  const set = (id, v)=>{ const e = document.getElementById(id); if(e) e.textContent = v; };
  set('incomeSourcesTotal', fmt(totalIncome(mon)));
  set('incExclTotal', fmt(incomeExcludedTotal(mon)));
  set('incCount', toArabicDigits(srcs.length));
  set('incMonthLbl', MONTHS[currentMonth] + ' ' + toArabicDigits(currentYear));
  list.innerHTML = '';
  if(!srcs.length){ set('incDays', toArabicDigits(0)); list.innerHTML = '<div class="inc-empty">لا توجد مصادر دخل بعد</div>'; return; }
  const by = {}, keys = [];
  srcs.forEach(x=>{ const ms = opsMs(x.date), k = ms ? dateToInputValue(ms) : ''; if(!by[k]){ by[k] = []; keys.push(k); } by[k].push(x); });
  keys.sort((a, b)=> a === '' ? 1 : b === '' ? -1 : b.localeCompare(a));
  set('incDays', toArabicDigits(keys.filter(k=> k !== '').length));
  keys.forEach(k=>{
    const rows = by[k].slice().reverse(), tot = rows.reduce((a, x)=> x.counted === false ? a : a + (Number(x.amount) || 0), 0);
    const h = document.createElement('div'); h.className = 'inc-day';
    h.innerHTML = '<span class="inc-dl"></span><b class="inc-dt"></b>';
    h.children[0].textContent = '📅 ' + incDayLbl(k);
    const sm = document.createElement('small'); sm.textContent = toArabicDigits(rows.length) + (rows.length === 1 ? ' مدخل' : ' مدخلات'); h.children[0].appendChild(sm);
    h.children[1].textContent = '+' + fmt(tot);
    list.appendChild(h);
    rows.forEach(src=>{
      const d = document.createElement('div'); d.className = 'inc-row' + (src.counted === false ? ' excluded' : ''); d.dataset.id = src.id;
      d.innerHTML = '<span class="inc-ic">💵</span><div class="inc-mid"><b></b><small></small></div><span class="inc-amt"></span><div class="inc-acts"><button type="button" aria-label="تعديل">✏️</button><button type="button" aria-label="حذف">🗑</button></div>';
      d.children[1].children[0].textContent = src.name; edAdd(d.children[1].children[0], src);
      d.children[1].children[1].textContent = (src.counted === false ? '🚫 غير محسوب' : '✅ محسوب') + (String(src.name).indexOf('من الدخل العام') === 0 ? ' · 🔁 محوّل من الدخل العام' : '');
      d.children[1].children[1].textContent += (entryTimeTxt(src) ? ' · 🕒 ' + entryTimeTxt(src) : ''); d.children[2].textContent = fmt(src.amount);
      d.children[3].children[0].onclick = ()=> openEditIncomeSource(src.id);
      d.children[3].children[1].onclick = ()=> deleteIncomeSource(src.id);
      list.appendChild(d);
    });
  });
}
function addIncomeSource(){
  const nameEl = document.getElementById('newIncomeSrcName');
  const amtEl = document.getElementById('newIncomeSrcAmount');
  const name = nameEl.value.trim();
  const amt = Number(amtEl.value);
  if(!name || !amt || amt<=0){
    showToast('من فضلك أدخل اسم ومبلغ صحيحين', false);
    return;
  }
  const countedEl = document.getElementById('newIncomeSrcCounted');
  const counted = countedEl ? countedEl.checked : true;
  const mon = data[currentYear][currentMonth];
  if(!mon.incomeSources) mon.incomeSources = [];
  const dEl = document.getElementById('newIncomeSrcDate');
  mon.incomeSources.push({id:uid(), name, amount:amt, counted, date: inputValueToDate(dEl ? dEl.value : '', Date.now())});
  nameEl.value = ''; amtEl.value = ''; if(dEl) dEl.value = dateToInputValue(Date.now());
  if(countedEl) countedEl.checked = true;
  save();
  renderIncomeSourcesList();
  renderDetail();
  showToast('تمت إضافة مصدر الدخل', true);
}
function deleteIncomeSource(id){
  const mon = data[currentYear][currentMonth];
  const src = (mon.incomeSources||[]).find(s=> s.id===id);
  if(!src) return;
  openConfirm('حذف مصدر الدخل', `هل تريد حذف "${src.name}"؟`, ()=>{
    mon.incomeSources = mon.incomeSources.filter(s=> s.id!==id);
    save();
    renderIncomeSourcesList();
    renderDetail();
  });
}
let _editIncomeSourceId = null;
function openEditIncomeSource(id){
  const mon = data[currentYear][currentMonth];
  const src = (mon.incomeSources||[]).find(s=> s.id===id);
  if(!src) return;
  _editIncomeSourceId = id;
  document.getElementById('editIncomeSrcName').value = src.name;
  document.getElementById('editIncomeSrcAmount').value = src.amount;
  document.getElementById('editIncomeSrcCounted').checked = src.counted !== false;
  document.getElementById('editIncomeSrcDate').value = dateToInputValue(src.date || Date.now());
  document.getElementById('editIncomeSourceOverlay').classList.add('open');
}
function closeEditIncomeSource(){
  _editIncomeSourceId = null;
  document.getElementById('editIncomeSourceOverlay').classList.remove('open');
}
function saveEditIncomeSource(){
  const name = document.getElementById('editIncomeSrcName').value.trim();
  const amt = Number(document.getElementById('editIncomeSrcAmount').value);
  if(!name || !amt || amt<=0){
    showToast('من فضلك أدخل اسم ومبلغ صحيحين', false);
    return;
  }
  const counted = document.getElementById('editIncomeSrcCounted').checked;
  const mon = data[currentYear][currentMonth];
  const src = (mon.incomeSources||[]).find(s=> s.id===_editIncomeSourceId);
  if(src){ src.name = name; src.amount = amt; src.counted = counted; src.edAt = Date.now(); src.date = inputValueToDate(document.getElementById('editIncomeSrcDate').value, src.date); }
  save();
  closeEditIncomeSource();
  renderIncomeSourcesList();
  renderDetail();
  showToast('تم تعديل مصدر الدخل', true);
}

// ===== تعديل اسم مجموعة (جذرية أو فرعية) =====
let _renameId = null;
function openRenameGroup(id){
  const found = findNode(data[currentYear][currentMonth].groups, id);
  if(!found) return;
  _renameId = id;
  document.getElementById('renameInput').value = found.node.name;
  document.getElementById('renameDate').value = dateToInputValue(found.node.date || Date.now());
  document.getElementById('renameOverlay').classList.add('open');
}
function closeRename(){
  _renameId = null;
  document.getElementById('renameOverlay').classList.remove('open');
}
function saveRename(){
  const newName = document.getElementById('renameInput').value.trim();
  if(!newName || !_renameId){ closeRename(); return; }
  const found = findNode(data[currentYear][currentMonth].groups, _renameId);
  if(!found){ closeRename(); return; }
  found.node.name = newName; found.node.edAt = Date.now();
  found.node.date = inputValueToDate(document.getElementById('renameDate').value, found.node.date);
  save();
  closeRename();
  renderDetail();
  showToast('تم تعديل اسم المجموعة', true);
}

// ===== تعديل مصروف (الاسم / المبلغ / الاحتساب) =====
let _editItemId = null;
function openEditItem(id){
  const found = findNode(data[currentYear][currentMonth].groups, id);
  if(!found) return;
  _editItemId = id;
  const it = found.node;
  document.getElementById('editItemName').value = it.name;
  document.getElementById('editItemAmount').value = it.amount;
  document.getElementById('editItemCounted').checked = it.counted !== false;
  document.getElementById('editItemDate').value = dateToInputValue(it.date || Date.now());
  document.getElementById('editItemIconGrid').innerHTML = buildIconGrid('editItemIconInput', it.icon||'🧾');
  document.getElementById('editItemOverlay').classList.add('open');
}
function closeEditItem(){
  _editItemId = null;
  document.getElementById('editItemOverlay').classList.remove('open');
}
function saveEditItem(){
  if(!_editItemId){ closeEditItem(); return; }
  const name = document.getElementById('editItemName').value.trim();
  const amt = Number(document.getElementById('editItemAmount').value);
  const counted = document.getElementById('editItemCounted').checked;
  if(!name || !amt || amt<=0){
    showToast('من فضلك أدخل اسم ومبلغ صحيحين', false);
    return;
  }
  const found = findNode(data[currentYear][currentMonth].groups, _editItemId);
  if(!found){ closeEditItem(); return; }
  const iconEl = document.getElementById('editItemIconInput');
  const dateEl = document.getElementById('editItemDate');
  if(!found.node.createdAt){ found.node.createdAt = found.node.date || Date.now(); } // توافق مع مصروفات قديمة
  found.node.name = name; found.node.amount = amt; found.node.counted = counted; found.node.edAt = Date.now();
  found.node.icon = iconEl ? iconEl.value : found.node.icon;
  let editMoved = null;
  if(dateEl && dateEl.value){ found.node.date = inputValueToDate(dateEl.value, found.node.date); editMoved = relocateExpenseByDate(currentYear, currentMonth, found.node, found.node.date); }
  save();
  closeEditItem();
  renderDetail();
  if(editMoved){ renderMonths(); showToast('تم تعديل المصروف واتنقل لشهر ' + MONTHS[editMoved.m] + ' ' + editMoved.y + ' (حسب التاريخ)', true); return; }
  showToast('تم تعديل المصروف', true);
}

// ===== 8422: علامة «تم تعديله» على أي عنصر اتعدّل =====
function edHtml(o){ return (o && o.edAt) ? '<span class="ed-tag" data-t="' + Number(o.edAt) + '">✎ تم تعديله</span>' : ''; }
function edWhen(ms){
  try{ return new Date(Number(ms)).toLocaleString('ar-EG', {weekday:'long', day:'numeric', month:'long', year:'numeric', hour:'numeric', minute:'2-digit'}); }catch(e){ return new Date(Number(ms)).toLocaleString(); }
}
document.addEventListener('click', function(e){
  const g = e.target && e.target.closest ? e.target.closest('.ed-tag') : null; if(!g || !g.dataset.t) return;
  e.stopPropagation(); e.preventDefault();
  showToast('✎ تم تعديله — ' + edWhen(g.dataset.t), true);
  clearTimeout(window._toastTimer); window._toastTimer = setTimeout(function(){ const t = document.getElementById('toast'); if(t) t.classList.remove('show'); }, 4500);
}, true);
function edAdd(el, o){
  if(!el || !o || !o.edAt) return;
  const s = document.createElement('span'); s.className = 'ed-tag'; s.textContent = '✎ تم تعديله'; s.dataset.t = String(Number(o.edAt));
  el.appendChild(s);
}
function edStampIds(ids){   // بيعلّم السجلات اللي ليها الـ id ده (أو المرتبطة بيه) إنها اتعدّلت
  try{
    const set = {}; ids.forEach(function(i){ set[i] = 1; });
    const now = Date.now(), seen = new Set();
    (function w(o){
      if(!o || typeof o !== 'object' || seen.has(o)) return; seen.add(o);
      if(Array.isArray(o)){ o.forEach(w); return; }
      if(typeof o.id === 'string' && set[o.id] && !('delta' in o)) o.edAt = now;
      Object.keys(o).forEach(function(k){ w(o[k]); });
    })(data);
  }catch(e){}
}
// ===== رسالة تنبيه بسيطة (Toast) =====
function showToast(msg, ok){
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.style.borderColor = ok ? 'var(--accent)' : 'var(--expense)';
  t.classList.add('show');
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(()=> t.classList.remove('show'), 1800);
}

// ===== نسخة احتياطية (تصدير / استيراد) =====
function buildBackupPayload(){
  return JSON.stringify({ app:'مصروفاتي المنزلية', exportedAt:new Date().toISOString(), data }, null, 2);
}

function toggleManualPanel(){
  const panel = document.getElementById('manualPanel');
  const opening = panel.style.display === 'none';
  panel.style.display = opening ? 'block' : 'none';
  if(opening){
    document.getElementById('manualBackupArea').value = buildBackupPayload();
  }
}

function copyManualBackup(){
  const area = document.getElementById('manualBackupArea');
  area.style.display = 'block';
  area.focus();
  area.select();
  area.setSelectionRange(0, area.value.length);
  let copied = false;
  try{ copied = document.execCommand('copy'); }catch(e){ copied = false; }
  if(copied){
    showToast('تم نسخ النص، احفظه في أي ملاحظة أو Drive', true);
  } else {
    showToast('تم تحديد النص — اضغط نسخ يدويًا (Ctrl/⌘+C)', true);
  }
}

async function exportBackup(){
  const payload = await privWrapExport(buildBackupPayload());
  if(!payload){ return; }
  document.getElementById('manualBackupArea').value = payload;
  if(SYNC_ENABLED){
    try{
      const downloads = await claude.use('downloads');
      if(downloads){
        await downloads.save({ filename:'مصروفاتي-نسخة-احتياطية.json', data: payload });
        showToast('تم حفظ النسخة الاحتياطية', true);
        return;
      }
    }catch(e){ console.error(e); }
  }
  // التنزيل غير متاح هنا: نظهر النص جاهز للنسخ اليدوي كخطة مضمونة
  document.getElementById('manualPanel').style.display = 'block';
  showToast('التنزيل غير متاح هنا، انسخ النص الظاهر تحت واحفظه', false);
  document.getElementById('manualPanel').scrollIntoView({behavior:'auto', block:'start'});
}

// ===== SOUND START (صوت النقر) =====
const CLICK_SOUNDS = [
  {key:'click', label:'نقرة'}, {key:'tick', label:'تك'}, {key:'pop', label:'فقاعة'}, {key:'wood', label:'خشب'},
  {key:'glass', label:'كريستال'}, {key:'beep', label:'ديجيتال'}, {key:'mech', label:'ميكانيكي'}, {key:'drop', label:'قطرة'}
];
function soundCfgFromSettings(s){
  s = s || {};
  return {
    on: s.clickOn !== false,
    vol: (typeof s.clickVol === 'number' && isFinite(s.clickVol)) ? Math.max(0, Math.min(100, s.clickVol)) : 85,
    type: (CLICK_SOUNDS.some(x=> x.key === s.clickType)) ? s.clickType : 'click'
  };
}
let soundCfg = soundCfgFromSettings(null);
try{
  const _rawSettings = localStorage.getItem('budget_settings_v1');
  if(_rawSettings) soundCfg = soundCfgFromSettings(JSON.parse(_rawSettings)); // حتى شاشة القفل تلتزم بإعداداتك
}catch(e){}
let _audioCtx = null, _master = null, _noiseBuf = null, _lastClickAt = 0;

// سلسلة الصوت: مستوى الصوت ← قصّ ناعم (soft clip) عشان النقرة تبقى قوية ومتكسرش
function buildSoundChain(ctx){
  const master = ctx.createGain();
  master.gain.value = 1;
  const shaper = ctx.createWaveShaper();
  const n = 2048, curve = new Float32Array(n), k = 1.5, norm = Math.tanh(k);
  for(let i = 0; i < n; i++){ const x = (i / (n - 1)) * 2 - 1; curve[i] = Math.tanh(k * x) / norm; }
  shaper.curve = curve;
  // من غير oversample: عشان الذروة ما تعديش 1.0 أبدًا (النقرة قصيرة فمفيش مشكلة تشويه)
  master.connect(shaper);
  shaper.connect(ctx.destination);
  return master;
}
function makeNoise(ctx){
  const len = Math.floor(ctx.sampleRate * 0.06);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  let seed = 1234567;
  for(let i = 0; i < len; i++){ seed = (seed * 1664525 + 1013904223) >>> 0; d[i] = (seed / 4294967296) * 2 - 1; }
  return buf;
}
// تسوية علو كل صوت (القيم من قياس ذروة كل صوت) عشان كلهم يطلعوا بنفس القوة
const CLICK_NORM = {click:1.26, tick:1.54, pop:1.44, wood:1.11, glass:1.24, beep:3.23, mech:1.25, drop:1.58};
function clickGainFor(vol){ return Math.pow(Math.max(0, Math.min(100, vol)) / 100, 1.8); }
function envGain(ctx, out, t0, peak, dur, attack){
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(peak, t0 + (attack || 0.001));
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  g.connect(out);
  return g;
}
function synthOsc(ctx, out, o){
  const osc = ctx.createOscillator();
  osc.type = o.type || 'sine';
  osc.frequency.setValueAtTime(o.f0, o.t0);
  if(o.f1) osc.frequency.exponentialRampToValueAtTime(o.f1, o.t0 + o.dur * 0.9);
  const g = envGain(ctx, out, o.t0, o.peak, o.dur, o.attack);
  osc.connect(g);
  osc.start(o.t0);
  osc.stop(o.t0 + o.dur + 0.02);
}
function synthNoise(ctx, out, noise, o){
  const src = ctx.createBufferSource();
  src.buffer = noise;
  let node = src;
  if(o.hp){ const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = o.hp; node.connect(f); node = f; }
  if(o.bp){ const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = o.bp; f.Q.value = o.q || 1; node.connect(f); node = f; }
  const g = envGain(ctx, out, o.t0, o.peak, o.dur, 0.0005);
  node.connect(g);
  src.start(o.t0);
  src.stop(o.t0 + o.dur + 0.02);
}
// مجموعة أصوات النقر (كلها مولّدة بالكود، من غير ملفات ولا إنترنت)
const CLICK_SYNTH = {
  click(ctx, out, n, t){ synthNoise(ctx, out, n, {t0:t, dur:0.035, peak:0.95, hp:1800}); synthOsc(ctx, out, {f0:260, f1:90, t0:t, dur:0.05, peak:0.7}); },
  tick(ctx, out, n, t){ synthOsc(ctx, out, {type:'triangle', f0:2400, f1:1500, t0:t, dur:0.04, peak:0.9}); synthNoise(ctx, out, n, {t0:t, dur:0.012, peak:0.4, hp:4000}); },
  pop(ctx, out, n, t){ synthOsc(ctx, out, {f0:950, f1:170, t0:t, dur:0.11, peak:1}); },
  wood(ctx, out, n, t){ synthOsc(ctx, out, {f0:820, t0:t, dur:0.09, peak:0.9}); synthOsc(ctx, out, {f0:1330, t0:t, dur:0.06, peak:0.55}); synthNoise(ctx, out, n, {t0:t, dur:0.015, peak:0.5, bp:900, q:3}); },
  glass(ctx, out, n, t){ synthOsc(ctx, out, {f0:2093, t0:t, dur:0.28, peak:0.6}); synthOsc(ctx, out, {f0:3136, t0:t, dur:0.22, peak:0.4}); synthOsc(ctx, out, {f0:4186, t0:t, dur:0.16, peak:0.25}); },
  beep(ctx, out, n, t){ synthOsc(ctx, out, {type:'square', f0:1250, t0:t, dur:0.05, peak:0.45}); },
  mech(ctx, out, n, t){ synthOsc(ctx, out, {f0:140, f1:70, t0:t, dur:0.07, peak:1}); synthNoise(ctx, out, n, {t0:t, dur:0.02, peak:0.8, hp:2500}); synthNoise(ctx, out, n, {t0:t + 0.04, dur:0.018, peak:0.5, hp:3200}); },
  drop(ctx, out, n, t){ synthOsc(ctx, out, {f0:1600, f1:520, t0:t, dur:0.13, peak:0.9}); }
};
function getAudio(){
  if(!_audioCtx){
    const AC = window.AudioContext || window.webkitAudioContext;
    if(!AC) return null;
    try{
      _audioCtx = new AC();
      _master = buildSoundChain(_audioCtx);
      _noiseBuf = makeNoise(_audioCtx);
    }catch(e){ _audioCtx = null; return null; }
  }
  if(_audioCtx.state === 'suspended' && _audioCtx.resume) _audioCtx.resume();
  return _audioCtx;
}
function playClickSound(type, vol){
  const ctx = getAudio();
  if(!ctx) return;
  const now = performance.now();
  if(now - _lastClickAt < 18) return; // منع التكرار المتزاحم
  _lastClickAt = now;
  _master.gain.setValueAtTime(clickGainFor(vol) * (CLICK_NORM[type] || 1.25), ctx.currentTime);
  (CLICK_SYNTH[type] || CLICK_SYNTH.click)(ctx, _master, _noiseBuf, ctx.currentTime + 0.001);
}
function playClick(force){
  if(!force && !soundCfg.on) return;
  if(soundCfg.vol <= 0) return;
  playClickSound(soundCfg.type, soundCfg.vol);
}
// إعدادات الصوت من صفحة الإعدادات
function pickClickSound(key){
  previewSetting('clickType', key);
  playClick(true);
}
function onClickSoundToggle(){
  if(!_draftSettings) _draftSettings = cloneSettings(settings);
  _draftSettings.clickOn = document.getElementById('clickOnToggle').checked;
  applySettings(_draftSettings);
  if(_draftSettings.clickOn) playClick(true);
}
function onClickVolInput(){
  if(!_draftSettings) _draftSettings = cloneSettings(settings);
  const v = Number(document.getElementById('clickVol').value);
  _draftSettings.clickVol = v;
  applySettings(_draftSettings);
  const label = document.getElementById('clickVolLabel');
  if(label) label.textContent = v + '%';
}
function onClickVolChange(){ playClick(true); }
// صوت مع كل ضغطة على أي زرار أو بطاقة
const CLICK_SOUND_SELECTOR = 'button, [onclick], a[href], label, summary, select, input[type=checkbox], input[type=radio], input[type=range], input[type=file], .opt-chip, .month-card, .day-card, .group-head, [role=button]';
// الصوت بيشتغل مع "ضغطة" حقيقية بس: صباعك ينزل ويطلع على نفس الزرار من غير ما يتحرك،
// فمش بيشتغل مع السحب أو السكرول (طلوع ونزول) ولا مع الضغط المطوّل
let _tapSound = null;
const TAP_MOVE_LIMIT = 10;   // بكسل
const TAP_MAX_MS = 700;
document.addEventListener('pointerdown', (e)=>{
  _tapSound = null;
  if(!soundCfg.on || soundCfg.vol <= 0) return;
  if(e.pointerType === 'mouse' && e.button !== 0) return;
  const t = e.target;
  if(!t || !t.closest) return;
  if(t.closest('[data-nosound]') || t.closest('.drag-handle')) return;
  const host = t.closest(CLICK_SOUND_SELECTOR);
  if(!host || host.disabled) return;
  _tapSound = {id:e.pointerId, x:e.clientX, y:e.clientY, t:performance.now(), host};
}, {capture:true, passive:true});
document.addEventListener('pointermove', (e)=>{
  if(_tapSound && e.pointerId === _tapSound.id && Math.hypot(e.clientX - _tapSound.x, e.clientY - _tapSound.y) > TAP_MOVE_LIMIT) _tapSound = null;
}, {capture:true, passive:true});
document.addEventListener('pointercancel', ()=>{ _tapSound = null; }, {capture:true, passive:true}); // المتصفح بدأ سكرول
document.addEventListener('scroll', ()=>{ _tapSound = null; }, {capture:true, passive:true});
document.addEventListener('pointerup', (e)=>{
  const tap = _tapSound;
  _tapSound = null;
  if(!tap || e.pointerId !== tap.id) return;
  if(performance.now() - tap.t > TAP_MAX_MS) return;
  if(Math.hypot(e.clientX - tap.x, e.clientY - tap.y) > TAP_MOVE_LIMIT) return;
  const up = document.elementFromPoint(e.clientX, e.clientY);
  if(!up || !tap.host.contains(up)) return;
  playClick();
}, {capture:true, passive:true});
// ===== SOUND END =====

// ===== FX START (حركات وانيميشن) =====
function prefersReducedMotion(){
  try{ return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }catch(e){ return false; }
}
// يشغّل حركة الدخول على عنصر لمدة قصيرة (بالكلاس enter-anim)
function playEnter(el, ms){
  if(!el || prefersReducedMotion()) return;
  el.classList.remove('enter-anim');
  void el.offsetWidth; // يعيد تشغيل الحركة
  el.classList.add('enter-anim');
  clearTimeout(el._enterTimer);
  el._enterTimer = setTimeout(()=> el.classList.remove('enter-anim'), ms || 1600);
}
// عدّاد متحرك للأرقام: من القيمة الحالية للقيمة الجديدة
const _numRaf = new WeakMap();
function setNumAnimated(el, target){
  if(!el) return;
  target = Number(target) || 0;
  if(el._numTarget === target){ return; }
  const from = (typeof el._numCur === 'number') ? el._numCur : 0;
  el._numTarget = target;
  const prev = _numRaf.get(el);
  if(prev){ cancelAnimationFrame(prev); _numRaf.delete(el); }
  if(prefersReducedMotion() || from === target || typeof requestAnimationFrame !== 'function'){
    el._numCur = target; el.textContent = fmt(target); return;
  }
  const t0 = performance.now(), dur = 650;
  const step = (t)=>{
    const p = Math.min(1, (t - t0) / dur);
    const e = 1 - Math.pow(1 - p, 3);
    const v = p >= 1 ? target : Math.round(from + (target - from) * e);
    el._numCur = v;
    el.textContent = fmt(v);
    if(p < 1) _numRaf.set(el, requestAnimationFrame(step)); else _numRaf.delete(el);
  };
  _numRaf.set(el, requestAnimationFrame(step));
  // أمان: لو المتصفح وقّف الفريمات (تاب في الخلفية) نثبّت الرقم النهائي
  clearTimeout(el._numTimer);
  el._numTimer = setTimeout(()=>{
    if(el._numTarget === target && el._numCur !== target){
      const r = _numRaf.get(el); if(r) cancelAnimationFrame(r);
      _numRaf.delete(el);
      el._numCur = target; el.textContent = fmt(target);
    }
  }, dur + 500);
}
// حركة "بوب" للمصروف/المجموعة اللي لسه مضافة
function flashNew(id){
  if(!id || prefersReducedMotion()) return;
  requestAnimationFrame(()=>{
    const el = document.querySelector('[data-id="' + id + '"]');
    if(!el) return;
    el.classList.add('pop-in');
    setTimeout(()=> el.classList.remove('pop-in'), 750);
  });
}
// تموّج عند لمس أي بطاقة أو زرار
const RIPPLE_SELECTOR = '.month-card, .stat-income, .avg-spend-card, .groups-toggle-card, .report-mini-card, .day-card, .month-report-card, .group-head, .btn-save, .btn-cancel, .btn-danger, .drive-btn, .bk-main-btn, .backup-btn, .share-chip, .opt-chip';
document.addEventListener('pointerdown', (e)=>{
  if(prefersReducedMotion()) return;
  const t = e.target;
  if(!t || !t.closest) return;
  if(t.closest('.drag-handle')) return; // السحب له حركته الخاصة
  const host = t.closest(RIPPLE_SELECTOR);
  if(!host) return;
  const r = host.getBoundingClientRect();
  const size = Math.max(r.width, r.height) * 1.6;
  const span = document.createElement('span');
  span.className = 'fx-ripple';
  span.style.width = span.style.height = size + 'px';
  span.style.left = (e.clientX - r.left - size / 2) + 'px';
  span.style.top = (e.clientY - r.top - size / 2) + 'px';
  let layer = null;
  for(const c of host.children){ if(c.classList && c.classList.contains('fx-ripple-layer')){ layer = c; break; } }
  if(!layer){
    layer = document.createElement('span');
    layer.className = 'fx-ripple-layer';
    host.appendChild(layer);
  }
  layer.appendChild(span);
  setTimeout(()=>{ if(span.parentNode) span.parentNode.removeChild(span); }, 650);
}, {passive:true});
// ===== FX END =====

// ===== INSTALL START (تثبيت التطبيق واختصار الشاشة) =====
let _deferredInstall = null;
function isStandalone(){
  try{ return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true; }catch(e){ return false; }
}
function isEmbedded(){
  try{ return window.top !== window; }catch(e){ return true; }
}
function isIOSDevice(){
  return /iphone|ipad|ipod/i.test(navigator.userAgent || '');
}
function updateInstallUI(){
  const btn = document.getElementById('installBtn');
  const note = document.getElementById('installNote');
  if(!btn || !note) return;
  if(isStandalone()){
    btn.style.display = 'none';
    note.textContent = 'التطبيق مثبّت ومفتوح كتطبيق ✅';
    return;
  }
  btn.style.display = '';
  if(_deferredInstall){
    note.textContent = 'دوس «تثبيت التطبيق» وهيتضاف على الشاشة الرئيسية باسم «أموالي AtoZ».';
  } else if(isEmbedded()){
    note.textContent = 'أنت فاتح التطبيق من جوه صفحة تانية. افتح رابط التطبيق مباشرة في المتصفح، وبعدين من قائمة المتصفح ⋮ اختار «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية» (وكمان احفظه كإشارة مرجعية باسم «أموالي AtoZ» عشان تلاقيه بالاسم).';
  } else if(isIOSDevice()){
    note.textContent = 'على الآيفون: دوس زرار المشاركة ⬆️ في سفاري، ثم «إضافة إلى الشاشة الرئيسية».';
  } else {
    note.textContent = 'من قائمة المتصفح ⋮ اختار «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية». ولو الخيار مش ظاهر افتح الرابط مباشرة في كروم.';
  }
}
async function installApp(){
  if(_deferredInstall){
    try{
      _deferredInstall.prompt();
      const choice = await _deferredInstall.userChoice;
      if(choice && choice.outcome === 'accepted') showToast('جارٍ تثبيت التطبيق…', true);
    }catch(e){}
    _deferredInstall = null;
    updateInstallUI();
    return;
  }
  updateInstallUI();
  showToast('اتبع الخطوات المكتوبة تحت الزرار', true);
  const note = document.getElementById('installNote');
  if(note) note.scrollIntoView({behavior:'auto', block:'center'});
}
window.addEventListener('beforeinstallprompt', (e)=>{ e.preventDefault(); _deferredInstall = e; updateInstallUI(); });
window.addEventListener('appinstalled', ()=>{ _deferredInstall = null; updateInstallUI(); showToast('تم تثبيت التطبيق ✅', true); });
// ===== INSTALL END =====

// ===== OFFLINE START (العمل بدون إنترنت) =====
// فحص حقيقي: هل ملف sw.js كامل، وهل صفحة التطبيق متخزّنة فعلًا في كاش الجهاز؟ (الـ controller لوحده مش كفاية: sw.js الفاضي بيبان كأنه شغّال)
async function offlineReadyCheck(){
  try{
    if(!navigator.serviceWorker || !('caches' in window)) return {ok:false, why:'مفيش دعم'};
    const reg = await navigator.serviceWorker.getRegistration(); if(!reg || !reg.active) return {ok:false, why:'مفيش خدمة مسجّلة'};
    { const ac = new AbortController(), tm = setTimeout(function(){ ac.abort(); }, 4000);   // لو مفيش نت (أو الواي فاي من غير إنترنت) منقدرش نفحص الملف نفسه وبنكمّل بفحص الكاش
      try{ const t = await (await fetch(new URL('sw.js', location.href).href + '?_=' + Date.now(), {cache:'no-store', signal: ac.signal})).text(); if(t.length < 500 || t.indexOf('fetch') < 0) return {ok:false, why:'sw.js فاضي'}; }catch(e){}
      finally{ clearTimeout(tm); } }
    const prefix = 'amwali-' + new URL('./', location.href).href.replace(/[^a-z0-9]+/gi, '-') + '-';
    const keys = (await caches.keys()).filter(function(k){ return k.indexOf(prefix) === 0; });
    for(const k of keys){ const c = await caches.open(k); if(await c.match('./', {ignoreSearch:true}) || await c.match('index.html', {ignoreSearch:true})) return {ok:true, why:''}; }
    return {ok:false, why:'الصفحة مش في الكاش'};
  }catch(e){ return {ok:false, why:'خطأ'}; }
}
function updateOfflineStatus(){
  const el = document.getElementById('offlineStatus');
  if(!el) return;
  const swReady = !!(navigator.serviceWorker && navigator.serviceWorker.controller);
  if(window.__IS_APK__){
    el.textContent = '✅ التطبيق مدمج في الموبايل ويشتغل بدون إنترنت. بياناتك على جهازك.';
  } else if(swReady){
    el.textContent = '⏳ بنتأكد إن التطبيق متخزّن على الجهاز للعمل بدون إنترنت…';
    offlineReadyCheck().then(function(r){
      el.textContent = r.ok ? '✅ جاهز للعمل بدون إنترنت. بياناتك محفوظة على جهازك دايمًا.'
        : '⚠️ التطبيق لسه مش متخزّن على الجهاز، فمش هيفتح بدون إنترنت. افتحه وأنت متصل بالنت مرتين وارجع شوف الرسالة دي. لو فضلت كده: ملف sw.js على GitHub فاضي أو ناقص — ارفعه تاني مع باقي الملفات (' + r.why + ').';
    });
  } else if(isEmbedded()){
    el.textContent = '⚠️ النسخة اللي بتتفتح من جوه Claude محتاجة إنترنت عشان تتفتح. للعمل بدون نت ثبّت «أموالي AtoZ» من المتصفح (نسخة التثبيت) أو تطبيق الأندرويد.';
  } else {
    el.textContent = '⏳ بنجهّز التطبيق للعمل بدون إنترنت… افتحه مرة تانية بعد ثواني وأنت متصل بالنت.';
  }
}
// لو فيه Service Worker مسجّل بس الصفحة لسه ما اتحكمش فيها، نستنى لحظة عشان الطلبات تعدّي عليه وتتخزّن
async function waitForServiceWorkerControl(){
  try{
    if(!navigator.serviceWorker || navigator.serviceWorker.controller) return;
    const reg = await navigator.serviceWorker.getRegistration();
    if(!reg) return;
    await new Promise((resolve)=>{
      const timer = setTimeout(resolve, 3000);
      navigator.serviceWorker.addEventListener('controllerchange', ()=>{ clearTimeout(timer); resolve(); }, {once:true});
    });
  }catch(e){}
}
// بيحمّل خطوط التطبيق مرة واحدة على الجهاز عشان شكله يفضل زي ما هو من غير نت
async function warmFontCache(){
  try{
    if(!navigator.onLine) return;
    if(localStorage.getItem('fonts_warm_v1') === '1') return;
    await waitForServiceWorkerControl();
    const link = document.querySelector('link[rel=stylesheet][href*="fonts.googleapis.com"]');
    if(!link) return;
    const css = await (await fetch(link.href, {mode:'cors'})).text();
    const found = css.match(/url\((https:\/\/fonts\.gstatic\.com[^)]+)\)/g) || [];
    const urls = Array.from(new Set(found.map(u => u.slice(4, -1).replace(/["']/g, ''))));
    let failed = 0;
    for(let i = 0; i < urls.length; i += 4){
      const batch = urls.slice(i, i + 4);
      const results = await Promise.all(batch.map(u => fetch(u, {mode:'cors'}).then(r => r.ok ? r.arrayBuffer() : Promise.reject(new Error('bad'))).then(()=>true).catch(()=>false)));
      failed += results.filter(ok => !ok).length;
    }
    if(urls.length && !failed) localStorage.setItem('fonts_warm_v1', '1');
  }catch(e){}
}
window.addEventListener('offline', ()=>{
  showToast(isEmbedded()
    ? '📴 مفيش إنترنت — اللي قدامك شغال، بس صفحة Claude مش هتفتح تاني بدون نت (للعمل بدون نت ثبّت نسخة التثبيت)'
    : '📴 مفيش إنترنت — التطبيق شغال وبياناتك محفوظة على جهازك', true);
});
window.addEventListener('online', ()=>{ showToast('✅ الإنترنت رجع', true); });
if(navigator.serviceWorker){ navigator.serviceWorker.addEventListener('controllerchange', updateOfflineStatus); }
// تنبيه تحديث مضمون: لو خدمة التخزين اتبدّلت بنسخة جديدة والتطبيق مفتوح (كان فيه نسخة شغّالة قبلها) نظهر رسالة
(function(){
  try{
    if(!navigator.serviceWorker) return;
    const hadCtl = !!navigator.serviceWorker.controller; let shown = false;
    navigator.serviceWorker.addEventListener('controllerchange', function(){
      if(!hadCtl || shown) return; shown = true;
      try{ reloadForUpdateWhenIdle('sw-' + Date.now()); }catch(e){ try{ showToast('🔄 نزلت نسخة جديدة من التطبيق — اقفله وافتحه تاني', true); }catch(_){} }
    });
  }catch(e){}
})();
// ===== OFFLINE END =====

// ===== LOCK RECOVERY START (تلميح بدون نت + نسيت النقش) =====
let _lockFails = 0;
function updateLockOfflineHint(){
  const hint = document.getElementById('lockOfflineHint');
  const screen = document.getElementById('lockScreen');
  if(!hint || !screen) return;
  hint.textContent = isEmbedded()
    ? '📴 مفيش إنترنت — صفحة Claude محتاجة نت عشان تتفتح. للعمل بدون نت استخدم نسخة التثبيت.'
    : '📴 مفيش إنترنت — القفل شغال من الجهاز نفسه';
  hint.style.display = (screen.style.display === 'flex' && navigator.onLine === false) ? 'block' : 'none';
}
function noteLockFail(){
  _lockFails++;
  if(_lockFails >= 3){
    const btn = document.getElementById('lockForgotBtn');
    if(btn) btn.style.display = 'inline-block';
  }
}
function noteLockSuccess(){ _lockFails = 0; }
function toggleLockForgot(){
  const panel = document.getElementById('lockForgotPanel');
  if(!panel) return;
  const open = panel.style.display === 'none';
  panel.style.display = open ? 'block' : 'none';
  const restore = document.getElementById('lockRestoreBtn');
  if(restore) restore.style.display = SYNC_ENABLED ? 'block' : 'none';
}
// استرجاع إعداد القفل من حسابك بالقوة (بيحتاج إنترنت)
async function lockRestoreFromAccount(){
  const remote = await fetchRemoteLock();
  if(remote === undefined){ showLockError('مش قادر أوصل لحسابك دلوقتي — محتاج إنترنت'); return; }
  if(remote === null || !remote.enabled){ showLockError('مفيش قفل متسجّل في حسابك'); return; }
  applyRemoteLock(remote);
  _lockFails = 0;
  showToast('اتسترجع القفل من حسابك — استخدم النقش/الباسورد المسجّل في الحساب', true);
  showLockGate();
}
// استرجاع بالإيميل: الدخول بحساب السحابة (إيميل + كلمة مرور) = إثبات إنك صاحب الحساب، فبيتفتح القفل من غير ما يتمسح حاجة
function toggleLockEmail(){
  const b = document.getElementById('lockEmailBox'); if(!b) return;
  b.style.display = b.style.display === 'none' ? 'block' : 'none';
}
async function lockEmailRecover(){
  const prefix = 'lock', {email, password} = cloudCreds(prefix);
  if(!email){ cloudSetMsg(prefix, 'اكتب الإيميل'); return; }
  if(!password){ cloudSetMsg(prefix, 'اكتب كلمة مرور الحساب'); return; }
  if(!navigator.onLine){ cloudSetMsg(prefix, 'محتاج إنترنت عشان نتأكد من الحساب'); return; }
  cloudSetMsg(prefix, 'ثواني…', true);
  let sdk;
  try{ sdk = await cloudLoadSdk(); }
  catch(e){ cloudSetMsg(prefix, 'مش قادر أحمّل خدمة الحساب. افتح التطبيق من رابطه الأصلي (GitHub) وإنت متصل بالنت وجرّب تاني.'); return; }
  try{
    // لازم الحساب يكون هو المربوط بالجهاز ده (اللي سجّلت بيه دخول قبل كده) — مش أي حساب تاني
    let u = cloud.auth.currentUser || cloud.user;
    if(!u){
      u = await new Promise(function(res){
        let done = false, un = null;
        const fin = function(x){ if(done) return; done = true; try{ if(un) un(); }catch(e){} res(x || null); };
        un = sdk.authM.onAuthStateChanged(cloud.auth, fin);
        if(done){ try{ un(); }catch(e){} }
        setTimeout(function(){ fin(null); }, 8000);
      });
    }
    if(!u){ cloudSetMsg(prefix, 'الجهاز ده مش مربوط بحساب (ما سجّلتش دخول عليه قبل كده). استخدم «إعادة ضبط التطبيق» وبعدها سجّل دخول عشان بياناتك ترجع.'); return; }
    if(String(u.email || '').toLowerCase() !== email.toLowerCase()){ cloudSetMsg(prefix, 'الإيميل ده مش هو الحساب المربوط بالجهاز ده'); return; }
    await cloudTimeout(sdk.authM.reauthenticateWithCredential(u, sdk.authM.EmailAuthProvider.credential(email, password)), 20000);
  }catch(e){ cloudSetMsg(prefix, cloudErrorMessage(e)); return; }
  document.getElementById('lockPassword').value = '';
  cloudSetMsg(prefix, '');
  lockConfig = {enabled:false, method:null, passwordHash:null, patternHash:null, backupHash:null};
  try{ await saveLockConfig(); }catch(e){}
  _lockFails = 0;
  showToast('اتأكدنا من حسابك ✅ القفل اتفتح — اعمل قفل جديد من الإعدادات', true);
  startApp();
}
// إعادة ضبط كاملة (ضغطتين للتأكيد): بتمسح بيانات الجهاز وتقفل القفل
let _lockResetArmedAt = 0;
async function lockResetApp(){
  const btn = document.getElementById('lockResetBtn');
  const now = Date.now();
  if(now - _lockResetArmedAt > 6000){
    _lockResetArmedAt = now;
    if(btn) btn.textContent = '⚠️ اضغط تاني للتأكيد — هيتمسح اللي على الجهاز ده';
    return;
  }
  ['budget_data_v1','budget_settings_v1','budget_current_year','budget_backup_cfg_v1','budget_backups_local_v1','budget_short_links_v1','fonts_warm_v1','budget_data_updated_at','budget_cloud_synced_at','budget_cloud_cfg_v1','budget_cloud_skip_login']
    .forEach(k=>{ try{ localStorage.removeItem(k); }catch(e){} });
  try{ indexedDB.deleteDatabase('amwali_safe'); }catch(e){}
  try{ indexedDB.deleteDatabase('firebaseLocalStorageDb'); }catch(e){} // يطلّع حساب السحابة كمان
  lockConfig = {enabled:false, method:null, passwordHash:null, patternHash:null, backupHash:null};
  try{ await saveLockConfig(); }catch(e){} // بيرفع "القفل مقفول" لحسابك كمان عشان ما يرجعش لوحده
  location.reload();
}
window.addEventListener('online', updateLockOfflineHint);
window.addEventListener('offline', updateLockOfflineHint);
// ===== LOCK RECOVERY END =====

// ===== TRANSFER START (نقل البيانات بين النسخ بكود) + UPDATE =====
const TRANSFER_PREFIX = 'MSRB1';
function bytesToB64(bytes){
  let bin = '';
  const CH = 0x8000;
  for(let i = 0; i < bytes.length; i += CH) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + CH));
  return btoa(bin);
}
function b64ToBytes(b64){
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for(let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
async function pipeBytes(stream, bytes){
  const w = stream.writable.getWriter();
  w.write(bytes); w.close();
  return new Uint8Array(await new Response(stream.readable).arrayBuffer());
}
// الكود = MSRB1 + (1 مضغوط | 0 عادي) + . + بصمة + . + البيانات base64
async function encodeTransferCode(opts){
  const pl = {app:'masrofati-b', v:1, exportedAt:new Date().toISOString(), data};
  /* 8444: إعدادات الذكاء الاصطناعي (الأسماء والمفاتيح) بتتبعت مع مزامنة السحابة بس */
  if(opts && opts.ai){ try{ const a = typeof window.__aiCfgGet === 'function' ? window.__aiCfgGet() : null; if(a) pl.ai = a; }catch(e){} }
  const payload = JSON.stringify(pl);
  const raw = new TextEncoder().encode(payload);
  let mode = '0', body = raw;
  if(typeof CompressionStream === 'function'){
    try{ body = await pipeBytes(new CompressionStream('gzip'), raw); mode = '1'; }catch(e){ body = raw; mode = '0'; }
  }
  const b64 = bytesToB64(body);
  return await privWrapExport(TRANSFER_PREFIX + mode + '.' + simpleHash(b64) + '.' + b64);
}
// بيقبل الكود حتى لو اتلصق جوه رسالة أو اتقسّم على سطور أو فيه كلام زيادة في الآخر
async function decodeTransferCode(text){
  text = await privUnwrap(text);
  const flat = String(text || '').replace(/\s+/g, '');
  const at = flat.indexOf(TRANSFER_PREFIX);
  if(at === -1) return {error:'ده مش كود نقل بيانات صحيح'};
  const m = flat.slice(at).match(/^MSRB1([01])\.([0-9a-z]+)\.([A-Za-z0-9+\/=]+)/);
  if(!m) return {error:'ده مش كود نقل بيانات صحيح'};
  const mode = m[1], hash = m[2];
  let b64 = m[3], good = null;
  for(let cut = 0; cut <= 64 && b64.length - cut > 0; cut++){
    const cand = b64.slice(0, b64.length - cut);
    if(simpleHash(cand) === hash){ good = cand; break; }
  }
  if(good === null) return {error:'الكود ناقص أو اتقطع — انسخه كله تاني'};
  try{
    let bytes = b64ToBytes(good);
    if(mode === '1'){
      if(typeof DecompressionStream !== 'function') return {error:'متصفحك ما بيدعمش فك الضغط — جرّب من كروم حديث'};
      bytes = await pipeBytes(new DecompressionStream('gzip'), bytes);
    }
    const obj = JSON.parse(new TextDecoder().decode(bytes));
    if(!obj || typeof obj.data !== 'object' || obj.data === null) return {error:'الكود مفيهوش بيانات'};
    const years = Object.keys(obj.data).filter(k => !isNaN(Number(k))).sort();
    return {ok:true, data:obj.data, ai:(obj.ai && typeof obj.ai === 'object') ? obj.ai : null, exportedAt:obj.exportedAt, entries:countExpensesInData(obj.data), years};
  }catch(e){
    return {error:'مش قادر أقرأ الكود ده'};
  }
}
async function transferCopy(){
  const code = await encodeTransferCode();
  const n = countExpensesInData(data);
  let copied = false;
  try{ await navigator.clipboard.writeText(code); copied = true; }catch(e){}
  const area = document.getElementById('transferOut');
  const note = document.getElementById('transferOutNote');
  area.value = code;
  area.style.display = 'block';
  if(copied){
    note.textContent = 'تم النسخ ✅ (' + toArabicDigits(n) + ' مصروف). افتح النسخة التانية، وادوس «حط بيانات من كود» والصق.';
    showToast('تم نسخ بياناتك ✅', true);
  } else {
    note.textContent = 'ما قدرتش أنسخ تلقائي. دوس على الكود اللي فوق ضغطة مطوّلة واختار «تحديد الكل» ثم «نسخ».';
    area.focus(); area.select();
  }
}
function toggleTransferIn(){
  const panel = document.getElementById('transferInPanel');
  const open = panel.style.display === 'none';
  panel.style.display = open ? 'block' : 'none';
  if(open) setTimeout(()=>{ const t = document.getElementById('transferIn'); if(t) t.focus(); }, 60);
}
let _transferPending = null;
let _transferTimer = null;
function transferPreviewSoon(){
  clearTimeout(_transferTimer);
  _transferTimer = setTimeout(transferPreview, 350);
}
async function transferPaste(){
  try{
    const txt = await navigator.clipboard.readText();
    document.getElementById('transferIn').value = txt;
    await transferPreview();
  }catch(e){
    showToast('المتصفح منع اللصق التلقائي — دوس ضغطة مطوّلة في الخانة واختار «لصق»', false);
  }
}
async function transferPreview(){
  const box = document.getElementById('transferPreview');
  const btn = document.getElementById('transferApplyBtn');
  _transferPending = null;
  btn.style.display = 'none';
  const text = document.getElementById('transferIn').value;
  if(!text.trim()){ box.textContent = ''; return; }
  const res = await decodeTransferCode(text);
  if(!res.ok){ box.textContent = '⚠️ ' + res.error; return; }
  _transferPending = res;
  const mine = countExpensesInData(data);
  box.innerHTML = '✅ الكود سليم: <b>' + toArabicDigits(res.entries) + ' مصروف</b>'
    + (res.years.length ? ' — سنين: ' + res.years.map(toArabicDigits).join('، ') : '')
    + (res.exportedAt ? '<br>اتنسخ: ' + formatBackupTime(Date.parse(res.exportedAt)) : '')
    + '<br>اللي عندك دلوقتي: ' + toArabicDigits(mine) + ' مصروف'
    + (mine > 0 ? ' (هنحفظ نسخة أمان منه قبل الاستبدال)' : '');
  btn.style.display = 'block';
}
function transferApply(){
  const res = _transferPending;
  if(!res) return;
  openConfirm(
    'استبدال بياناتك',
    'هيتم استبدال بياناتك الحالية (' + toArabicDigits(countExpensesInData(data)) + ' مصروف) ببيانات الكود (' + toArabicDigits(res.entries) + ' مصروف). هنحفظ نسخة أمان من بياناتك الحالية الأول.',
    async ()=>{
      await runBackup({auto:false, force:true});
      applyImportedData(res.data);
      _transferPending = null;
      document.getElementById('transferIn').value = '';
      document.getElementById('transferPreview').textContent = '';
      document.getElementById('transferApplyBtn').style.display = 'none';
      showToast('تم نقل البيانات ✅', true);
      renderBackupPage();
    },
    'استبدال'
  );
}

// ---- النسخة والتحديث (للتطبيق المثبّت من موقع) ----
const APP_VERSION = (document.querySelector('meta[name="app-version"]') || {}).content || 'dev';
let _latestVersion = null;
function isInstalledWebApp(){
  try{ return !isEmbedded() && !window.__IS_APK__ && /^https?:/.test(location.protocol) && ('caches' in window); }catch(e){ return false; }
}
function updateVersionUI(){
  const line = document.getElementById('appVersionLine');
  const btn = document.getElementById('updateAppBtn');
  if(!line) return;
  if(APP_VERSION === 'claude'){
    line.textContent = 'النسخة: نسخة Claude (بتتحدّث لوحدها)';
  } else {
    line.textContent = 'النسخة: ' + APP_VERSION + (_latestVersion && _latestVersion !== APP_VERSION ? ' — 🔄 فيه نسخة أحدث (' + _latestVersion + ')' : '');
  }
  if(btn) btn.style.display = isInstalledWebApp() ? 'block' : 'none';
}
async function fetchLatestShell(){
  const url = new URL('./', location.href).href;
  const res = await fetch(url + '?_=' + Date.now(), {cache:'no-store'});
  const html = await res.text();
  if(!res.ok || html.indexOf('id="appRoot"') === -1) return null;
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const meta = doc.querySelector('meta[name="app-version"]');
  return {url, html, version: meta ? meta.content : null};
}
async function checkForNewVersion(){
  if(!isInstalledWebApp() || !navigator.onLine) return;
  try{
    const r = await fetchLatestShell();
    if(r && r.version && r.version !== APP_VERSION){
      _latestVersion = r.version;
      updateVersionUI();
      autoApplyUpdate(r);   // 8319: بيتحدّث لوحده من غير ما تروح الإعدادات
    }
  }catch(e){}
}
/* 8319: تحديث تلقائي — لما نلاقي نسخة أحدث بنحدّث الكاش وبنعيد تشغيل التطبيق لوحده في وقت آمن (مفيش نافذة مفتوحة ولا كتابة جارية، أو لما التطبيق يتخبّى) */
function updateIdleOk(){
  try{
    if(document.visibilityState === 'hidden') return true;
    if(document.querySelector('.modal-overlay.open')) return false;
    const a = document.activeElement; if(a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return false;
    return true;
  }catch(e){ return true; }
}
function reloadForUpdateWhenIdle(ver){
  try{ if(sessionStorage.getItem('amwali_auto_upd') === ver) return; }catch(e){}   // مرة واحدة لكل نسخة (يمنع التكرار لو الكاش ما اتبدّلش)
  const go = function(){
    if(!updateIdleOk()) return false;
    try{ sessionStorage.setItem('amwali_auto_upd', ver); }catch(e){}
    try{ showToast('🔄 بنحدّث التطبيق للنسخة الأحدث…', true); }catch(e){}
    setTimeout(function(){ location.reload(); }, 700);
    return true;
  };
  if(go()) return;
  const t = setInterval(function(){ if(go()) clearInterval(t); }, 4000);
}
async function autoApplyUpdate(r){
  try{
    const keys = await caches.keys();
    const pre = 'amwali-' + new URL('./', location.href).href.replace(/[^a-z0-9]+/gi, '-') + '-';
    for(const k of keys){
      if(k.indexOf(pre) === 0){ const c = await caches.open(k); await c.put(r.url, new Response(r.html, {status:200, headers:{'content-type':'text/html; charset=utf-8'}})); }
    }
    reloadForUpdateWhenIdle(r.version);
  }catch(e){}
}
async function updateAppNow(){
  if(!navigator.onLine){ showToast('محتاج إنترنت عشان التطبيق يتحدّث', false); return; }
  const btn = document.getElementById('updateAppBtn');
  if(btn){ btn.disabled = true; btn.textContent = 'جارٍ التحديث…'; }
  try{
    const r = await fetchLatestShell();
    if(!r) throw new Error('bad');
    const keys = await caches.keys();
    for(const k of keys){
      if(k.indexOf('amwali-' + new URL('./', location.href).href.replace(/[^a-z0-9]+/gi, '-') + '-') === 0){
        const c = await caches.open(k);
        await c.put(r.url, new Response(r.html, {status:200, headers:{'content-type':'text/html; charset=utf-8'}}));
      }
    }
    if(r.version && r.version !== APP_VERSION){
      showToast('اتحمّلت النسخة الأحدث — بنعيد التشغيل…', true);
      setTimeout(()=> location.reload(), 900);
    } else {
      showToast('أنت على آخر نسخة ✅', true);
    }
  }catch(e){
    showToast('تعذّر التحديث دلوقتي، جرّب تاني', false);
  }
  if(btn){ btn.disabled = false; btn.textContent = '🔄 تحديث التطبيق الآن'; }
}
// ===== TRANSFER END =====

// ===== BRIDGE START (Claude ← → النسخة المثبّتة بضغطة واحدة) =====
const INSTALLED_APP_DEFAULT = 'https://eslamapdalazem121-sys.github.io/masrofati/';
function getInstalledAppUrl(){
  try{ return localStorage.getItem('budget_installed_url') || INSTALLED_APP_DEFAULT; }catch(e){ return INSTALLED_APP_DEFAULT; }
}
function saveInstalledAppUrl(){
  const input = document.getElementById('installedUrlInput');
  if(!input) return;
  const v = input.value.trim();
  if(v && !/^https:\/\/\S+$/i.test(v)){ showToast('الرابط لازم يبدأ بـ https://', false); input.value = getInstalledAppUrl(); return; }
  try{ if(v) localStorage.setItem('budget_installed_url', v); else localStorage.removeItem('budget_installed_url'); }catch(e){}
  showToast('اتحفظ رابط النسخة المثبّتة', true);
}
// يبعت بياناتك جوه رابط (بعد علامة #) فالنسخة المثبّتة تقراه وتسألك تستبدل
async function sendToInstalledApp(){
  const code = await encodeTransferCode();
  const base = getInstalledAppUrl().split('#')[0];
  const url = base + '#import=' + encodeURIComponent(code);
  let w = null;
  try{ w = window.open(url, '_blank'); }catch(e){ w = null; }
  if(w) return;
  // المتصفح منع فتح النافذة: ننسخ الرابط الكامل وتفتحه إنت
  let copied = false;
  try{ await navigator.clipboard.writeText(url); copied = true; }catch(e){}
  const area = document.getElementById('transferOut');
  const note = document.getElementById('transferOutNote');
  if(area){ area.value = url; area.style.display = 'block'; }
  if(note) note.textContent = copied
    ? 'ما قدرتش أفتح النسخة المثبّتة من هنا، فنسخت الرابط. الصقه في شريط عنوان كروم واضغط Go.'
    : 'ما قدرتش أفتحها من هنا. انسخ الرابط اللي فوق (ضغطة مطوّلة ← تحديد الكل ← نسخ) والصقه في شريط عنوان كروم.';
}
// في النسخة المثبّتة: لو الصفحة اتفتحت برابط فيه #import=... نعرض معاينة ونسأل
async function checkImportFromLink(){
  const m = (location.hash || '').match(/^#import=(.+)$/);
  if(!m) return;
  let code = m[1];
  try{ code = decodeURIComponent(code); }catch(e){}
  try{ history.replaceState(null, '', location.pathname + location.search); }catch(e){}
  const res = await decodeTransferCode(code);
  if(!res.ok){ showToast('البيانات اللي جاية من الرابط مش سليمة: ' + res.error, false); return; }
  const mine = countExpensesInData(data);
  openConfirm(
    'وصلتك بيانات من نسخة Claude',
    'الرابط فيه ' + toArabicDigits(res.entries) + ' مصروف. هيتم استبدال بياناتك الحالية (' + toArabicDigits(mine) + ' مصروف) بيها، وهنحفظ نسخة أمان الأول. تكمل؟',
    async ()=>{
      await runBackup({auto:false, force:true});
      applyImportedData(res.data);
      showToast('اتنقلت بياناتك من Claude ✅', true);
    },
    'استبدال'
  );
}
// ===== BRIDGE END =====

// ===== CLOUD START (حساب بالإيميل + مزامنة سحابية عبر Firebase) =====
// التطبيق بيشتغل أوفلاين دايمًا من الجهاز؛ السحابة طبقة إضافية بتتحمّل لما يكون فيه نت.
const FIREBASE_CONFIG = {"apiKey": "AIzaSyDl0dVhveN-6H3umRNcTtQ4PJDTa53Fa_w", "authDomain": "masrofati-fcc92.firebaseapp.com", "projectId": "masrofati-fcc92", "storageBucket": "masrofati-fcc92.firebasestorage.app", "messagingSenderId": "737593709536", "appId": "1:737593709536:web:d7d3b0e20bb21351a6d185"};
const FB_BASE = 'https://www.gstatic.com/firebasejs/10.12.0/';
const CLOUD_KEYS = {updated:'budget_data_updated_at', synced:'budget_cloud_synced_at', skip:'budget_cloud_skip_login', lastOk:'budget_cloud_last_ok'};
const cloud = {sdk:null, app:null, auth:null, user:null, authKnown:false, loading:null, pollTimer:null, pushTimer:null,
               retryTimer:null, retryN:0, initTries:0, willRetry:false,
               applying:false, busy:false, again:false, pendingChoice:null, lastError:'', lastDetail:''};
function cloudNum(k){ try{ return Number(localStorage.getItem(k)) || 0; }catch(e){ return 0; } }
function cloudSetKey(k, v){ try{ localStorage.setItem(k, String(v)); }catch(e){} }
function cloudTimeout(p, ms, label){
  return Promise.race([p, new Promise((_, rej)=> setTimeout(()=> rej(Object.assign(new Error(label || 'timeout'), {code:'app/timeout'})), ms))]);
}
function hasUserData(){
  let n = 0;
  Object.keys(data || {}).forEach(y=>{
    const yr = data[y];
    if(!yr || typeof yr !== 'object') return;
    Object.keys(yr).forEach(m=>{
      const mon = yr[m];
      if(!mon || typeof mon !== 'object') return;
      if(Number(mon.income) > 0) n++;
      if((mon.incomeSources || []).length) n++;
      if((mon.groups || []).length) n++;
    });
  });
  return n > 0;
}
function cloudErrorMessage(e){
  const code = (e && e.code) || '';
  const map = {
    'auth/invalid-email':'الإيميل مش مكتوب صح',
    'auth/missing-email':'اكتب الإيميل',
    'auth/missing-password':'اكتب كلمة المرور',
    'auth/weak-password':'كلمة المرور ضعيفة — لازم 6 حروف أو أرقام على الأقل',
    'auth/email-already-in-use':'الإيميل ده مسجّل قبل كده — ادوس «دخول»',
    'auth/invalid-credential':'الإيميل أو كلمة المرور غلط',
    'auth/wrong-password':'كلمة المرور غلط',
    'auth/user-not-found':'مفيش حساب بالإيميل ده — ادوس «حساب جديد»',
    'auth/too-many-requests':'محاولات كتير — استنى شوية وجرّب تاني',
    'auth/user-disabled':'الحساب ده متوقّف',
    'auth/network-request-failed':'مش قادر أوصل للإنترنت دلوقتي',
    'auth/operation-not-allowed':'تسجيل الدخول بالإيميل مش مفعّل في Firebase (Authentication ← Sign-in method ← Email/Password)',
    'auth/unauthorized-domain':'دومين الموقع مش مضاف في Firebase (Authentication ← Settings ← Authorized domains)',
    'permission-denied':'قواعد الأمان في Firestore مش مسموحة — راجع خطوة الـ Rules',
    'unavailable':'مش قادر أوصل للسحابة دلوقتي',
    'app/network':'مش قادر أوصل للسحابة دلوقتي',
    'server':'خدمة جوجل مشغولة دلوقتي',
    'quota':'السحابة مشغولة دلوقتي أو الحصة اليومية خلصت',
    'unauthenticated':'جلسة الحساب انتهت — سجّل خروج من الإعدادات وادخل تاني',
    'not-found':'قاعدة بيانات Firestore لسه ما اتعملتش (Build ← Firestore Database ← Create database)',
    'failed-precondition':'قاعدة بيانات Firestore لسه ما اتعملتش (Build ← Firestore Database ← Create database)',
    'api-disabled':'خدمة Firestore مش مفعّلة في مشروع Firebase (Build ← Firestore Database ← Create database)',
    'app/too-big':'بياناتك أكبر من الحد المسموح في السحابة',
    'app/bad-remote':'النسخة اللي في السحابة مش قابلة للقراءة',
    'app/timeout':'النت بطيء دلوقتي'
  };
  return map[code] || (code ? ('مشكلة في السحابة (' + code + ')') : 'حصلت مشكلة، جرّب تاني');
}
// الأخطاء اللي بتتحل لوحدها بإعادة المحاولة (نت/سيرفر)، عكس قواعد الأمان وقاعدة البيانات اللي لازم تتصلح من Firebase
function cloudIsTransient(e){
  const c = (e && e.code) || '';
  return c === 'app/network' || c === 'app/timeout' || c === 'server' || c === 'quota' || c === 'unavailable' || c === 'auth/network-request-failed';
}
function cloudErrorDetail(e){
  const c = (e && e.code) || '';
  return c ? (c + (e.status ? ' · ' + e.status : '')) : '';
}

// ---- تحميل مكتبة Firebase عند الحاجة (من غير ما نعطّل التطبيق لو مفيش نت) ----
function cloudLoadSdk(){
  if(cloud.sdk) return Promise.resolve(cloud.sdk);
  if(cloud.loading) return cloud.loading;
  cloud.loading = (async ()=>{
    // من مكتبة Firebase بنحمّل الحساب (Auth) بس. قراءة وكتابة البيانات بتتم بطلبات HTTPS عادية (REST)،
    // لأن اتصال Firestore المفتوح (WebChannel) بيتقطع على شبكات كتير ويطلّع «مفيش اتصال بالسحابة» والنت شغال.
    const [appM, authM] = await cloudTimeout(Promise.all([
      import(FB_BASE + 'firebase-app.js'),
      import(FB_BASE + 'firebase-auth.js')
    ]), 45000, 'sdk-timeout');
    const app = appM.initializeApp(FIREBASE_CONFIG);
    cloud.app = app;
    cloud.auth = authM.getAuth(app);
    cloud.sdk = {appM, authM};
    return cloud.sdk;
  })();
  cloud.loading.then(()=>{ cloud.loading = null; }, ()=>{ cloud.loading = null; });
  return cloud.loading;
}

// ---- قراءة وكتابة مستند المزامنة بطلبات HTTPS عادية (REST) بدل اتصال Firestore المفتوح ----
const FS_DB = 'projects/' + FIREBASE_CONFIG.projectId + '/databases/(default)';
const FS_DOCS = 'https://firestore.googleapis.com/v1/' + FS_DB + '/documents/';
function cloudDocUrl(){ return FS_DOCS + 'users/' + encodeURIComponent(cloud.user.uid) + '/data/' + avCloud('main'); }
function cloudHttpError(status, text){
  let j = null; try{ j = JSON.parse(text); }catch(e){}
  const er = (j && j.error) || (Array.isArray(j) && j[0] && j[0].error) || {};
  const msg = String(er.message || '');
  let code = 'http-' + status;
  if(status === 404) code = /^Document\b/i.test(msg) ? 'doc-missing' : 'not-found';
  else if(status === 403) code = /has not been used|is disabled|SERVICE_DISABLED/i.test(text) ? 'api-disabled' : 'permission-denied';
  else if(status === 401) code = 'unauthenticated';
  else if(status === 429) code = 'quota';
  else if(status >= 500) code = 'server';
  else if(status === 413 || (status === 400 && /too large|exceeds the maximum/i.test(msg))) code = 'app/too-big';
  return Object.assign(new Error(msg || ('HTTP ' + status)), {code, status});
}
async function cloudRequest(method, url, body, ms){
  const user = cloud.user;
  if(!user) throw Object.assign(new Error('no-user'), {code:'app/no-user'});
  let token = await cloudTimeout(user.getIdToken(), 20000);
  for(let attempt = 0; attempt < 2; attempt++){
    const ctl = (typeof AbortController === 'function') ? new AbortController() : null;
    const timer = setTimeout(()=>{ try{ if(ctl) ctl.abort(); }catch(e){} }, ms);
    let status = 0, text = '';
    try{
      const res = await fetch(url, {
        method, cache:'no-store',
        headers: body ? {'Authorization':'Bearer ' + token, 'Content-Type':'application/json'} : {'Authorization':'Bearer ' + token},
        body: body ? JSON.stringify(body) : undefined,
        signal: ctl ? ctl.signal : undefined
      });
      status = res.status;
      text = await res.text();
    }catch(e){
      throw Object.assign(new Error('network'), {code: (ctl && ctl.signal.aborted) ? 'app/timeout' : 'app/network'});
    }finally{ clearTimeout(timer); }
    if(status === 401 && attempt === 0){ token = await cloudTimeout(user.getIdToken(true), 20000); continue; }
    if(status < 200 || status >= 300) throw cloudHttpError(status, text);
    try{ return text ? JSON.parse(text) : {}; }catch(e){ throw Object.assign(new Error('bad-json'), {code:'server'}); }
  }
}
function cloudParseDoc(doc){
  const f = (doc && doc.fields) || {};
  const n = v => v ? (Number(v.integerValue !== undefined ? v.integerValue : v.doubleValue) || 0) : 0;
  return {blob: (f.blob && f.blob.stringValue) || '', updatedAt: n(f.updatedAt), device: (f.device && f.device.stringValue) || ''};
}
// بيرجّع null لو المستند لسه ما اتعملش. maskOnly = قراءة وقت التحديث بس (طلب صغير جدًا للفحص الدوري).
async function cloudGetDoc(maskOnly){
  try{
    const doc = await cloudRequest('GET', cloudDocUrl() + (maskOnly ? '?mask.fieldPaths=updatedAt' : ''), null, maskOnly ? 15000 : 60000);
    return cloudParseDoc(doc);
  }catch(e){
    if(e && e.code === 'doc-missing') return null;
    throw e;
  }
}
function cloudStatusText(withDetail){
  if(!cloud.user) return '☁️ مش مسجّل دخول — من الإعدادات تقدر تتزامن';
  if(!navigator.onLine) return '☁️ مفيش نت — تعديلاتك محفوظة وهتتزامن لما النت يرجع';
  if(cloud.lastError){
    return '⚠️ ' + cloud.lastError + (cloud.willRetry ? ' — بحاول تاني لوحدي، وبياناتك محفوظة على الجهاز' : '') +
           (withDetail && cloud.lastDetail ? ' (' + cloud.lastDetail + ')' : '');
  }
  return '☁️ متزامن ✅';
}
function cloudSetStatus(text, ok){
  if(typeof setSyncStatus === 'function') setSyncStatus(text || cloudStatusText(), !!ok);
}

// ---- استبدال بيانات الجهاز ببيانات السحابة من غير ما تطلعك من الصفحة اللي فيها ----
function cloudReplaceData(newData){
  cloud.applying = true;
  try{
    data = newData;
    ensureAllYears();
    if(!data[currentYear]){
      const ys = Object.keys(data).map(Number).filter(n=> !isNaN(n));
      if(ys.length) setCurrentYear(Math.max(...ys));
    }
    try{ localStorage.setItem('budget_data_v1', JSON.stringify(data)); }catch(e){}
  try{ window.msrVaultPut(); }catch(e){}
    renderMonths();
    if(currentMonth !== null) renderDetail();
  } finally { cloud.applying = false; }
}
async function cloudApplyRemote(remote){
  const res = await decodeTransferCode(remote.blob);
  if(!res.ok) throw Object.assign(new Error('bad-remote'), {code:'app/bad-remote'});
  /* 8565: الحساب الفاضي عمره ما يمسح بيانات الجهاز: نرفع بيانات الجهاز مكانه */
  if(!countExpensesInData(res.data) && countExpensesInData(data)){
    cloudSetKey(CLOUD_KEYS.updated, Date.now()); await cloudPush(); return;
  }
  if(hasUserData()) await runBackup({auto:false, force:true}); // نسخة أمان من اللي على الجهاز قبل الاستبدال
  cloudReplaceData(res.data);
  const t = Number(remote.updatedAt) || Date.now();
  cloudSetKey(CLOUD_KEYS.updated, t);
  cloudSetKey(CLOUD_KEYS.synced, t);
  /* 8444: إعدادات الذكاء الاصطناعي من الحساب (لو أحدث من اللي على الجهاز) */
  try{ if(res.ai && typeof window.__aiCfgSet === 'function'){ if(window.__aiCfgSet(res.ai) === 'local-newer'){ setTimeout(()=>{ try{ window.__onDataSaved(); }catch(e){} }, 300); } } }catch(e){}
}
async function cloudPush(){
  // نقرا وقت التعديل قبل ما نجهّز البيانات: لو اتعدّل حاجة أثناء الرفع، يفضل «التعديل أحدث من المرفوع» وتترفع في اللفة الجاية
  let t = cloudNum(CLOUD_KEYS.updated);
  if(!t){ t = Date.now(); cloudSetKey(CLOUD_KEYS.updated, t); }
  const blob = await encodeTransferCode({ai:true});
  if(blob.length > 900000) throw Object.assign(new Error('too-big'), {code:'app/too-big'});
  // نداء commit (POST) هو نفسه اللي مكتبة Firebase بتستخدمه؛ من غير updateMask ولا شرط = استبدال/إنشاء المستند كله (زي setDoc)
  const body = {writes:[{update:{
    name: FS_DB + '/documents/users/' + cloud.user.uid + '/data/' + avCloud('main'),
    fields:{
      blob:{stringValue:blob},
      updatedAt:{integerValue:String(t)},
      device:{stringValue:cloudDeviceLabel()},
      schema:{integerValue:'1'}
    }
  }}]};
  await cloudRequest('POST', 'https://firestore.googleapis.com/v1/' + FS_DB + '/documents:commit', body, 60000);
  cloudSetKey(CLOUD_KEYS.synced, t);
}
function cloudDeviceLabel(){
  const ua = navigator.userAgent || '';
  return /Android/i.test(ua) ? 'android' : /iPhone|iPad/i.test(ua) ? 'ios' : /Windows|Macintosh|Linux/i.test(ua) ? 'computer' : 'other';
}

// ---- أول مرة: فيه بيانات على الجهاز وفي الحساب — المستخدم يختار ----
function cloudAskFirstChoice(remote, conflict){
  cloud.pendingChoice = remote;
  const remoteRes = remote.__decoded;
  const mine = countExpensesInData(data);
  const theirs = remoteRes ? remoteRes.entries : '?';
  openConfirm(
    conflict ? 'البيانات اتغيّرت على جهازين' : 'فيه بيانات في حسابك',
    (conflict ? 'اتعدّلت بيانات على الجهاز ده وكمان على جهاز تاني قبل ما يتزامنوا. ' : '') + 'عندك بيانات على الجهاز ده (' + toArabicDigits(mine) + ' مصروف) وبيانات تانية محفوظة في حسابك (' + toArabicDigits(theirs) + ' مصروف). تستخدم أنهي واحدة؟ (الاتنين بيتحفظ منهم نسخة أمان)',
    async ()=>{ // استخدم اللي في الحساب
      cloud.pendingChoice = null;
      try{ await cloudApplyRemote(remote); cloudSetStatus(null, true); showToast('اتحمّلت بيانات حسابك ✅', true); }
      catch(e){ cloud.lastError = cloudErrorMessage(e); cloudSetStatus(null, false); }
      updateCloudUI();
    },
    'استخدم اللي في الحساب',
    'ارفع اللي على جهازي',
    async ()=>{ // ارفع اللي على الجهاز مكان اللي في الحساب
      cloud.pendingChoice = null;
      try{ cloudSetKey(CLOUD_KEYS.updated, Date.now()); await cloudPush(); cloudSetStatus(null, true); showToast('اترفعت بيانات جهازك للحساب ✅', true); }
      catch(e){ cloud.lastError = cloudErrorMessage(e); cloudSetStatus(null, false); }
      updateCloudUI();
    }
  );
  const _rb = document.getElementById('confirmReviewBtn'); if(_rb) _rb.style.display = remoteRes ? 'block' : 'none';
}

// 8376: مراجعة المصروفات المختلفة بين الجهاز والحساب قبل الاختيار
function syncCollectExpenses(d){
  const out = {};
  Object.keys(d||{}).forEach(y=>{
    const yr = d[y]; if(!yr || typeof yr !== 'object') return;
    Object.keys(yr).forEach(m=>{
      const mon = yr[m]; if(!mon || !mon.groups) return;
      (function walk(nodes, path){
        (nodes||[]).forEach(x=>{
          if(!x) return;
          if(x.type === 'group') walk(x.children, path.concat(x.name || ''));
          else {
            const key = x.id || (y + '|' + m + '|' + path.join('/') + '|' + x.name + '|' + x.amount);
            out[key] = {name: x.name || '', amount: Number(x.amount) || 0, counted: x.counted !== false, date: x.date, y: Number(y), m: Number(m), grp: path.join(' › ')};
          }
        });
      })(mon.groups, []);
    });
  });
  return out;
}
function cloudReviewDiff(){
  const remote = cloud.pendingChoice;
  const rd = remote && remote.__decoded && remote.__decoded.data;
  if(!rd){ showToast('مش قادر أقرأ بيانات الحساب', false); return; }
  const L = syncCollectExpenses(data), R = syncCollectExpenses(rd);
  const onlyL = [], onlyR = [], changed = [];
  Object.keys(L).forEach(k=>{
    if(!R[k]) onlyL.push(L[k]);
    else if(L[k].name !== R[k].name || L[k].amount !== R[k].amount || L[k].counted !== R[k].counted) changed.push({l:L[k], r:R[k]});
  });
  Object.keys(R).forEach(k=>{ if(!L[k]) onlyR.push(R[k]); });
  const byNew = (a,b)=> (b.y - a.y) || (b.m - a.m) || ((Number(b.date)||0) - (Number(a.date)||0));
  onlyL.sort(byNew); onlyR.sort(byNew); changed.sort((a,b)=> byNew(a.l, b.l));
  const esc = t => String(t).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const money = n => toArabicDigits(fmt(n)) + ' ج';
  const row = x => '<div style="padding:8px 10px; margin:6px 0; border-radius:10px; background:var(--bg, rgba(127,127,127,.12));"><b>' + esc(x.name || 'بدون اسم') + '</b> — ' + money(x.amount) +
    (x.counted ? '' : ' <small>(غير محسوب)</small>') +
    '<br><small style="opacity:.75;">' + esc(MONTHS[x.m] || '') + ' ' + toArabicDigits(x.y) + (x.grp ? ' · ' + esc(x.grp) : '') + '</small></div>';
  const LIMIT = 60;
  const sec = (title, note, arr, fn) => {
    if(!arr.length) return '';
    return '<h4 style="margin:14px 0 2px;">' + title + ' (' + toArabicDigits(arr.length) + ')</h4><small style="opacity:.75;">' + note + '</small>' +
      arr.slice(0, LIMIT).map(fn).join('') +
      (arr.length > LIMIT ? '<div style="opacity:.75; padding:6px;">… و ' + toArabicDigits(arr.length - LIMIT) + ' كمان</div>' : '');
  };
  let html = '';
  html += sec('📱 على جهازك بس', 'هتتحذف لو اخترت «استخدم اللي في الحساب»', onlyL, row);
  html += sec('☁️ في الحساب بس', 'هتتحذف لو اخترت «ارفع اللي على جهازي»', onlyR, row);
  html += sec('✏️ اتعدّلت', 'نفس المصروف بس مختلف', changed, c =>
    '<div style="padding:8px 10px; margin:6px 0; border-radius:10px; background:var(--bg, rgba(127,127,127,.12));"><b>' + esc(c.l.name || 'بدون اسم') + '</b>' +
    '<br>📱 جهازك: ' + esc(c.l.name) + ' — ' + money(c.l.amount) + (c.l.counted ? '' : ' (غير محسوب)') +
    '<br>☁️ الحساب: ' + esc(c.r.name) + ' — ' + money(c.r.amount) + (c.r.counted ? '' : ' (غير محسوب)') +
    '<br><small style="opacity:.75;">' + esc(MONTHS[c.l.m] || '') + ' ' + toArabicDigits(c.l.y) + '</small></div>');
  if(!html) html = '<p style="text-align:center; padding:16px;">مفيش فرق في المصروفات ✅<br><small>الفرق في حاجات تانية (أموال/إعدادات…)</small></p>';
  document.getElementById('syncReviewBody').innerHTML = html;
  document.getElementById('syncReviewOverlay').classList.add('open');
}

// ---- قلب المزامنة: الأحدث بيكسب، وبنحفظ نسخة أمان قبل أي استبدال ----
async function cloudReconcile(remote){
  const lt = cloudNum(CLOUD_KEYS.updated), st = cloudNum(CLOUD_KEYS.synced);
  if(!remote){
    if(hasUserData()) await cloudPush();
    return 'pushed';
  }
  const rt = Number(remote.updatedAt) || 0;
  if(!hasUserData() && !(data.capital || []).length && st === 0){ await cloudApplyRemote(remote); return 'pulled'; }   // 8563: جهاز فاضي ما يمسحش الحساب
  if(rt === st && lt <= st) return 'same';
  if(st === 0 && hasUserData()){
    if(cloud.pendingChoice) return 'asked';
    try{ remote.__decoded = await decodeTransferCode(remote.blob); }catch(e){}
    cloudAskFirstChoice(remote);
    return 'asked';
  }
  // 8319: القرار بحسب مين اتغيّر من آخر مزامنة (مش بحسب أحدث وقت بس): الحساب اتغيّر وانت ما عدّلتش → نسحب من الحساب. انت عدّلت والحساب ما اتغيّرش → نرفع. الاتنين اتغيّروا → نسألك.
  const remoteChanged = rt > 0 && rt !== st, localChanged = lt > st;
  if(remoteChanged && !localChanged){ await cloudApplyRemote(remote); showToast('اتحدّثت بياناتك من حسابك ☁️', true); return 'pulled'; }
  if(!remoteChanged && localChanged){ await cloudPush(); return 'pushed'; }
  if(remoteChanged && localChanged){
    if(cloud.pendingChoice) return 'asked';
    try{ remote.__decoded = await decodeTransferCode(remote.blob); }catch(e){}
    cloudAskFirstChoice(remote, true);
    return 'asked';
  }
  return 'same';
}
async function cloudSync(reason){
  if(!cloud.user || !cloud.sdk) return;
  if(!navigator.onLine){ cloudSetStatus(null, false); if(reason === 'manual') showToast('مفيش نت دلوقتي', false); return; }
  if(cloud.busy){ cloud.again = true; return; }
  cloud.busy = true;
  if(reason === 'manual') cloud.retryN = 0;
  clearTimeout(cloud.retryTimer);
  try{
    cloudSetStatus('🔄 بيتزامن…', false);
    const remote = await cloudGetDoc(false);
    const result = await cloudReconcile(remote);
    cloud.lastError = ''; cloud.lastDetail = ''; cloud.willRetry = false; cloud.retryN = 0;
    if(result !== 'asked'){ cloudSetKey(CLOUD_KEYS.lastOk, Date.now()); }
    cloudSetStatus(null, result !== 'asked');
    if(reason === 'manual' && result !== 'asked') showToast('اتزامنت ✅', true);
  }catch(e){
    cloud.lastError = cloudErrorMessage(e);
    cloud.lastDetail = cloudErrorDetail(e);
    cloud.willRetry = cloudIsTransient(e);
    if(cloud.willRetry) cloudScheduleRetry();
    cloudSetStatus(null, false);
    if(reason === 'manual') showToast(cloud.lastError, false);
  } finally {
    cloud.busy = false;
    updateCloudUI();
    if(cloud.again){ cloud.again = false; cloudSchedulePush(); }
  }
}
// لو المزامنة فشلت بسبب النت أو السيرفر: نعيد المحاولة لوحدنا بفواصل بتطول (٨ ثواني ← ٢٠ ← ٤٥ ← ٩٠ ← ٢.٥ دقيقة)
function cloudScheduleRetry(){
  clearTimeout(cloud.retryTimer);
  const steps = [8000, 20000, 45000, 90000, 150000];
  const d = steps[Math.min(cloud.retryN, steps.length - 1)];
  cloud.retryN++;
  cloud.retryTimer = setTimeout(()=>{ if(cloud.user && navigator.onLine) cloudSync('retry'); }, d);
}
function cloudSchedulePush(){
  if(!cloud.user) return;
  clearTimeout(cloud.pushTimer);
  cloud.pushTimer = setTimeout(()=> cloudSync('local'), 2500);
}
window.__cloudAutoDepth = 0;
['autoIncSync', 'autoIncRefresh', 'grpCarrySync'].forEach(function(n){   // 8319: الكتابة التلقائية مش بتبدّل «وقت آخر تعديل»
  try{ const f = window[n]; if(typeof f !== 'function') return; window[n] = function(){ window.__cloudAutoDepth++; try{ return f.apply(this, arguments); } finally { window.__cloudAutoDepth--; } }; }catch(e){}
});
window.__onDataSaved = function(){
  if(cloud.applying) return;
  if(window.__cloudAutoDepth > 0) return;
  cloudSetKey(CLOUD_KEYS.updated, Date.now());
  cloudSchedulePush();
};
// فحص خفيف كل ٣٠ ثانية والتطبيق مفتوح (بيسأل عن وقت آخر تحديث بس — بايتات قليلة)، ولو فيه جديد بيزامن كامل.
// ده بديل البث اللحظي: ما بيحتاجش اتصال مفتوح، فبيشتغل على أي شبكة.
async function cloudPoll(){
  if(!cloud.user || cloud.busy || cloud.pendingChoice || cloud.lastError || !navigator.onLine) return;
  if(document.visibilityState !== 'visible') return;
  try{
    const meta = await cloudGetDoc(true);
    const rt = meta ? meta.updatedAt : 0;
    const lt = cloudNum(CLOUD_KEYS.updated), st = cloudNum(CLOUD_KEYS.synced);
    if(rt !== st || lt > st) cloudSync('poll');
  }catch(e){
    cloudSync('poll'); // الفشل بيتسجّل في الحالة وبيبدأ إعادة المحاولة التلقائية
  }
}
function cloudStartPolling(){
  if(cloud.pollTimer || !cloud.user) return;
  cloud.pollTimer = setInterval(cloudPoll, 30000);
}
function cloudStopPolling(){
  clearInterval(cloud.pollTimer); cloud.pollTimer = null;
  clearTimeout(cloud.retryTimer); clearTimeout(cloud.pushTimer);
  cloud.willRetry = false; cloud.retryN = 0;
}

// ---- الحساب ----
async function cloudInit(){
  try{
    await cloudLoadSdk();
  }catch(e){
    cloud.authKnown = true; // مفيش مكتبة (أوفلاين أول مرة أو نت ضعيف) — التطبيق يكمل محليًا
    updateCloudUI();
    if(cloud.initTries < 6){ // ونحاول نحمّلها تاني لوحدنا بعد شوية
      cloud.initTries++;
      setTimeout(()=>{ if(!cloud.sdk && navigator.onLine) cloudInit(); }, 10000 * cloud.initTries);
    }
    return;
  }
  if(cloud.authSubscribed) return;
  cloud.authSubscribed = true;
  cloud.sdk.authM.onAuthStateChanged(cloud.auth, (user)=>{
    cloud.user = user || null;
    cloud.authKnown = true;
    if(user){ cloudStartPolling(); cloudSync('login'); }
    else { cloudStopPolling(); cloudSetStatus(null, false); }
    updateCloudUI();
    cloudMaybeShowGate();
  });
}
function cloudCreds(prefix){
  return {
    email: (document.getElementById(prefix + 'Email').value || '').trim(),
    password: document.getElementById(prefix + 'Password').value || ''
  };
}
function cloudSetMsg(prefix, text, good){
  const el = document.getElementById(prefix + 'Msg');
  if(!el) return;
  el.textContent = text || '';
  el.style.color = good ? 'var(--accent-dark)' : 'var(--expense)';
}
async function cloudAuthAction(prefix, kind){
  const {email, password} = cloudCreds(prefix);
  if(!email){ cloudSetMsg(prefix, kind === 'reset' ? 'اكتب إيميلك في الخانة اللي فوق وبعدين ادوس «نسيت كلمة المرور»' : 'اكتب الإيميل'); return; }
  if(kind !== 'reset' && !password){ cloudSetMsg(prefix, 'اكتب كلمة المرور'); return; }
  if(!navigator.onLine){ cloudSetMsg(prefix, 'محتاج إنترنت عشان تسجّل الدخول'); return; }
  cloudSetMsg(prefix, 'ثواني…', true);
  try{
    const sdk = await cloudLoadSdk();
    await cloudInit();
    if(kind === 'signup') await cloudTimeout(sdk.authM.createUserWithEmailAndPassword(cloud.auth, email, password), 20000);
    else if(kind === 'signin') await cloudTimeout(sdk.authM.signInWithEmailAndPassword(cloud.auth, email, password), 20000);
    else if(kind === 'reset'){ await cloudTimeout(sdk.authM.sendPasswordResetEmail(cloud.auth, email), 20000); cloudSetMsg(prefix, 'بعتنالك رسالة على الإيميل لتغيير كلمة المرور ✅', true); return; }
    cloudSetMsg(prefix, '');
    document.getElementById(prefix + 'Password').value = '';
    showToast(kind === 'signup' ? 'اتعمل الحساب وإنت داخل ✅' : 'تم تسجيل الدخول ✅', true);
  }catch(e){
    cloudSetMsg(prefix, cloudErrorMessage(e));
  }
}
async function cloudSignOut(){
  try{ cloudStopPolling(); if(cloud.sdk) await cloud.sdk.authM.signOut(cloud.auth); }catch(e){}
  cloud.user = null; cloud.lastError = ''; cloud.lastDetail = '';
  cloudSetKey(CLOUD_KEYS.synced, 0);
  cloudSetStatus(null, false);
  updateCloudUI();
  showToast('خرجت من الحساب — بياناتك فضلت على الجهاز', true);
}
function cloudSyncNowClick(){ cloud.lastError = ''; cloud.lastDetail = ''; cloudSync('manual'); }

// ---- الواجهة ----
function updateCloudUI(){
  const outBox = document.getElementById('cloudSignedOut');
  const inBox = document.getElementById('cloudSignedIn');
  if(!outBox || !inBox) return;
  outBox.style.display = cloud.user ? 'none' : 'block';
  inBox.style.display = cloud.user ? 'block' : 'none';
  const who = document.getElementById('cloudWho');
  if(who) who.textContent = cloud.user ? (cloud.user.email || '') : '';
  const st = document.getElementById('cloudStatusLine');
  if(st){
    const last = cloudNum(CLOUD_KEYS.lastOk);
    st.textContent = cloudStatusText(true) + (last && cloud.user ? ' — آخر مزامنة: ' + formatBackupTime(last) : '');
  }
  const hint = document.getElementById('cloudSdkHint');
  if(hint) hint.style.display = (!cloud.sdk && !cloud.user) ? 'block' : 'none';
}
function cloudMaybeShowGate(){
  const gate = document.getElementById('cloudGate');
  if(!gate) return;
  let skipped = false;
  try{ skipped = localStorage.getItem(CLOUD_KEYS.skip) === '1'; }catch(e){}
  const show = cloud.authKnown && !cloud.user && !skipped && !!cloud.sdk && navigator.onLine;
  gate.style.display = show ? 'flex' : 'none';
  if(cloud.user) gate.style.display = 'none';
}
function cloudSkipLogin(){
  cloudSetKey(CLOUD_KEYS.skip, 1);
  document.getElementById('cloudGate').style.display = 'none';
  showToast('تمام — تقدر تسجّل دخول في أي وقت من الإعدادات', true);
}
window.__afterStart = function(){
  updateCloudUI();
  cloudInit();
  try{ setInterval(zigLiveLoop, 6000); }catch(e){}
  try{ setInterval(function(){ var b = document.getElementById('gdXz'), ov = document.getElementById('gdPrOverlay'); if(b && !b.firstChild && ov && ov.classList.contains('open')) gdualRender(); }, 1000); }catch(e){}
  try{ setInterval(function(){ if(document.visibilityState === 'visible') checkForNewVersion(); }, 20*60*1000); document.addEventListener('visibilitychange', function(){ if(document.visibilityState === 'visible') checkForNewVersion(); }); }catch(e){}
  window.addEventListener('online', ()=>{ if(cloud.sdk && cloud.user) cloudSync('online'); else if(!cloud.sdk) cloudInit(); else cloudMaybeShowGate(); updateCloudUI(); });
  window.addEventListener('offline', ()=>{ cloudSetStatus(null, false); updateCloudUI(); });
  // لما ترجع للتطبيق: لو فيه خطأ قديم نجرّب فورًا، وإلا نشوف لو فيه تحديث جاي من جهاز تاني
  document.addEventListener('visibilitychange', ()=>{
    if(document.visibilityState !== 'visible' || !cloud.user || !cloud.sdk) return;
    if(cloud.lastError) cloudSync('visible'); else cloudPoll();
  });
};
// ===== CLOUD END =====

// ===== BACKUP SYSTEM START =====
const BACKUP_KEEP = 10;          // عدد النسخ المحفوظة في الحساب
const BACKUP_LOCAL_KEEP = 5;     // عدد النسخ المحفوظة على الجهاز (احتياطي)
const BACKUP_LOCAL_KEY = 'budget_backups_local_v1';
const BACKUP_CFG_KEY = 'budget_backup_cfg_v1';
const BACKUP_FREQ = {
  change:  {label:'عند كل تعديل', ms: 30*60*1000},
  daily:   {label:'يوميًا',       ms: 24*3600*1000},
  weekly:  {label:'أسبوعيًا',     ms: 7*24*3600*1000},
  monthly: {label:'شهريًا',       ms: 30*24*3600*1000}
};
let backupCfg = {auto:false, freq:'daily', drive:false, lastAt:0, lastHash:'', lastWhere:'', lastAuto:false, lastDriveAt:0, file:false, lastFileAt:0};

function loadBackupCfg(){
  try{
    const raw = localStorage.getItem(BACKUP_CFG_KEY);
    if(raw) backupCfg = Object.assign({}, backupCfg, JSON.parse(raw));
  }catch(e){}
  if(!BACKUP_FREQ[backupCfg.freq]) backupCfg.freq = 'daily';
}
function saveBackupCfg(){
  try{ localStorage.setItem(BACKUP_CFG_KEY, JSON.stringify(backupCfg)); }catch(e){}
}

function utf8Bytes(str){
  try{ return new TextEncoder().encode(str).length; }catch(e){ return str.length * 2; }
}
function compactPayload(){
  return JSON.stringify({ app:'مصروفاتي المنزلية', exportedAt:new Date().toISOString(), data });
}
function countExpensesInNodes(nodes){
  let n = 0;
  (nodes||[]).forEach(x=>{ if(x.type === 'group') n += countExpensesInNodes(x.children); else n++; });
  return n;
}
function countExpensesInData(d){
  let n = 0;
  Object.keys(d||{}).forEach(y=>{
    const yr = d[y];
    if(!yr || typeof yr !== 'object') return;
    Object.keys(yr).forEach(m=>{
      const mon = yr[m];
      if(mon && mon.groups) n += countExpensesInNodes(mon.groups);
    });
  });
  return n;
}

// ---- مكان تخزين السجل: حسابك (db) لو متاح، وإلا الجهاز ----
let _backupColPromise = null;
function getBackupCol(){
  if(_backupColPromise) return _backupColPromise;
  _backupColPromise = (async ()=>{
    try{
      if(!SYNC_ENABLED || typeof claude === 'undefined') return null;
      const dbCap = await claude.use('db');
      const userCap = await claude.use('user');
      if(!dbCap || !userCap) return null;
      const id = await userCap.id();
      if(!id) return null;
      return dbCap.doc('data/users/' + id + '/' + avCloud('backupsRoot')).collection('items');
    }catch(e){ return null; }
  })();
  return _backupColPromise;
}
function readLocalBackups(){
  try{
    const raw = localStorage.getItem(BACKUP_LOCAL_KEY);
    const a = raw ? JSON.parse(raw) : [];
    return Array.isArray(a) ? a : [];
  }catch(e){ return []; }
}
function writeLocalBackups(arr){
  const list = arr.slice();
  for(;;){
    try{ localStorage.setItem(BACKUP_LOCAL_KEY, JSON.stringify(list)); return true; }
    catch(e){ if(list.length <= 1) return false; list.shift(); } // المساحة امتلت: نشيل الأقدم
  }
}

async function listBackups(){
  const out = [];
  const col = await getBackupCol();
  if(col){
    try{
      const snap = await col.orderBy('createdAt', 'desc').limit(BACKUP_KEEP + 5).get();
      snap.docs.forEach(d=>{
        const x = d.data() || {};
        out.push({id:d.id, at:x.createdAt||0, auto:!!x.auto, entries:x.entries||0, bytes:x.bytes||0, hash:x.hash||'', where:'account'});
      });
    }catch(e){ console.error('list backups failed', e); }
  }
  readLocalBackups().forEach(b=>{
    out.push({id:b.id, at:b.at||0, auto:!!b.auto, entries:b.entries||0, bytes:b.bytes||0, hash:b.hash||'', where:'device'});
  });
  out.sort((a,b)=> b.at - a.at);
  return out;
}
async function readBackupPayload(meta){
  if(meta.where === 'account'){
    const col = await getBackupCol();
    if(!col) return null;
    const snap = await col.doc(meta.id).get();
    return snap.exists ? ((snap.data()||{}).payload || null) : null;
  }
  const b = readLocalBackups().find(x=> x.id === meta.id);
  return b ? b.payload : null;
}
async function pruneBackups(){
  const col = await getBackupCol();
  if(col){
    try{
      const snap = await col.orderBy('createdAt', 'desc').limit(100).get();
      const extra = snap.docs.slice(BACKUP_KEEP);
      for(const d of extra){ await col.doc(d.id).delete(); }
    }catch(e){ console.error('prune failed', e); }
  }
  const loc = readLocalBackups();
  if(loc.length > BACKUP_LOCAL_KEEP) writeLocalBackups(loc.slice(-BACKUP_LOCAL_KEEP));
}
// بيحفظ نسخة ويرجع مكان الحفظ ('account' | 'device') أو null لو فشل
async function storeBackupSnapshot(payload, hash, auto){
  const meta = {createdAt:Date.now(), auto:!!auto, entries:countExpensesInData(data), bytes:utf8Bytes(payload), hash};
  const col = await getBackupCol();
  if(col && meta.bytes <= 240*1024){
    try{
      await col.add(Object.assign({payload}, meta));
      await pruneBackups();
      return 'account';
    }catch(e){ console.error('account backup failed', e); }
  }
  if(meta.bytes <= 1024*1024){
    const loc = readLocalBackups();
    loc.push({id:'l'+meta.createdAt.toString(36), at:meta.createdAt, auto:meta.auto, entries:meta.entries, bytes:meta.bytes, hash, payload});
    if(writeLocalBackups(loc.slice(-BACKUP_LOCAL_KEEP))) return 'device';
  }
  return null;
}
async function latestBackupHash(){
  const col = await getBackupCol();
  let best = null;
  if(col){
    try{
      const snap = await col.orderBy('createdAt', 'desc').limit(1).get();
      if(snap.docs.length){ const x = snap.docs[0].data() || {}; best = {at:x.createdAt||0, hash:x.hash||''}; }
    }catch(e){}
  }
  const loc = readLocalBackups();
  if(loc.length){
    const l = loc[loc.length-1];
    if(!best || (l.at||0) > best.at) best = {at:l.at||0, hash:l.hash||''};
  }
  return best ? best.hash : '';
}

// ---- Google Drive ----
function driveErrorMessage(code){
  if(code === 'unavailable') return 'ميزة جوجل درايف غير متاحة في هذا العارض';
  if(code === 'needs_reauth') return 'حساب Google Drive يحتاج إعادة ربط';
  if(code === 'server_not_connected' || code === 'not_in_manifest') return 'Google Drive غير متصل بهذه الصفحة حاليًا';
  if(code === 'selection_required') return 'من فضلك اختر حساب Google Drive أولًا';
  return 'تعذر الحفظ على Google Drive، حاول مرة أخرى';
}
async function driveUpload(payload){
  if(!SYNC_ENABLED) return {ok:false, code:'unavailable'};
  let mcp = null;
  try{ mcp = await claude.use('mcp'); }catch(e){ mcp = null; }
  if(!mcp) return {ok:false, code:'unavailable'};
  const d = new Date();
  const stamp = d.toLocaleDateString('en-CA') + ' ' + String(d.getHours()).padStart(2,'0') + '-' + String(d.getMinutes()).padStart(2,'0');
  try{
    await mcp.callTool('Google Drive', 'create_file', {
      title: `مصروفاتي - نسخة احتياطية - ${stamp}.json`,
      textContent: payload,
      contentMimeType: 'application/json',
      disableConversionToGoogleType: true
    });
    return {ok:true};
  }catch(err){
    return {ok:false, code:(err && err.code) || 'error'};
  }
}
async function backupToDrive(){
  const r = await driveUpload(buildBackupPayload());
  if(r.ok){
    backupCfg.lastDriveAt = Date.now(); saveBackupCfg();
    showToast('تم حفظ نسخة احتياطية على Google Drive ✅', true);
  } else {
    showToast(driveErrorMessage(r.code), false);
  }
}

// ---- تشغيل النسخة ----
let _backupRunning = false;
async function runBackup(opts){
  opts = opts || {};
  if(_backupRunning) return {busy:true};
  if(!hasUserData() && !(data.capital || []).length) return {empty:true, skipped:true};   // 8563: ممنوع نسخة فاضية
  _backupRunning = true;
  try{
    const hash = simpleHash(JSON.stringify(data));
    if(opts.auto && !opts.force){
      if(hash === backupCfg.lastHash) return {skipped:true};
      if(hash === await latestBackupHash()){ backupCfg.lastHash = hash; saveBackupCfg(); return {skipped:true}; }
    }
    const payload = compactPayload();
    const where = await storeBackupSnapshot(payload, hash, !!opts.auto);
    if(!where) return {error:'store'};
    backupCfg.lastAt = Date.now();
    backupCfg.lastHash = hash;
    backupCfg.lastWhere = where;
    backupCfg.lastAuto = !!opts.auto;
    let drive = null;
    if(opts.drive){
      drive = await driveUpload(payload);
      if(drive.ok) backupCfg.lastDriveAt = Date.now();
    }
    saveBackupCfg();
    try{ nfEvent('backup', '🗄️ تم حفظ نسخة احتياطية' + (opts.auto ? ' تلقائية' : ''), 'bk' + Date.now()); }catch(e){}
    return {ok:true, where, drive};
  } finally {
    _backupRunning = false;
    updateBackupSummary();
  }
}

function backupDue(now){
  const f = BACKUP_FREQ[backupCfg.freq] || BACKUP_FREQ.daily;
  return !backupCfg.lastAt || (now - backupCfg.lastAt) >= f.ms;
}
async function checkAutoBackup(){
  if(!backupCfg.auto || !_appStarted) return;
  try{ bkFileCheck(); }catch(e){}
  const now = Date.now();
  // نستنى المزامنة تخلص عشان ما نحفظش نسخة من بيانات قديمة
  if(SYNC_ENABLED && !_dbReady && (now - _appStartedAt) < 30000) return;
  if(!backupDue(now)) return;
  const wantDrive = !!(backupCfg.drive && SYNC_ENABLED && (now - (backupCfg.lastDriveAt || 0)) >= 24*3600*1000);
  const r = await runBackup({auto:true, drive:wantDrive});
  if(r && r.ok){
    if(backupCfg.freq !== 'change') showToast('تم حفظ نسخة احتياطية تلقائية' + (r.where === 'device' ? ' على جهازك' : ''), true);
    if(r.drive && !r.drive.ok) showToast('تعذّر رفع النسخة التلقائية على Google Drive', false);
    renderBackupPage();
  }
}
/* 8520: تذكير أسبوعي بحفظ ملف النسخة على الموبايل (بضغطة واحدة) */
let _bkFileSnoozeAt = 0;
function onBackupFileChange(){
  const el = document.getElementById('bkFileToggle');
  backupCfg.file = !!(el && el.checked);
  saveBackupCfg();
  if(backupCfg.file){ showToast('تم تفعيل تذكير الملف الأسبوعي', true); bkFileCheck(); }
  else bkFileHide();
}
function bkFileHide(){ const b = document.getElementById('bkFileBanner'); if(b) b.remove(); }
function bkFileCheck(){
  if(!backupCfg.auto || !backupCfg.file) { bkFileHide(); return; }
  const now = Date.now();
  if(backupCfg.lastFileAt && (now - backupCfg.lastFileAt) < 7*24*3600*1000) return;
  if(_bkFileSnoozeAt && (now - _bkFileSnoozeAt) < 12*3600*1000) return;
  if(document.getElementById('bkFileBanner')) return;
  const b = document.createElement('div');
  b.id = 'bkFileBanner';
  b.style.cssText = 'position:fixed;left:12px;right:12px;bottom:calc(92px + env(safe-area-inset-bottom,0px));z-index:9999;background:var(--card,#fff);color:var(--text,#222);border:1px solid rgba(0,0,0,.15);border-radius:16px;padding:12px 14px;box-shadow:0 8px 24px rgba(0,0,0,.25);display:flex;align-items:center;gap:10px;direction:rtl;font-family:inherit;';
  b.innerHTML = '<div style="flex:1;font-size:14px;line-height:1.5;">📦 عدّى أسبوع على آخر ملف نسخة احتياطية على موبايلك</div>' +
    '<button type="button" id="bkFileSave" style="background:#2e7d32;color:#fff;border:0;border-radius:10px;padding:9px 12px;font-family:inherit;font-size:14px;">💾 احفظ الملف</button>' +
    '<button type="button" id="bkFileLater" style="background:none;border:0;color:inherit;opacity:.7;font-family:inherit;font-size:13px;">لاحقًا</button>';
  document.body.appendChild(b);
  document.getElementById('bkFileSave').onclick = bkFileSave;
  document.getElementById('bkFileLater').onclick = function(){ _bkFileSnoozeAt = Date.now(); bkFileHide(); };
}
async function bkFileSave(){
  const payload = await privWrapExport(buildBackupPayload());
  if(!payload) return;
  try{
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([payload], {type:'application/json'}));
    a.download = 'masrofati-backup-' + new Date().toISOString().slice(0,10) + '.json';
    document.body.appendChild(a); a.click();
    setTimeout(function(){ try{ URL.revokeObjectURL(a.href); a.remove(); }catch(e){} }, 3000);
    backupCfg.lastFileAt = Date.now(); saveBackupCfg();
    bkFileHide();
    showToast('تم حفظ ملف النسخة الاحتياطية ✅', true);
  }catch(e){
    console.error(e);
    exportBackup();   // خطة بديلة: نفس التصدير اليدوي
  }
}
let _backupSchedulerStarted = false;
function initBackupScheduler(){
  if(_backupSchedulerStarted) return;
  _backupSchedulerStarted = true;
  setTimeout(checkAutoBackup, 12000);
  setInterval(checkAutoBackup, 5*60*1000);
  document.addEventListener('visibilitychange', ()=>{ if(!document.hidden) checkAutoBackup(); });
}

// ---- الاسترجاع والحذف ----
function applyImportedData(incoming){
  data = incoming;
  if(data['0'] && typeof data['0'] === 'object' && ('groups' in data['0'] || 'income' in data['0'])){
    data = { [new Date().getFullYear()]: data };
  }
  ensureAllYears();
  const importedYears = Object.keys(data).map(Number).filter(n=>!isNaN(n));
  if(importedYears.length){ const ry = new Date().getFullYear(); setCurrentYear(importedYears.indexOf(ry) > -1 ? ry : Math.max(...importedYears)); }
  save();
  showMonths();
}
async function restoreBackup(id, where){
  const metas = await listBackups();
  const meta = metas.find(m=> m.id === id && m.where === where);
  if(!meta){ showToast('النسخة دي مش موجودة', false); return; }
  const payload = await readBackupPayload(meta);
  if(!payload){ showToast('تعذّرت قراءة النسخة', false); return; }
  let parsed;
  try{ parsed = JSON.parse(payload); }catch(e){ showToast('النسخة تالفة ومش ممكن استرجاعها', false); return; }
  const incoming = parsed && parsed.data ? parsed.data : parsed;
  if(!incoming || typeof incoming !== 'object'){ showToast('النسخة تالفة ومش ممكن استرجاعها', false); return; }
  openConfirm(
    'استرجاع نسخة احتياطية',
    `هيتم استبدال بياناتك الحالية بنسخة ${formatBackupTime(meta.at)} (${toArabicDigits(meta.entries)} مصروف). هنحفظ نسخة أمان من بياناتك الحالية الأول.`,
    async ()=>{
      await runBackup({auto:false, force:true});   // نسخة أمان قبل الاستبدال
      applyImportedData(incoming);
      showToast('تم استرجاع النسخة ✅', true);
      renderBackupPage();
    },
    'استرجاع'
  );
}
async function deleteBackup(id, where){
  openConfirm('حذف نسخة', 'هتتمسح النسخة دي من السجل نهائيًا. متأكد؟', async ()=>{
    try{
      if(where === 'account'){
        const col = await getBackupCol();
        if(col) await col.doc(id).delete();
      } else {
        writeLocalBackups(readLocalBackups().filter(b=> b.id !== id));
      }
    }catch(e){ showToast('تعذّر حذف النسخة', false); }
    renderBackupPage();
  });
}

// ---- الواجهة ----
function formatBackupTime(ts){
  if(!ts) return '—';
  return new Date(ts).toLocaleString(dateLocale(), {day:'numeric', month:'short', hour:'2-digit', minute:'2-digit'});
}
function formatBytes(b){
  if(b < 1024) return toArabicDigits(b) + ' بايت';
  return toArabicDigits(Math.max(1, Math.round(b/1024))) + ' ك.ب';
}
function updateBackupSummary(){
  const sub = document.getElementById('backupCardSub');
  const dot = document.getElementById('backupFabDot');
  const last = backupCfg.lastAt;
  if(sub) sub.textContent = last ? ('آخر نسخة: ' + formatBackupTime(last)) : 'لسه ما اتعملتش نسخة';
  const stale = !last || (Date.now() - last) > 7*24*3600*1000;
  if(dot) dot.style.display = (stale && !backupCfg.auto) ? 'block' : 'none';
}
let _bkLockedHere = false;
function openBackupPage(){
  if(!document.body.classList.contains('scroll-locked')){
    _bkScrollY = window.scrollY || 0;
    document.body.classList.add('scroll-locked');
    document.body.style.top = (-_bkScrollY) + 'px';
    _bkLockedHere = true;
  }
  document.getElementById('backupOverlay').classList.add('open');
  renderBackupPage();
}
let _bkScrollY = 0;
function closeBackupPage(){
  document.getElementById('backupOverlay').classList.remove('open');
  if(_bkLockedHere){
    document.body.classList.remove('scroll-locked');
    document.body.style.top = '';
    window.scrollTo(0, _bkScrollY);
    _bkLockedHere = false;
  }
  updateBackupSummary();
}
async function renderBackupPage(){
  const overlay = document.getElementById('backupOverlay');
  if(!overlay || !overlay.classList.contains('open')){ updateBackupSummary(); return; }
  const urlBox = document.getElementById('installedUrlInput');
  if(urlBox && !urlBox.value) urlBox.value = getInstalledAppUrl();
  const autoToggle = document.getElementById('bkAutoToggle');
  autoToggle.checked = !!backupCfg.auto;
  document.getElementById('bkAutoOptions').style.display = backupCfg.auto ? 'block' : 'none';
  Array.from(document.getElementById('bkFreqRow').children).forEach(el=>{
    el.classList.toggle('active', el.dataset.val === backupCfg.freq);
  });
  const driveToggle = document.getElementById('bkDriveToggle');
  if(driveToggle) driveToggle.checked = !!backupCfg.drive;
  const fileToggle = document.getElementById('bkFileToggle');
  if(fileToggle) fileToggle.checked = !!backupCfg.file;
  const note = document.getElementById('bkAutoNote');
  if(note && backupCfg.auto){
    const f = BACKUP_FREQ[backupCfg.freq];
    note.textContent = 'بيتعمل نسخة ' + f.label + (backupCfg.freq === 'change' ? ' (بحد أدنى نص ساعة بين نسخة والتانية)' : '') +
      '. بيشتغل لما التطبيق يكون مفتوح، وبيتخطى لو مفيش تعديلات من آخر نسخة.';
  }

  const list = await listBackups();
  const statusEl = document.getElementById('bkStatus');
  const where = SYNC_ENABLED ? 'النسخ محفوظة في حسابك وبتتزامن مع كل أجهزتك.' : 'النسخ محفوظة على جهازك ده بس — للأمان صدّر ملف من "نقل وتصدير".';
  if(!list.length){
    statusEl.className = 'bk-status warn';
    statusEl.innerHTML = `<div class="bk-big">⚠️ لسه ما اتعملتش نسخة احتياطية</div><div class="bk-sub">دوس على الزرار اللي تحت عشان تحمي بياناتك. ${where}</div>`;
  } else {
    statusEl.className = 'bk-status';
    const latest = list[0];
    statusEl.innerHTML = `<div class="bk-big">✅ آخر نسخة: ${formatBackupTime(latest.at)}</div>
      <div class="bk-sub">${latest.auto ? 'تلقائية' : 'يدوية'} • ${toArabicDigits(list.length)} نسخة في السجل<br>${where}</div>`;
  }

  const hist = document.getElementById('bkHistory');
  if(!list.length){
    hist.innerHTML = '<div class="bk-empty">السجل فاضي</div>';
  } else {
    hist.innerHTML = list.map(m=>`
      <div class="bk-row">
        <div class="bk-info">
          <div class="bk-time">${formatBackupTime(m.at)}<span class="bk-tag ${m.auto?'':'manual'}">${m.auto?'تلقائي':'يدوي'}</span></div>
          <div class="bk-meta">${toArabicDigits(m.entries)} مصروف • ${formatBytes(m.bytes)} • ${m.where === 'account' ? 'في حسابك' : 'على الجهاز'}</div>
        </div>
        <button type="button" class="icon-btn" style="font-size:calc(18px * var(--fs,1));" title="استرجاع" onclick="restoreBackup('${m.id}','${m.where}')">↩️</button>
        <button type="button" class="del" style="font-size:calc(16px * var(--fs,1));" title="حذف" onclick="deleteBackup('${m.id}','${m.where}')">🗑</button>
      </div>`).join('');
  }
  updateBackupSummary();
}
async function backupNow(){
  const btn = document.getElementById('bkNowBtn');
  if(btn){ btn.disabled = true; btn.textContent = 'جارٍ الحفظ…'; }
  const r = await runBackup({auto:false, force:true});
  if(btn){ btn.disabled = false; btn.textContent = '📦 خد نسخة احتياطية الآن'; }
  if(r.ok) showToast(r.where === 'account' ? 'تم حفظ النسخة في حسابك ✅' : 'تم حفظ النسخة على جهازك ✅', true);
  else if(r.empty) showToast('مفيش بيانات لسه، فما اتعملتش نسخة فاضية', false);
  else if(r.busy) showToast('فيه نسخة شغالة دلوقتي، استنى ثواني', false);
  else showToast('تعذّر حفظ النسخة — جرّب "تصدير كملف"', false);
  renderBackupPage();
}
function onBackupAutoChange(){
  backupCfg.auto = document.getElementById('bkAutoToggle').checked;
  saveBackupCfg();
  renderBackupPage();
  if(backupCfg.auto){
    showToast('تم تفعيل النسخ التلقائي', true);
    checkAutoBackup();
  }
}
function setBackupFreq(v){
  if(!BACKUP_FREQ[v]) return;
  backupCfg.freq = v;
  saveBackupCfg();
  renderBackupPage();
}
function onBackupDriveChange(){
  const el = document.getElementById('bkDriveToggle');
  backupCfg.drive = !!(el && el.checked);
  saveBackupCfg();
}
// ===== BACKUP SYSTEM END =====

async function restoreFromRawText(raw){
  raw = await privUnwrap(raw);
  let parsed;
  try{ parsed = JSON.parse(raw); }
  catch(e){ showToast('النص/الملف غير صالح كنسخة احتياطية', false); return; }
  const incoming = parsed && parsed.data ? parsed.data : parsed;
  if(!incoming || typeof incoming !== 'object'){
    showToast('النص/الملف غير صالح كنسخة احتياطية', false);
    return;
  }
  openConfirm(
    'استيراد نسخة احتياطية',
    'سيتم استبدال كل البيانات الحالية بالنسخة المستوردة. هل أنت متأكد؟',
    ()=>{
      applyImportedData(incoming);
      showToast('تم استيراد النسخة الاحتياطية بنجاح', true);
    },
    'استبدال'
  );
}

function importBackup(event){
  const file = event.target.files[0];
  if(!file) return;
  const reader = new FileReader();
  reader.onload = ()=> restoreFromRawText(reader.result);
  reader.onerror = ()=> showToast('تعذرت قراءة الملف', false);
  reader.readAsText(file);
  event.target.value = '';
}

function importFromText(){
  const raw = document.getElementById('manualImportArea').value.trim();
  if(!raw){ showToast('الصق نص النسخة الاحتياطية أولًا', false); return; }
  restoreFromRawText(raw);
}

function qaYear(){ return window._qaEdit ? window._qaEdit.y : currentYear; }
function openQuickAdd(){
  window._qaEdit = null;
  const _qov = document.getElementById('quickAddOverlay'); if(_qov) _qov.classList.remove('qa-edit-mode');
  const _qdu = document.getElementById('qaDue'); if(_qdu) _qdu.value='';
  const monthSel = document.getElementById('qaMonth');
  monthSel.innerHTML = MONTHS.map((n,i)=>`<option value="${i}" ${i===currentMonth?'selected':''}>${n}</option>`).join('');
  monthSel.value = currentMonth!==null ? currentMonth : new Date().getMonth();
  document.getElementById('qaName').value='';
  document.getElementById('qaAmount').value='';
  document.getElementById('qaNewGroupName').value='';
  document.getElementById('qaCounted').checked = true;
  document.getElementById('qaDate').value = dateToInputValue(Date.now());
  document.getElementById('qaIconGrid').innerHTML = buildIconGrid('qaIconInput','🧾');
  populateQaGroups();
  qaMarkPick('new');
  document.getElementById('quickAddOverlay').classList.add('open');
  setTimeout(function(){ var e=document.getElementById('qaName'); if(e) e.focus(); }, 120);
}
function qaMarkPick(w){
  var a = document.getElementById('qaPickNew'), b = document.getElementById('qaPickPend');
  if(a) a.classList.toggle('active', w === 'new');
  if(b) b.classList.toggle('active', w === 'pend');
  var ov = document.getElementById('quickAddOverlay'); if(ov) ov.classList.toggle('qa-pend-mode', w === 'pend');
  var t = document.querySelector('#quickAddOverlay .ys-ttl'); if(t) t.textContent = (w === 'pend') ? '⏳ إضافة مصروف معلق' : '🧾 إضافة مصروف';
}
function qaPickNew(){
  qaMarkPick('new');
  var c = document.getElementById('qaCounted'); if(c) c.checked = true;
  var e = document.getElementById('qaName'); if(e) e.focus();
}
function qaPickPend(){
  qaMarkPick('pend');
  var c = document.getElementById('qaCounted'); if(c) c.checked = false;
  var e = document.getElementById('qaName'); if(e) e.focus();
}
function closeQuickAdd(){
  window._qaEdit = null;
  document.getElementById('quickAddOverlay').classList.remove('open','qa-edit-mode');
}
function populateQaGroups(){
  const mi = Number(document.getElementById('qaMonth').value);
  const groupSel = document.getElementById('qaGroup');
  const options = flattenGroupOptions(data[qaYear()][mi].groups);
  groupSel.innerHTML = options.map(o=>`<option value="${o.id}">${o.label}</option>`).join('')
    + `<option value="new">＋ مجموعة جديدة</option>`;
  const qaNone = options.length===0;
  const qaNameEl = document.getElementById('qaNewGroupName');
  if(qaNone && !qaNameEl.value.trim()) qaNameEl.value = 'مصروفات عامة';
  const qaLbl = document.querySelector('#qaNewGroupField label');
  if(qaLbl) qaLbl.textContent = qaNone ? 'المجموعة (هتتعمل تلقائيًا، تقدر تغيّر اسمها)' : 'اسم المجموعة الجديدة';
  qaToggleNewGroup();
}
function qaToggleNewGroup(){
  const isNew = document.getElementById('qaGroup').value === 'new';
  document.getElementById('qaNewGroupField').style.display = isNew ? 'block' : 'none';
}
document.getElementById('qaMonth').addEventListener('change', populateQaGroups);

async function qaAutoCat(){
  const btn = document.getElementById('qaAiBtn'), sel = document.getElementById('qaGroup');
  const nm = document.getElementById('qaName').value.trim();
  const orig = '🤖 اقترح المجموعة تلقائيًا';
  const say = (t, ms)=>{ btn.textContent = t; if(ms) setTimeout(()=>{ btn.textContent = orig; btn.disabled = false; }, ms); };
  if(!nm){ say('اكتب اسم المصروف الأول', 1500); return; }
  const opts = Array.from(sel.options).filter(o=>o.value !== 'new');
  if(!opts.length || !window.aiOneShot){ say('مفيش مجموعات أو المساعد مش متفعّل', 2000); return; }
  btn.disabled = true; say('⏳ بفكّر...');
  try{
    const list = opts.map((o,i)=>(i+1) + '. ' + o.textContent.replace(/^[— ]+/, '')).join('\n');
    let t = await window.aiOneShot('صنّف المصروف «' + nm + '» في أنسب مجموعة من القايمة دي. رُد برقم المجموعة فقط من غير أي كلام تاني.\n' + list);
    t = String(t).replace(/[٠-٩]/g, d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d));
    const m = t.match(/\d+/), o = m && opts[Number(m[0]) - 1];
    if(o){ sel.value = o.value; qaToggleNewGroup(); say('✅ ' + o.textContent.replace(/^[— ]+/, ''), 2500); }
    else say('معرفتش أصنّفه، اختار بنفسك', 2500);
  }catch(e){ say('حصلت مشكلة، جرّب تاني', 2500); }
}
function saveQuickAdd(){
  const mi = Number(document.getElementById('qaMonth').value);
  const name = document.getElementById('qaName').value.trim();
  const amt = Number(document.getElementById('qaAmount').value);
  const counted = document.getElementById('qaCounted').checked;
  if(!name || !amt){ return; }
  let groupSel = document.getElementById('qaGroup').value;
  let targetGroup;
  if(groupSel === 'new'){
    const newName = document.getElementById('qaNewGroupName').value.trim();
    if(!newName) return;
    targetGroup = {id:uid(), type:'group', name:newName, children:[]};
    data[qaYear()][mi].groups.push(targetGroup);
  } else {
    const found = findNode(data[qaYear()][mi].groups, groupSel);
    if(!found) return;
    targetGroup = found.node;
  }
  const qaIconEl = document.getElementById('qaIconInput');
  const qaIcon = qaIconEl ? qaIconEl.value : '🧾';
  const qaNow = Date.now();
  const qaDateEl = document.getElementById('qaDate');
  const qaChosenDate = qaDateEl ? inputValueToDate(qaDateEl.value, qaNow) : qaNow;
  const qaDueEl = document.getElementById('qaDue');
  const qaDueVal = qaDueEl ? qaDueEl.value : '';
  const qaEd = window._qaEdit;
  if(qaEd){
    const en = qaEd.n;
    en.name = name; en.amount = amt; en.counted = counted; en.date = qaChosenDate; en.icon = qaIcon; en.edAt = Date.now();
    if(!en.createdAt) en.createdAt = qaChosenDate || qaNow;
    if(!counted && qaDueVal) en.due = inputValueToDate(qaDueVal, en.due || qaNow); else delete en.due;
    if(counted){ en.settledAt = qaNow; delete en.bpHide; }
    const cur = findNode(data[qaEd.y][qaEd.m].groups, en.id);
    if(cur && cur.arr !== targetGroup.children){ cur.arr.splice(cur.index, 1); targetGroup.children.push(en); }
    save();
    closeQuickAdd();
    try{ if(window.bpRender) bpRender(); if(window.bdBadges) bdBadges(); }catch(e){}
    if(currentMonth !== null && data[currentYear]) renderDetail();
    renderMonths();
    showToast('تم تعديل المصروف المعلق', true);
    return;
  }
  const qaNewId = uid();
  const qaNewNode = {id:qaNewId, type:'expense', name, amount:amt, counted, date: qaChosenDate, createdAt: qaNow, icon: qaIcon};
  if(!counted && qaDueVal) qaNewNode.due = inputValueToDate(qaDueVal, qaNow);
  targetGroup.children.push(qaNewNode);
  save();
  closeQuickAdd();
  if(currentMonth === mi){ renderDetail(); flashNew(qaNewId); }
  renderMonths();
}

// ===== قفل التطبيق (كلمة مرور / نقش) =====
function simpleHash(str){
  let h = 5381;
  for(let i=0;i<str.length;i++){ h = ((h*33) ^ str.charCodeAt(i)) >>> 0; }
  return h.toString(36);
}
let lockConfig = {enabled:false, method:null, passwordHash:null, patternHash:null, backupHash:null};
// إعدادات قديمة كانت بتستخدم البصمة: نرجّعها لكلمة المرور الاحتياطية لو موجودة، وإلا نقفل القفل
function normalizeLockConfig(){
  delete lockConfig.credentialId;
  if(lockConfig.method === 'fingerprint'){
    if(lockConfig.passwordHash){ lockConfig.method = 'password'; }
    else { lockConfig.enabled = false; lockConfig.method = null; }
  }
}
function loadLockConfig(){
  try{
    const raw = localStorage.getItem('budget_lock_v1');
    if(raw) lockConfig = Object.assign({}, lockConfig, JSON.parse(raw));
  }catch(e){}
  normalizeLockConfig();
}
function saveLockConfig(){
  lockConfig.updatedAt = Date.now(); // وقت آخر تغيير: عشان الأحدث هو اللي يكسب بين الجهاز والحساب
  try{ localStorage.setItem('budget_lock_v1', JSON.stringify(lockConfig)); }catch(e){}
  return pushLockToDb();
}

// ===== حفظ إعداد القفل في حسابك (خاص بيك) عشان ما يضيعش لو المتصفح/النسخة اتغيرت =====
let _lockDocPromise = null;
function getLockDoc(){
  if(_lockDocPromise) return _lockDocPromise;
  _lockDocPromise = (async ()=>{
    try{
      if(!SYNC_ENABLED || typeof claude === 'undefined') return null;
      const dbCap = await claude.use('db');
      const userCap = await claude.use('user');
      if(!dbCap || !userCap) return null;
      const id = await userCap.id();
      if(!id) return null;
      return dbCap.doc('data/users/' + id + '/' + avCloud('lock'));
    }catch(e){ return null; }
  })();
  return _lockDocPromise;
}
async function pushLockToDb(){
  try{
    const doc = await getLockDoc();
    if(!doc) return;
    await doc.set({ config: JSON.stringify(lockConfig), updatedAt: Date.now() });
  }catch(e){ console.error('lock push failed', e); }
}
async function fetchRemoteLock(){
  // undefined = غير متاح/خطأ، null = مفيش إعداد قفل متسجل لسه، كائن = إعداد القفل المتسجل
  try{
    const doc = await getLockDoc();
    if(!doc) return undefined;
    const snap = await doc.get();
    if(!snap.exists) return null;
    const d = snap.data();
    return d && d.config ? JSON.parse(d.config) : null;
  }catch(e){ return undefined; }
}

function lockSnapshot(c){
  return JSON.stringify([!!c.enabled, c.method || null, c.passwordHash || null, c.patternHash || null, c.backupHash || null]);
}
function applyRemoteLock(remote){
  lockConfig = Object.assign({}, lockConfig, remote);
  normalizeLockConfig();
  try{ localStorage.setItem('budget_lock_v1', JSON.stringify(lockConfig)); }catch(e){}
}
// بيقرر مين الأحدث: إعداد القفل على الجهاز ولا اللي في حسابك (من غير ما نبدّل نقش جديد بقديم بالغلط)
// بيرجّع 'same' أو 'applied' (اتطبّق اللي في الحساب) أو 'pushed' (إعداد الجهاز هو الأحدث فاترفع للحساب)
function reconcileLock(remote){
  if(lockSnapshot(lockConfig) === lockSnapshot(remote)) return 'same';
  const lt = Number(lockConfig.updatedAt) || 0, rt = Number(remote.updatedAt) || 0;
  if(rt > lt){ applyRemoteLock(remote); return 'applied'; }
  if(lt > rt || (lt === 0 && rt === 0 && lockConfig.enabled)){ pushLockToDb(); return 'pushed'; }
  applyRemoteLock(remote);
  return 'applied';
}
// جهاز مفيهوش قفل شغّال: نطبّق قفل الحساب بس لو الجهاز عمره ما اتضبط عليه قفل، أو قفل الحساب أحدث من آخر تغيير على الجهاز
// (عشان لو عملت «إعادة ضبط» على الجهاز ما يرجعش القفل القديم من الحساب)
function shouldApplyRemoteOnFreshStart(remote){
  const lt = Number(lockConfig.updatedAt) || 0;
  return !lt || (Number(remote.updatedAt) || 0) > lt;
}
function showLoginChecking(){
  document.getElementById('lockError').style.display = 'none';
  document.getElementById('lockScreen').style.display = 'flex';
  document.getElementById('appRoot').style.display = 'none';
  ['lockPasswordArea','lockPatternArea'].forEach(id=> document.getElementById(id).style.display='none');
  document.getElementById('lockCheckingArea').style.display = 'block';
}
// صفحة تسجيل الدخول لازم تكون أول حاجة تظهر على أي جهاز، قبل أي بيانات
async function checkLockOnStartup(){
  loadLockConfig();
  if(window.__MSR_ENC_UNLOCKED && lockConfig.enabled && lockConfig.method){ startApp(); return; } // اتفتح بكلمة التشفير: منطلبش القفل تاني

  // جهاز عليه قفل مفعّل: صفحة الدخول فورًا
  if(lockConfig.enabled && lockConfig.method){
    showLockGate();
    // نحدّث بيانات الدخول من حسابك لو اتغيّرت من جهاز تاني
    fetchRemoteLock().then(remote=>{
      if(remote === null){ pushLockToDb(); return; } // أول مرة: نرفع إعداد القفل لحسابك عشان باقي الأجهزة
      if(!remote) return;
      const beforeMethod = lockConfig.method, beforeEnabled = !!lockConfig.enabled;
      const result = reconcileLock(remote);
      if(result !== 'applied' || _appStarted) return;
      if(!(lockConfig.enabled && lockConfig.method)){ startApp(); return; }
      // نفس الطريقة (نقش ← نقش): منعيدش بناء الشبكة عشان ما نبوّظش رسمتك، الفحص بيقرا القفل الحالي دايمًا
      if(lockConfig.method !== beforeMethod || !beforeEnabled) showLockGate();
    });
    return;
  }

  // مفيش قفل على الجهاز ده (غالبًا جهاز جديد): نظهر صفحة الدخول ونستنى إعداد الدخول من حسابك
  // قبل ما نعرض أي بيانات، عشان ما يظهرش محتوى التطبيق قبل تسجيل الدخول
  showLoginChecking();
  const TIMEOUT = '__timeout__';
  const remotePromise = fetchRemoteLock();
  const first = await Promise.race([remotePromise, new Promise(r=> setTimeout(()=> r(TIMEOUT), 4000))]);
  if(first && first !== TIMEOUT && first.enabled && first.method){
    if(shouldApplyRemoteOnFreshStart(first)){
      applyRemoteLock(first);
      showLockGate();
      return;
    }
    pushLockToDb(); // الجهاز هو الأحدث (قفل متقفل): نحدّث الحساب
  }
  startApp();
  if(first === TIMEOUT){
    // النت بطيء: لو القفل ظهر بعد كده نفعّله فورًا
    remotePromise.then(remote=>{
      if(remote && remote.enabled && remote.method && shouldApplyRemoteOnFreshStart(remote)){ applyRemoteLock(remote); showLockGate(); }
    });
  }
}
function showLockGate(){
  document.getElementById('lockCheckingArea').style.display = 'none';
  document.getElementById('lockError').style.display = 'none';
  document.getElementById('lockScreen').style.display = 'flex';
  document.getElementById('appRoot').style.display = 'none';
  ['lockPasswordArea','lockPatternArea'].forEach(id=> document.getElementById(id).style.display='none');
  const _bb = document.getElementById('lockBackupBox'); if(_bb) _bb.style.display = 'none';
  const _bl = document.getElementById('lockBackupLink'); if(_bl) _bl.style.display = lockConfig.backupHash ? 'inline-block' : 'none';
  if(lockConfig.method === 'password'){
    document.getElementById('lockPasswordArea').style.display = 'block';
    setTimeout(()=>{ const i=document.getElementById('lockPasswordInput'); if(i) i.focus(); }, 80);
  } else if(lockConfig.method === 'pattern'){
    document.getElementById('lockPatternArea').style.display = 'block';
    buildPatternGrid('lockPatternGrid', (seq)=>{
      if(seq.length < 4){ showLockError('النقش لازم يكون 4 نقط على الأقل'); return; }
      if(simpleHash(seq.join(',')) === lockConfig.patternHash){
        noteLockSuccess();
        startApp();
      } else {
        showLockError('النقش غير صحيح، حاول تاني');
        noteLockFail();
      }
    });
  }
  updateLockOfflineHint(); // بعد ما شاشة القفل تظهر فعلًا
}
function showLockError(msg){
  const el = document.getElementById('lockError');
  el.textContent = msg;
  el.style.display = 'block';
}
function attemptUnlockPassword(){
  const input = document.getElementById('lockPasswordInput');
  const val = input.value;
  if(!val){ showLockError('اكتب كلمة المرور'); return; }
  const ok = simpleHash(val) === lockConfig.passwordHash || simpleHash(val.trim()) === lockConfig.passwordHash
    || (!!lockConfig.backupHash && (simpleHash(val) === lockConfig.backupHash || simpleHash(val.trim()) === lockConfig.backupHash));
  if(ok){
    input.value = '';
    noteLockSuccess();
    startApp();
  } else {
    input.value = '';
    input.focus();
    showLockError('كلمة المرور غير صحيحة، حاول تاني');
    noteLockFail();
  }
}
// ===== كلمة المرور الاحتياطية (تفتح التطبيق لو نسيت النقش أو كلمة المرور الأساسية) =====
function toggleLockBackup(){
  const b = document.getElementById('lockBackupBox'); if(!b) return;
  const open = b.style.display === 'none';
  b.style.display = open ? 'block' : 'none';
  document.getElementById('lockError').style.display = 'none';
  if(open) setTimeout(()=>{ const i = document.getElementById('lockBackupInput'); if(i) i.focus(); }, 60);
}
function attemptUnlockBackup(){
  const input = document.getElementById('lockBackupInput');
  const val = input.value;
  if(!val){ showLockError('اكتب كلمة المرور الاحتياطية'); return; }
  if(lockConfig.backupHash && (simpleHash(val) === lockConfig.backupHash || simpleHash(val.trim()) === lockConfig.backupHash)){
    input.value = '';
    noteLockSuccess();
    startApp();
    showToast('اتفتح بكلمة المرور الاحتياطية — لو نسيت النقش/كلمة المرور غيّرهم من الإعدادات', true);
  } else {
    input.value = '';
    input.focus();
    showLockError('كلمة المرور الاحتياطية غير صحيحة');
    noteLockFail();
  }
}
// ===== شبكة النقش (3×3) - بالضغط والسحب بين النقط =====
function buildPatternGrid(containerId, onComplete){
  const grid = document.getElementById(containerId);
  grid.innerHTML = '';
  grid.classList.add('pattern-grid');
  const svgNS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(svgNS,'svg');
  svg.setAttribute('class','pattern-lines');
  const poly = document.createElementNS(svgNS,'polyline');
  poly.setAttribute('fill','none');
  poly.setAttribute('stroke-linecap','round');
  poly.setAttribute('stroke-linejoin','round');
  poly.style.stroke = 'var(--accent)';
  poly.style.strokeWidth = '6';
  poly.style.opacity = '.75';
  svg.appendChild(poly);
  grid.appendChild(svg);

  const dots = [];
  for(let i=0;i<9;i++){
    const cell = document.createElement('div');
    cell.className = 'pattern-cell';
    const dot = document.createElement('div');
    dot.className = 'pattern-dot';
    cell.appendChild(dot);
    grid.appendChild(cell);
    dots.push(dot);
  }

  let seq = [], dragging = false, centers = [], gridRect = null, last = null, pid = null;
  const HIT_RADIUS = 30;

  function computeCenters(){
    gridRect = grid.getBoundingClientRect();
    svg.setAttribute('viewBox', '0 0 ' + gridRect.width + ' ' + gridRect.height);
    svg.setAttribute('preserveAspectRatio', 'none');
    centers = dots.map(d=>{
      const r = d.getBoundingClientRect();
      return { x: r.left + r.width/2 - gridRect.left, y: r.top + r.height/2 - gridRect.top };
    });
  }
  function reset(){
    seq = [];
    dots.forEach(d=> d.classList.remove('active'));
    poly.setAttribute('points','');
  }
  function checkPoint(x,y){
    for(let i=0;i<9;i++){
      if(seq.includes(i)) continue;
      const dx = x - centers[i].x, dy = y - centers[i].y;
      if(dx*dx + dy*dy <= HIT_RADIUS*HIT_RADIUS){
        seq.push(i);
        dots[i].classList.add('active');
      }
    }
  }
  function drawLine(cur){
    const pts = seq.map(i=> centers[i].x + ',' + centers[i].y);
    if(cur) pts.push(cur.x + ',' + cur.y);
    poly.setAttribute('points', pts.join(' '));
  }
  function localPoint(e){
    /* 8447: نقطة الإصبع بتتحصر جوه المربع عشان الخط ما يخرجش برّه النقط */
    return { x: Math.min(gridRect.width, Math.max(0, e.clientX - gridRect.left)), y: Math.min(gridRect.height, Math.max(0, e.clientY - gridRect.top)) };
  }

  grid.onpointerdown = (e)=>{
    e.preventDefault();
    reset();
    computeCenters();
    dragging = true;
    pid = e.pointerId;
    try{ grid.setPointerCapture(e.pointerId); }catch(_){}
    const p = localPoint(e);
    last = p;
    checkPoint(p.x, p.y);
    drawLine(p);
  };
  grid.onpointermove = (e)=>{
    if(!dragging || e.pointerId !== pid) return;
    e.preventDefault();
    const p = localPoint(e);
    // نفحص نقاط وسيطة عشان ما نفوتش نقطة لو الحركة سريعة
    const steps = 8;
    for(let k=1;k<=steps;k++){
      checkPoint(last.x + (p.x-last.x)*k/steps, last.y + (p.y-last.y)*k/steps);
    }
    last = p;
    drawLine(p);
  };
  const finish = (e)=>{
    if(!dragging) return;
    if(e && e.pointerId !== undefined && e.pointerId !== pid) return;
    dragging = false;
    try{ grid.releasePointerCapture(pid); }catch(_){}
    const result = seq.slice();
    drawLine(null);
    setTimeout(reset, 450);
    if(result.length) onComplete(result);
  };
  grid.onpointerup = finish;
  grid.onpointercancel = finish;
  grid.oncontextmenu = (e)=> e.preventDefault();
  // حماية إضافية: ممنوع أي سكرول أو سحب للصفحة وإصبعك على النقش
  const stopTouch = (e)=>{ if(e.cancelable) e.preventDefault(); };
  grid.addEventListener('touchstart', stopTouch, {passive:false});
  grid.addEventListener('touchmove', stopTouch, {passive:false});
  grid.addEventListener('touchend', stopTouch, {passive:false});
}

// ===== إعداد القفل من داخل الإعدادات =====
function refreshLockSettingsUI(){
  const toggle = document.getElementById('lockEnabledToggle');
  const area = document.getElementById('lockMethodArea');
  if(!toggle) return;
  toggle.checked = !!lockConfig.enabled;
  area.style.display = lockConfig.enabled ? 'block' : 'none';
  Array.from(document.getElementById('optLockMethod').children).forEach(el=>{
    el.classList.toggle('active', el.dataset.val === lockConfig.method);
  });
  refreshBackupPwUI();
}
function refreshBackupPwUI(){
  const st = document.getElementById('backupPwStatus'); if(!st) return;
  const has = !!lockConfig.backupHash;
  st.textContent = has ? '✅ كلمة المرور الاحتياطية متسجّلة (اكتب واحدة جديدة تحت لو عايز تغيّرها)' : '⚠️ لسه مفيش كلمة مرور احتياطية — سجّل واحدة عشان لو نسيت النقش/كلمة المرور';
  st.style.color = has ? 'var(--accent-dark)' : 'var(--expense)';
  const rm = document.getElementById('backupPwRemoveBtn'); if(rm) rm.style.display = has ? 'inline-block' : 'none';
}
function setupBackupPassword(){
  const val = document.getElementById('backupPwInput').value.trim();
  const conf = document.getElementById('backupPwConfirm').value.trim();
  if(!lockConfig.method){ showToast('اختار كلمة مرور أو نقش الأول وبعدها سجّل الاحتياطية', false); return; }
  if(!val || val.length < 4){ showToast('اكتب كلمة مرور احتياطية 4 حروف/أرقام على الأقل', false); return; }
  if(val !== conf){ showToast('كلمتا المرور غير متطابقتين، أعد الكتابة', false); return; }
  if(lockConfig.method === 'password' && simpleHash(val) === lockConfig.passwordHash){ showToast('الاحتياطية لازم تختلف عن كلمة المرور الأساسية', false); return; }
  lockConfig.backupHash = simpleHash(val);
  saveLockConfig();
  document.getElementById('backupPwInput').value = '';
  document.getElementById('backupPwConfirm').value = '';
  refreshBackupPwUI();
  showToast('تم حفظ كلمة المرور الاحتياطية ✅', true);
}
function removeBackupPassword(){
  lockConfig.backupHash = null;
  saveLockConfig();
  refreshBackupPwUI();
  showToast('اتحذفت كلمة المرور الاحتياطية', true);
}
function onLockEnabledToggle(){
  const checked = document.getElementById('lockEnabledToggle').checked;
  if(!checked){
    lockConfig.enabled = false;
    saveLockConfig();
    showToast('تم إيقاف قفل التطبيق', true);
  }
  document.getElementById('lockMethodArea').style.display = checked ? 'block' : 'none';
}
let _patternSetupFirst = null;
function chooseLockMethod(method){
  Array.from(document.getElementById('optLockMethod').children).forEach(el=>{
    el.classList.toggle('active', el.dataset.val === method);
  });
  document.getElementById('setupPasswordArea').style.display = method==='password' ? 'block' : 'none';
  document.getElementById('setupPatternArea').style.display = method==='pattern' ? 'block' : 'none';
  if(method === 'pattern'){
    _patternSetupFirst = null;
    document.getElementById('setupPatternHint').textContent = 'ارسم النقش (4 نقط على الأقل)';
    buildPatternGrid('setupPatternGrid', (seq)=>{
      const hint = document.getElementById('setupPatternHint');
      if(seq.length < 4){
        hint.textContent = 'لازم 4 نقط على الأقل، حاول تاني';
        _patternSetupFirst = null;
        return;
      }
      const key = seq.join(',');
      if(_patternSetupFirst === null){
        _patternSetupFirst = key;
        hint.textContent = 'ارسم النقش مرة تانية للتأكيد';
        return;
      }
      if(_patternSetupFirst !== key){
        _patternSetupFirst = null;
        hint.textContent = '❌ النقشين مش متطابقين، ابدأ من الأول';
        return;
      }
      lockConfig.enabled = true;
      lockConfig.method = 'pattern';
      lockConfig.patternHash = simpleHash(key);
      saveLockConfig();
      _patternSetupFirst = null;
      hint.textContent = '✅ تم حفظ النقش';
      refreshBackupPwUI();
      showToast(lockConfig.backupHash ? 'تم تفعيل قفل النقش' : 'تم تفعيل قفل النقش — سجّل كمان كلمة مرور احتياطية من تحت', true);
    });
  }
}
function togglePasswordVisibility(show){
  ['setupPasswordInput','setupPasswordConfirm'].forEach(id=>{
    const el = document.getElementById(id);
    if(el) el.type = show ? 'text' : 'password';
  });
}
function setupPasswordLock(){
  const val = document.getElementById('setupPasswordInput').value.trim();
  const confirmVal = document.getElementById('setupPasswordConfirm').value.trim();
  if(!val || val.length < 3){
    showToast('اكتب كلمة مرور 3 حروف/أرقام على الأقل', false);
    return;
  }
  if(val !== confirmVal){
    showToast('كلمتا المرور غير متطابقتين، أعد الكتابة', false);
    return;
  }
  if(lockConfig.backupHash && simpleHash(val) === lockConfig.backupHash){
    showToast('كلمة المرور الأساسية لازم تختلف عن الاحتياطية', false);
    return;
  }
  lockConfig.enabled = true;
  lockConfig.method = 'password';
  lockConfig.passwordHash = simpleHash(val);
  saveLockConfig();
  document.getElementById('setupPasswordInput').value = '';
  document.getElementById('setupPasswordConfirm').value = '';
  refreshBackupPwUI();
  showToast(lockConfig.backupHash ? 'تم تفعيل قفل كلمة المرور — هيظهر عند فتح التطبيق المرة الجاية' : 'تم تفعيل قفل كلمة المرور — سجّل كمان كلمة مرور احتياطية من تحت', true);
}


let _appStarted = false;
let _appStartedAt = 0;
function startApp(){
  document.getElementById('lockScreen').style.display = 'none';
  document.getElementById('appRoot').style.display = 'block';
  if(_appStarted) return; // لو التطبيق اشتغل قبل كده (قفل ظهر بعد التشغيل) منعيدش التهيئة
  _appStarted = true;
  _appStartedAt = Date.now();
  loadSettings();
  load();
  playEnter(document.getElementById('months'));
  playEnter(document.getElementById('homeExtras'));
  renderMonths();
  initSync();
  document.getElementById('newGroupIconGrid').innerHTML = buildIconGrid('newGroupIconInput','📁');
  refreshLockSettingsUI();
  loadBackupCfg();
  updateBackupSummary();
  initBackupScheduler();
  if(typeof window.__afterStart === 'function'){ try{ window.__afterStart(); }catch(e){} }
  checkImportFromLink();
}

checkLockOnStartup();
try{ goldLiveRefresh(false); }catch(e){}
window.addEventListener('online', function(){ try{ goldLiveRefresh(false); }catch(e){} });
document.addEventListener('visibilitychange', function(){ try{ if(document.visibilityState === 'visible') autoIncRefresh(); }catch(e){} });
document.addEventListener('visibilitychange', function(){ try{ if(document.visibilityState === 'visible' && _appStarted) grpCarrySync(false); }catch(e){} });
document.addEventListener('visibilitychange', function(){ try{ if(document.visibilityState === 'visible') goldLiveRefresh(false); }catch(e){} });
setInterval(function(){ try{ if(document.visibilityState === 'visible' && navigator.onLine) goldLiveRefresh(false); }catch(e){} }, 60 * 1000);
setInterval(function(){ try{ if(document.visibilityState === 'visible' && navigator.onLine && goldScreenOpen()) goldTick(); }catch(e){} }, 6 * 1000);
