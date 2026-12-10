(function(){
  var KEYK = 'masrofati_ai_gkey', MODK = 'masrofati_ai_gmodel', DEFMOD = 'gemini-flash-latest';
  /* 8364: بحث جوجل + ذكاء اصطناعي تاني (متوافق مع OpenAI) */
  var SRCHK = 'masrofati_ai_search', P2K = 'masrofati_ai_p2', P2KEY = 'masrofati_ai_p2key', P2MOD = 'masrofati_ai_p2model', P2URL = 'masrofati_ai_p2url', P3K = 'masrofati_ai_p3', P3KEY = 'masrofati_ai_p3key', P3MOD = 'masrofati_ai_p3model', P3URL = 'masrofati_ai_p3url', P4K = 'masrofati_ai_p4', P4KEY = 'masrofati_ai_p4key', P4MOD = 'masrofati_ai_p4model', P4URL = 'masrofati_ai_p4url', AUTOK = 'masrofati_ai_auto', TAVK = 'masrofati_ai_tavkey';
  var P2PRE = {
    groq: {name: 'Groq', base: 'https://api.groq.com/openai/v1', model: 'openai/gpt-oss-120b'},
    openrouter: {name: 'OpenRouter', base: 'https://openrouter.ai/api/v1', model: 'openrouter/free'},
    mistral: {name: 'Mistral', base: 'https://api.mistral.ai/v1', model: 'mistral-small-latest'},
    cerebras: {name: 'Cerebras', base: 'https://api.cerebras.ai/v1', model: 'gpt-oss-120b'},
    deepseek: {name: 'DeepSeek', base: 'https://api.deepseek.com/v1', model: 'deepseek-chat'},
    custom: {name: 'ذكاء اصطناعي إضافي', base: '', model: ''}
  };
  var P2NOTE = {
    groq: 'مفتاح مجاني من console.groq.com/keys (بحساب Google). بيشتغل لوحده لو Gemini وقع أو حصته خلصت، وبيظهر زر «🔁 رأي تاني» تحت كل رد.<br>تنبيه: بيانات مصروفاتك بتتبعت للخدمة دي كمان لما تستخدمها.',
    openrouter: 'مفتاح من openrouter.ai/keys. الموديل openrouter/free بيختار موديل مجاني متاح لوحده. اضغط على خانة الموديل تظهرلك قايمة جاهزة (Gemini وClaude بيقروا صور الفواتير). بيشتغل لوحده لو Gemini وقع، وبيظهر زر «🔁 رأي تاني» تحت كل رد.<br>تنبيه: بيانات مصروفاتك بتتبعت للخدمة دي كمان لما تستخدمها.',
    mistral: 'مفتاح من console.mistral.ai/api-keys (فيه خطة تجريبية مجانية بحدود). لو الموديل اترفض غيّر اسمه من الخانة. بيشتغل لوحده لو اللي قبله وقع، وبيظهر زر «🔁 رأي تاني» تحت كل رد.<br>تنبيه: بيانات مصروفاتك بتتبعت للخدمة دي كمان لما تستخدمها.',
    cerebras: 'مفتاح من cloud.cerebras.ai (فيه خطة مجانية بحدود). لو الموديل اترفض غيّر اسمه من الخانة. بيشتغل لوحده لو اللي قبله وقع، وبيظهر زر «🔁 رأي تاني» تحت كل رد.<br>تنبيه: بيانات مصروفاتك بتتبعت للخدمة دي كمان لما تستخدمها.',
    deepseek: 'مفتاح من platform.deepseek.com (مدفوع بس رخيص جدًا). بيشتغل لوحده لو اللي قبله وقع، وبيظهر زر «🔁 رأي تاني» تحت كل رد.<br>تنبيه: بيانات مصروفاتك بتتبعت للخدمة دي كمان لما تستخدمها.',
    custom: 'أي خدمة متوافقة مع OpenAI (عنوانها بيخلص بـ /v1 زي Mistral أو DeepSeek أو Together). بيشتغل لوحده لو Gemini وقع، وبيظهر زر «🔁 رأي تاني» تحت كل رد.<br>تنبيه: بيانات مصروفاتك بتتبعت للخدمة دي كمان لما تستخدمها.'
  };
  var hist = [], busy = false, pendImg = null, started = false;
  function $(id){ return document.getElementById(id); }
  function lsGet(k, d){ try{ return localStorage.getItem(k) || d; }catch(e){ return d; } }
  function lsSet(k, v){ try{ localStorage.setItem(k, v); }catch(e){} }
  /* ٨٣٦٩: وضع توفير الحصص — البحث والرأي التلقائي مقفولين افتراضيًا (مرة واحدة بس، وتقدر تفعّلهم بعد كده) */
  if(lsGet('masrofati_ai_lean_v1', '') !== '1'){ lsSet(SRCHK, '0'); lsSet(AUTOK, '0'); lsSet('masrofati_ai_lean_v1', '1'); }
  function esc(t){ return String(t).replace(/[&<>"]/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
  function toast(m, ok){ try{ showToast(m, ok); }catch(e){} }
  function endScroll(){ var b = $('aiMsgs'); setTimeout(function(){ b.scrollTop = b.scrollHeight; }, 30); }
  function norm(t){ return String(t || '').replace(/[\u064B-\u0652]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/\bال/g, '').replace(/\s+/g, ' ').trim().toLowerCase(); }

  /* ===== إعدادات المساعد (Gemini + بحث جوجل + الذكاء التاني) ===== */
  function pcfg(k, kk, km, ku, slot){
    var id = lsGet(k, ''), pre = P2PRE[id], key = lsGet(kk, ''); if(!pre || !key) return null;
    var base = String(id === 'custom' ? lsGet(ku, '') : pre.base).replace(/\/+$/, ''), model = lsGet(km, '') || pre.model;
    if(!/^https?:\/\//i.test(base) || !model) return null;
    return {id: id, name: pre.name, base: base, key: key, model: model, slot: slot};
  }
  function p2cfg(){ return pcfg(P2K, P2KEY, P2MOD, P2URL, 2); }
  function p3cfg(){ return pcfg(P3K, P3KEY, P3MOD, P3URL, 3); }
  function p4cfg(){ return pcfg(P4K, P4KEY, P4MOD, P4URL, 4); }
  function loadSet(){
    $('aiKey').value = lsGet(KEYK, ''); $('aiModel').value = lsGet(MODK, DEFMOD);
    $('aiTav').value = lsGet(TAVK, ''); $('aiSearch').checked = lsGet(SRCHK, '0') === '1'; $('aiAuto').checked = lsGet(AUTOK, '0') === '1'; $('aiSaveChat').checked = lsGet('masrofati_ai_savechat', '1') !== '0';
    $('aiP2').value = lsGet(P2K, ''); $('aiP2Key').value = lsGet(P2KEY, ''); $('aiP2Model').value = lsGet(P2MOD, ''); $('aiP2Url').value = lsGet(P2URL, '');
    window.aiP2Change(true);
    $('aiP3').value = lsGet(P3K, ''); $('aiP3Key').value = lsGet(P3KEY, ''); $('aiP3Model').value = lsGet(P3MOD, ''); $('aiP3Url').value = lsGet(P3URL, '');
    window.aiP3Change(true);
    $('aiP4').value = lsGet(P4K, ''); $('aiP4Key').value = lsGet(P4KEY, ''); $('aiP4Model').value = lsGet(P4MOD, ''); $('aiP4Url').value = lsGet(P4URL, '');
    window.aiP4Change(true);
    $('aiVoiceOut').checked = lsGet('masrofati_ai_voiceout', '0') === '1';
    $('aiAutoMic').checked = lsGet('masrofati_ai_automic', '1') === '1';
  }
  /* 8444: مزامنة أسماء ومفاتيح الذكاء الاصطناعي مع الحساب (موبايل ↔ كمبيوتر) */
  var CFGAT = 'masrofati_ai_cfg_at';
  var CFGKEYS = [KEYK, MODK, P2K, P2KEY, P2MOD, P2URL, P3K, P3KEY, P3MOD, P3URL, P4K, P4KEY, P4MOD, P4URL, TAVK];
  function cfgVals(){ var v = {}; CFGKEYS.forEach(function(k){ var x = lsGet(k, ''); if(x) v[k] = x; }); return v; }
  function cfgSnap(){ return JSON.stringify(cfgVals()); }
  /* 8446: الإعدادات بتتحسب «حقيقية» بس لو فيها مفتاح API واحد على الأقل (الموديل الافتراضي لوحده مش بيتزامن ولا بيمسح حاجة) */
  var CFGAPIK = [KEYK, P2KEY, P3KEY, P4KEY];
  function hasApi(v){ return CFGAPIK.some(function(k){ return !!(v && v[k]); }); }
  window.__aiCfgGet = function(){ var v = cfgVals(); if(!hasApi(v)) return null; return {at: Number(lsGet(CFGAT, '0')) || 0, v: v}; };
  window.__aiCfgSet = function(o){
    if(!o || !o.v || typeof o.v !== 'object' || !hasApi(o.v)) return 'none';
    var lat = Number(lsGet(CFGAT, '0')) || 0, rat = Number(o.at) || 0, mine = cfgVals();
    if(hasApi(mine) && lat > rat) return 'local-newer';
    /* دمج بس: بنكتب القيم اللي في الحساب، وعمره ما بيمسح حاجة موجودة على الجهاز */
    var merged = {}, k; for(k in mine) merged[k] = mine[k];
    CFGKEYS.forEach(function(q){ var x = o.v[q]; if(typeof x === 'string' && x) merged[q] = x; });
    if(JSON.stringify(merged) === JSON.stringify(mine)){ if(rat > lat) lsSet(CFGAT, String(rat)); return 'same'; }
    CFGKEYS.forEach(function(q){ if(merged[q] !== mine[q]) lsSet(q, merged[q]); });
    lsSet(CFGAT, String(rat || Date.now()));
    try{ if($('aiOv').classList.contains('open')) loadSet(); }catch(e){}
    return 'applied';
  };
  function saveSet(){
    var before = cfgSnap();
    saveSetRaw();
    if(cfgSnap() !== before && hasApi(cfgVals())){ lsSet(CFGAT, String(Date.now())); try{ if(typeof window.__onDataSaved === 'function') window.__onDataSaved(); }catch(e){} }
  }
  /* مرة واحدة: لو على الجهاز مفاتيح قديمة ما اتزامنتش، نرفعها أول ما الحساب يكون متصل */
  (function(){ var n = 0, t = setInterval(function(){ n++; var u = null; try{ u = cloud && cloud.user; }catch(e){}
    if(u){ clearInterval(t); if(!lsGet(CFGAT, '') && hasApi(cfgVals())){ lsSet(CFGAT, String(Date.now())); try{ window.__onDataSaved(); }catch(e){} } }
    else if(n > 20) clearInterval(t); }, 4000); })();
  /* 8445: زرار «مزامنة الذكاء الاصطناعي» جوه إعدادات المساعد (سحب أو رفع + تأكيد إن الحساب فيه الإعدادات) */
  async function readRemoteAi(){
    var remote = await cloudGetDoc(false);
    if(!remote || !remote.blob) return null;
    var res = await decodeTransferCode(remote.blob);
    return (res && res.ok && res.ai && res.ai.v && hasApi(res.ai.v)) ? res.ai : null;
  }
  function cnt(o){ return o && o.v ? Object.keys(o.v).length : 0; }
  window.aiCloudSync = async function(){
    var out = $('aiSyncOut'), btn = $('aiSyncBtn');
    function say(t, ok){ out.style.display = 'block'; out.textContent = t; out.style.color = ok === false ? '#c0392b' : (ok ? '#0b7a55' : ''); }
    var cl = null; try{ cl = cloud; }catch(e){}
    if(!cl || !cl.user){ say('سجّل دخول الأول: الإعدادات ← «الحساب والمزامنة بين الأجهزة».', false); return; }
    if(!navigator.onLine){ say('مفيش نت دلوقتي.', false); return; }
    if(btn) btn.disabled = true; say('🔄 بيتزامن…');
    try{
      var ra = await readRemoteAi(), mine = cfgVals(), mk = hasApi(mine) ? Object.keys(mine).length : 0, rk = cnt(ra);
      var lat = Number(lsGet(CFGAT, '0')) || 0, rat = ra ? (Number(ra.at) || 0) : 0;
      if(!rk && !mk){ say('مفيش إعدادات ذكاء اصطناعي لا على الجهاز ده ولا في الحساب. على الجهاز اللي عليه المفاتيح اضغط «حفظ» وبعدها «مزامنة».', false); return; }
      if(rk && mk && JSON.stringify(ra.v) === JSON.stringify(mine)){ say('✅ متطابقة: الجهاز والحساب فيهم نفس الإعدادات (' + rk + ' بند).', true); return; }
      if(rk && (!mk || rat >= lat)){
        window.__aiCfgSet(ra); loadSet();
        say('✅ اتسحبت إعدادات الذكاء الاصطناعي من حسابك (' + rk + ' بند).', true); return;
      }
      /* رفع: الجهاز فيه إعدادات والحساب مفيهوش أو أقدم */
      var n = 0, got = 0;
      for(n = 0; n < 2 && !got; n++){
        if(!lat){ lsSet(CFGAT, String(Date.now())); lat = 1; }
        try{ window.__onDataSaved(); }catch(e){}
        await cloudSync('manual');
        if(cl.pendingChoice){ say('ظهرتلك رسالة اختيار بين بيانات الجهاز والحساب. اختار منها وبعدين اضغط «مزامنة» تاني.', false); return; }
        if(cl.lastError){ say('⚠️ ' + cl.lastError, false); return; }
        var chk = await readRemoteAi(); got = cnt(chk);
      }
      if(got){ say('✅ اترفعت إعدادات الذكاء الاصطناعي للحساب (' + got + ' بند). افتح التطبيق على الجهاز التاني واضغط «مزامنة» هنا.', true); }
      else { say('⚠️ المزامنة خلصت بس الحساب لسه مفيهوش الإعدادات. اضغط «حفظ» وجرّب تاني.', false); }
    }catch(e){
      say('⚠️ حصلت مشكلة في المزامنة' + (e && (e.code || e.message) ? ' (' + (e.code || e.message) + ')' : '') + '.', false);
    }finally{ if(btn) btn.disabled = false; }
  };
  function saveSetRaw(){
    lsSet(KEYK, $('aiKey').value.trim()); lsSet(MODK, $('aiModel').value.trim() || DEFMOD);
    lsSet(TAVK, $('aiTav').value.trim()); lsSet(SRCHK, $('aiSearch').checked ? '1' : '0'); lsSet(AUTOK, $('aiAuto').checked ? '1' : '0'); lsSet('masrofati_ai_savechat', $('aiSaveChat').checked ? '1' : '0'); chatSave();
    lsSet(P2K, $('aiP2').value); lsSet(P2KEY, $('aiP2Key').value.trim()); lsSet(P2MOD, $('aiP2Model').value.trim()); lsSet(P2URL, $('aiP2Url').value.trim());
    lsSet(P3K, $('aiP3').value); lsSet(P3KEY, $('aiP3Key').value.trim()); lsSet(P3MOD, $('aiP3Model').value.trim()); lsSet(P3URL, $('aiP3Url').value.trim());
    lsSet(P4K, $('aiP4').value); lsSet(P4KEY, $('aiP4Key').value.trim()); lsSet(P4MOD, $('aiP4Model').value.trim()); lsSet(P4URL, $('aiP4Url').value.trim());
  }
  window.aiP2Change = function(keep){
    var id = $('aiP2').value, pre = P2PRE[id];
    $('aiP2Box').style.display = pre ? 'block' : 'none';
    $('aiP2UrlBox').style.display = id === 'custom' ? 'block' : 'none';
    if(!pre) return;
    var m = $('aiP2Model'); m.placeholder = pre.model || 'اسم الموديل'; if(id === 'openrouter') m.setAttribute('list', 'orModels'); else m.removeAttribute('list');
    if(keep !== true){ var defs = Object.keys(P2PRE).map(function(k){ return P2PRE[k].model; }); if(!m.value || defs.indexOf(m.value) > -1) m.value = pre.model; }
    $('aiP2Note').innerHTML = P2NOTE[id];
  };
  window.aiP3Change = function(keep){
    var id = $('aiP3').value, pre = P2PRE[id];
    $('aiP3Box').style.display = pre ? 'block' : 'none';
    $('aiP3UrlBox').style.display = id === 'custom' ? 'block' : 'none';
    if(!pre) return;
    var m = $('aiP3Model'); m.placeholder = pre.model || 'اسم الموديل'; if(id === 'openrouter') m.setAttribute('list', 'orModels'); else m.removeAttribute('list');
    if(keep !== true){ var defs = Object.keys(P2PRE).map(function(k){ return P2PRE[k].model; }); if(!m.value || defs.indexOf(m.value) > -1) m.value = pre.model; }
    $('aiP3Note').innerHTML = P2NOTE[id].replace('رأي تاني', 'رأي تالت');
  };
  window.aiP4Change = function(keep){
    var id = $('aiP4').value, pre = P2PRE[id];
    $('aiP4Box').style.display = pre ? 'block' : 'none';
    $('aiP4UrlBox').style.display = id === 'custom' ? 'block' : 'none';
    if(!pre) return;
    var m = $('aiP4Model'); m.placeholder = pre.model || 'اسم الموديل'; if(id === 'openrouter') m.setAttribute('list', 'orModels'); else m.removeAttribute('list');
    if(keep !== true){ var defs = Object.keys(P2PRE).map(function(k){ return P2PRE[k].model; }); if(!m.value || defs.indexOf(m.value) > -1) m.value = pre.model; }
    $('aiP4Note').innerHTML = P2NOTE[id].replace('رأي تاني', 'رأي رابع');
  };
  window.aiOpen = function(){
    $('aiOv').classList.add('open');
    if(!started){ started = true; if(!chatRestore()) welcome(); }
    loadSet();
    endScroll();
    if(!lsGet(KEYK, '') && !p2cfg() && !p3cfg() && !p4cfg()){
      if(!noKeyHint){ noKeyHint = true; bubble('a', 'عشان أرد عليك محتاج مفتاح مجاني. دوس ⚙️ فوق وحط المفتاح.'); endScroll(); }
    }else if(lsGet('masrofati_ai_automic', '1') === '1' && !busy && !recOn && typeof window.aiMic === 'function'){
      window.aiMic();   // التحدث يفتح على طول (الضغطة على الروبوت هي اللي بتسمح للمتصفح)
    }
  };
  window.aiClose = function(){ $('aiOv').classList.remove('open'); try{ window.speechSynthesis.cancel(); }catch(e){} try{ if(typeof rec !== 'undefined' && rec) rec.abort(); }catch(e){} };
  window.aiToggleSet = function(){ $('aiSet').classList.toggle('open'); loadSet(); };
  window.aiSaveSet = function(){ saveSet(); $('aiSet').classList.remove('open'); toast('اتحفظت إعدادات المساعد ✅', true); };
  window.aiClear = function(){ chatSave(); hist = []; logEls = []; curId = null; $('aiHist').classList.remove('open'); $('aiMsgs').innerHTML = ''; welcome(); $('aiSet').classList.remove('open'); };

  /* ٨٣٧٠: حفظ المحادثات — بتتحفظ على الجهاز (ومشفّرة لو تشفير الجهاز شغّال) وبترجع لما تفتح المساعد */
  var CHATK = 'masrofati_ai_chat_v1', CHATS = 'masrofati_ai_chats_v1', SAVEK = 'masrofati_ai_savechat', logEls = [], noLog = false, saveT = null, curId = null;
  function saveOn(){ return lsGet(SAVEK, '1') !== '0'; }
  function plain(h){ var d = document.createElement('div'); d.innerHTML = h; return (d.textContent || '').replace(/📷/g, '').replace(/\s+/g, ' ').trim(); }
  function titleOf(log){ for(var i = 0; i < log.length; i++){ if(log[i].c === 'u'){ var x = plain(log[i].h); if(x) return x.slice(0, 40); } } return 'محادثة'; }
  function chatsRead(){
    try{ var o = JSON.parse(lsGet(CHATS, '') || 'null'); if(o && Array.isArray(o.chats)) return o; }catch(e){}
    var o2 = {v: 2, chats: []};
    try{ var old = JSON.parse(lsGet(CHATK, '') || 'null'); if(old && old.log && old.log.length) o2.chats.push({id: 'c' + (old.at || Date.now()), at: old.at || Date.now(), t: titleOf(old.log), log: old.log, hist: old.hist || []}); }catch(e){}
    return o2;
  }
  function chatsWrite(o){
    try{
      o.chats.sort(function(a, b){ return b.at - a.at; }); o.chats = o.chats.slice(0, 30);
      var s = JSON.stringify(o); while(s.length > 900000 && o.chats.length > 1){ o.chats.pop(); s = JSON.stringify(o); }
      localStorage.setItem(CHATS, s); try{ localStorage.removeItem(CHATK); }catch(e){}
    }catch(e){}
  }
  function chatSave(){
    clearTimeout(saveT);
    try{
      if(!saveOn()) return;
      var log = [];
      logEls.forEach(function(o){ if(!o.el.isConnected) return; var h = o.el.innerHTML.replace(/<img[^>]*>/g, '📷 '); if(!h.replace(/<[^>]*>/g, '').trim()) return; log.push({c: o.c, h: h, i: o.el.dataset.mid || ''}); });
      log = log.slice(-60);
      var all = chatsRead();
      if(!log.length){ if(curId){ all.chats = all.chats.filter(function(c){ return c.id !== curId; }); chatsWrite(all); } return; }
      var h2 = hist.slice(-40).map(function(m){ return {role: m.role, parts: (m.parts || []).filter(function(p){ return !p.inlineData; }), b: m.b}; }).filter(function(m){ return m.parts.length; });
      while(h2.length && (h2[0].role !== 'user' || h2[0].parts.some(function(p){ return p.functionResponse; }))) h2.shift();
      if(!curId) curId = 'c' + Date.now();
      var e = {id: curId, at: Date.now(), t: titleOf(log), log: log, hist: h2}, i = -1;
      all.chats.forEach(function(c, k){ if(c.id === curId) i = k; });
      if(i > -1) all.chats[i] = e; else all.chats.push(e);
      chatsWrite(all);
    }catch(e){}
  }
  function chatSaveSoon(){ clearTimeout(saveT); saveT = setTimeout(chatSave, 500); }
  function renderChat(c){
    hist = Array.isArray(c.hist) ? c.hist : []; curId = c.id;
    $('aiMsgs').innerHTML = ''; logEls = [];
    c.log.forEach(function(e){ var bb = bubble(e.c, e.h); if(e.i && bb.dataset.mid) bb.dataset.mid = e.i; });
    var s = document.createElement('div'); s.className = 'ai-sug';
    var b = document.createElement('button'); b.textContent = '🆕 محادثة جديدة'; b.onclick = function(){ window.aiClear(); }; s.appendChild(b);
    $('aiMsgs').appendChild(s); endScroll();
  }
  function chatRestore(){
    try{ if(!saveOn()) return false; var all = chatsRead(); all.chats.sort(function(a, b){ return b.at - a.at; }); var c = all.chats[0]; if(!c || !c.log || !c.log.length) return false; renderChat(c); return true; }catch(e){ return false; }
  }
  function histRender(){
    var box = $('aiHist'), all = chatsRead(); all.chats.sort(function(a, b){ return b.at - a.at; });
    box.innerHTML = '';
    var h = document.createElement('div'); h.className = 'ai-hhead'; var hb = document.createElement('button'); hb.className = 'ai-btn'; hb.textContent = '‹ رجوع'; hb.onclick = function(){ window.aiHistToggle(); }; var ht = document.createElement('h3'); ht.textContent = '🕘 المحادثات القديمة'; var hs = document.createElement('span'); hs.style.cssText = 'width:72px; flex:none;'; h.appendChild(hb); h.appendChild(ht); h.appendChild(hs); box.appendChild(h);
    var wrap = document.createElement('div'); wrap.className = 'ai-hbody'; box.appendChild(wrap);
    if(!all.chats.length){ var n = document.createElement('div'); n.className = 'ai-note'; n.textContent = 'مفيش محادثات محفوظة لسه.'; wrap.appendChild(n); return; }
    all.chats.forEach(function(c){
      var r = document.createElement('div'); r.className = 'ai-hr' + (c.id === curId ? ' cur' : '');
      var b = document.createElement('button'); b.className = 'ai-ht';
      var t1 = document.createElement('b'); t1.textContent = c.t || 'محادثة';
      var t2 = document.createElement('small'); var d = new Date(c.at); t2.textContent = d.toLocaleDateString('ar-EG') + ' ' + d.toLocaleTimeString('ar-EG', {hour: '2-digit', minute: '2-digit'}) + ' · ' + toArabicDigits(c.log.length) + ' رسالة';
      b.appendChild(t1); b.appendChild(t2); b.onclick = function(){ chatOpen(c.id); };
      var x = document.createElement('button'); x.className = 'ai-hx'; x.textContent = '✕'; x.setAttribute('aria-label', 'مسح المحادثة'); x.onclick = function(){ chatDel(c.id); };
      r.appendChild(b); r.appendChild(x); wrap.appendChild(r);
    });
    var ca = document.createElement('button'); ca.className = 'ai-btn'; ca.style.cssText = 'width:100%; margin-top:8px;'; ca.textContent = '🗑️ مسح كل المحادثات'; ca.onclick = function(){ chatDelAll(); }; wrap.appendChild(ca);
  }
  function chatOpen(id){
    if(busy){ toast('استنى المساعد يخلّص رده الأول', false); return; }
    chatSave(); var all = chatsRead(), c = all.chats.filter(function(x){ return x.id === id; })[0]; if(!c) return;
    renderChat(c); $('aiHist').classList.remove('open'); $('aiSet').classList.remove('open');
  }
  function chatReset(){ curId = null; hist = []; logEls = []; $('aiMsgs').innerHTML = ''; welcome(); }
  function chatDel(id){
    if(!confirm('تمسح المحادثة دي؟')) return;
    var all = chatsRead(); all.chats = all.chats.filter(function(c){ return c.id !== id; }); chatsWrite(all);
    if(id === curId) chatReset();
    histRender();
  }
  function chatDelAll(){
    if(!confirm('تمسح كل المحادثات المحفوظة؟')) return;
    try{ localStorage.removeItem(CHATS); localStorage.removeItem(CHATK); }catch(e){}
    chatReset(); histRender();
  }
  window.aiHistToggle = function(){ var p = $('aiHist'); $('aiSet').classList.remove('open'); if(p.classList.contains('open')){ p.classList.remove('open'); return; } chatSave(); histRender(); p.classList.add('open'); };
  try{ new MutationObserver(chatSaveSoon).observe($('aiMsgs'), {childList: true, subtree: true, characterData: true}); }catch(e){}
  document.addEventListener('visibilitychange', function(){ if(document.visibilityState === 'hidden') chatSave(); });
  var midN = 0;   /* 8442: لكل رسالة معرّف بيربطها بالمحادثة المخزّنة عشان التعديل والمسح */
  function bubble(cls, html){ var d = document.createElement('div'); d.className = 'ai-b ' + cls; d.innerHTML = html; $('aiMsgs').appendChild(d); if(!noLog && /^(u|a|a alt)$/.test(cls)){ d.dataset.mid = 'm' + Date.now().toString(36) + (++midN); logEls.push({c: cls, el: d}); } endScroll(); return d; }
  function fmtTxt(t){ return esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>'); }
  function welcome(){
    noLog = true; try{ welcome0(); }finally{ noLog = false; }
  }
  function welcome0(){
    bubble('a', 'أهلًا 👋 أنا مساعد مصروفاتك. اكتب صرفتك بجملة، أو صوّر الفاتورة، أو اسألني عن مصروفاتك والأموال والذهب والزكاة والتقارير وهجاوبك.' + (lsGet(SRCHK, '0') === '1' ? ' وأدوّر لك في جوجل لو محتاج معلومة حديثة.' : ''));
    var s = document.createElement('div'); s.className = 'ai-sug';
    ['حلّل مصروفات الشهر ده', 'كام زكاتي؟', 'وضع الذهب بتاعي', 'ملخص رأس المال', 'إزاي أوفّر؟'].forEach(function(t){ var b = document.createElement('button'); b.textContent = t; b.onclick = function(){ $('aiIn').value = t; aiSend(); }; s.appendChild(b); });
    $('aiMsgs').appendChild(s);
  }

  /* ===== بيانات المستخدم اللي بتتبعت للمساعد ===== */
  function groupsOf(mon){ var out = []; (function walk(nodes, path){ (nodes || []).forEach(function(n){ if(n && n.type === 'group'){ var p = path ? path + ' › ' + n.name : n.name; out.push({id: n.id, name: n.name, path: p}); walk(n.children, p); } }); })(mon && mon.groups, ''); return out; }
  function curMonthIdx(){ var now = new Date(); return (currentYear === now.getFullYear()) ? now.getMonth() : (typeof currentMonth === 'number' ? currentMonth : 0); }
  function monthLines(y, i, lim){
    var mon = (data[y] || {})[i]; if(!mon) return [];
    var rows = collectExpensesWithGroup(mon.groups || []).filter(function(e){ return e && e.type === 'expense'; });
    rows.sort(function(a, b){ return (b.date || 0) - (a.date || 0); });
    return rows.slice(0, lim).map(function(e){ return '- ' + e.name + ' | ' + fmt(Number(e.amount) || 0) + ' | ' + (e.date ? dateToInputValue(e.date) : '') + ' | ' + e.groupName + (e.counted === false ? ' | (مش محسوب)' : ''); });
  }
  /* ===== 8363: معلومات التطبيق كله للمساعد (أموال / رأس مال / ذهب / زكاة / تقارير) ===== */
  function aiExtraCtx(){
    var L = [], now = new Date(), PV = (window.MSR_PRIV && MSR_PRIV.get()) || {}, MK = PV.aiMask !== false, cnt = {};
    function nm(t, real){ if(!MK) return real; cnt[t] = (cnt[t] || 0) + 1; return t + ' ' + toArabicDigits(cnt[t]); }
    function S(fn){ try{ fn(); }catch(e){} }
    function D(v){ try{ var m = (typeof opsMs === 'function') ? opsMs(v) : new Date(v).getTime(); return m ? dateToInputValue(m) : ''; }catch(e){ return ''; } }
    S(function(){
      if(PV.aiRep === false) return;
      var ys = Object.keys(data).filter(function(k){ return /^\d{4}$/.test(k); }).sort(), rows = [];
      ys.forEach(function(y){ var inc = 0, exp = 0; for(var i = 0; i < 12; i++){ var mon = (data[y] || {})[i]; if(!mon) continue; inc += totalIncome(mon); exp += (mon.groups || []).reduce(function(s, g){ return s + nodeTotal(g); }, 0); } if(inc || exp) rows.push('- ' + y + ': دخل ' + fmt(inc) + ' / مصروفات ' + fmt(exp) + ' / الصافي ' + fmt(inc - exp)); });
      if(rows.length){ L.push('التقرير السنوي (إجمالي كل سنة):'); L = L.concat(rows); }
    });
    S(function(){
      if(PV.aiRep === false) return;
      var y = currentYear, mi = curMonthIdx(), mon = (data[y] || {})[mi]; if(!mon) return;
      var rows = collectExpensesWithGroup(mon.groups || []).filter(function(e){ return e && e.type === 'expense' && e.counted !== false; }), by = {}, tot = 0;
      rows.forEach(function(e){ var d = e.date ? dateToInputValue(e.date) : 'بدون تاريخ', a = Number(e.amount) || 0; by[d] = (by[d] || 0) + a; tot += a; });
      var ks = Object.keys(by).sort(), days = (y === now.getFullYear() && mi === now.getMonth()) ? now.getDate() : new Date(y, mi + 1, 0).getDate();
      L.push('التقرير اليومي لشهر ' + MONTHS[mi] + ': إجمالي ' + fmt(tot) + ' | متوسط الإنفاق اليومي ' + fmt(Math.round(tot / Math.max(1, days))) + (Number(mon.dailyLimit) > 0 ? ' | الحد اليومي ' + fmt(Number(mon.dailyLimit)) : ''));
      if(ks.length) L.push('إنفاق كل يوم: ' + ks.map(function(d){ return d + ' ' + fmt(by[d]); }).join('، '));
      var inc = (mon.incomeSources || []).map(function(x){ return nm('مصدر دخل', x.name || 'دخل') + ' ' + fmt(Number(x.amount) || 0) + (x.counted === false ? ' (مش محسوب)' : ''); });
      if(inc.length) L.push('مصادر دخل شهر ' + MONTHS[mi] + ': ' + inc.join('، '));
    });
    S(function(){
      if(PV.aiMoney === false) return;
      var t = capTotals();
      L.push('— رأس المال والأموال (بالجنيه): نقدي ' + fmt(t.cash) + ' | حسابات بنكية ' + fmt(t.bank) + ' | إجمالي الأموال (نقدي+بنوك) ' + fmt(t.money) + ' | ذهب بسعر البيع الحالي ' + fmt(t.gold) + ' (بسعر الشراء ' + fmt(t.goldBuy) + '، ' + fmt(Math.round((Number(t.grams) || 0) * 100) / 100) + ' جم) | إجمالي رأس المال ' + fmt(t.all) + ' | معاش متاح ' + fmt(t.pension) + ' (شهريًا ' + fmt(t.penMonthly) + ')');
    });
    S(function(){
      if(PV.aiMoney === false) return;
      var mo = capRaw().filter(function(x){ return capCatOf(x) === 'money'; }), rows = [], mi = 0;
      mo.slice(0, 40).forEach(function(x){
        var sub = capSubOf(x), kind = x.isCert ? 'شهادة' : (sub === 'bank' ? 'حساب' : (sub === 'pension' ? 'معاش' : 'نقدي')), nm0 = nm(kind, x.certName || x.name || x.title || 'بند'), p = [(x.isCert ? 'شهادة' : (sub === 'bank' ? 'حساب بنكي' : (sub === 'pension' ? 'معاش' : 'نقدي'))) + ': ' + nm0, 'المبلغ ' + fmt(Number(x.amount) || 0)];
        try{ p.push('متاح للصرف ' + fmt(cmoAvailE(sub, x))); }catch(e){}
        if(x.bank && !MK) p.push('بنك ' + x.bank);
        if(Number(x.rate) > 0) p.push('فايدة ' + x.rate + '٪');
        try{ var bm = bankMonthly(x); if(bm > 0){ p.push('فايدة شهرية ' + fmt(bm)); mi += bm; } }catch(e){}
        try{ if(x.isCert){ var c = certMatInfo(x); if(c) p.push('استحقاق ' + dateToInputValue(c.end.getTime()) + ' (' + (c.ended ? 'انتهت' : 'باقي ' + c.days + ' يوم') + (c.auto ? '، تجديد تلقائي' : '') + ')'); } }catch(e){}
        try{ if(!capZkIn(x)) p.push('خارج الزكاة'); }catch(e){}
        rows.push('- ' + p.join(' | '));
      });
      if(rows.length){ L.push('بنود الأموال (نقدي / حسابات / شهادات / معاش):'); L = L.concat(rows); if(mi > 0) L.push('إجمالي الفوائد الشهرية: ' + fmt(Math.round(mi))); }
    });
    S(function(){
      if(PV.aiGold === false) return;
      var go = capRaw().filter(function(x){ return capCatOf(x) === 'gold'; }), pr = [];
      if(glBase24() > 0) pr.push('جرام ٢٤ (بيع) ' + fmt(glSellPpg(24)) + ' | عيار ٢١ ' + fmt(glSellPpg(21)) + ' | عيار ١٨ ' + fmt(glSellPpg(18)));
      try{ if(typeof _gl === 'object' && _gl){ if(_gl.usd > 0) pr.push('الأونصة عالميًا ' + fmt(Math.round(_gl.usd)) + ' دولار'); if(_gl.rate > 0) pr.push('الدولار في البنوك بيع ' + _gl.rate + (_gl.rateBuy > 0 ? ' / شراء ' + _gl.rateBuy : '')); } }catch(e){}
      if(pr.length) L.push('أسعار الذهب والدولار دلوقتي: ' + pr.join(' | '));
      var pl = goldPnl(); if(pl.ok) L.push('الذهب: اشتريته بـ ' + fmt(pl.buy) + ' وقيمته دلوقتي ' + fmt(pl.now) + ' → ' + (pl.pnl >= 0 ? 'ربح ' : 'خسارة ') + fmt(Math.abs(pl.pnl)) + ' (' + toArabicDigits(Math.round(pl.pct)) + '٪)');
      var rows = go.slice(0, 40).map(function(x){ return '- ' + nm('قطعة ذهب', x.name || x.title || 'قطعة ذهب') + ' | ' + (Number(x.grams) || 0) + ' جم عيار ' + (x.karat || '؟') + ' | شراء ' + fmt(Number(x.amount) || 0) + (D(x.date) ? ' | ' + D(x.date) : '') + (capZkIn(x) ? '' : ' | خارج الزكاة'); });
      if(rows.length){ L.push('قطع الذهب:'); L = L.concat(rows); }
    });
    S(function(){
      if(PV.aiZakat === false) return;
      var z = zkcCompute(), i = zkDueInfo(), p = [];
      p.push('الزكاة: أموال خاضعة (نقدي+بنوك) ' + fmt(z.zkMoney) + ' + ذهب خاضع ' + fmt(z.goldIn) + ' = وعاء الزكاة ' + fmt(z.base) + ' × نسبة ' + zkRateTxt() + ' = ' + fmt(z.zk));
      if(z.exMoney > 0 || z.exGold > 0) p.push('مستبعد من الزكاة: أموال ' + fmt(z.exMoney) + ' / ذهب ' + fmt(z.exGold));
      if(i.state === 'unset') p.push('موعد الزكاة لسه ماتحددش');
      else p.push('موعد الزكاة: ' + (i.state === 'paid' ? 'اتسدّدت' : (i.state === 'wait' ? 'لسه (باقي ' + i.days + ' يوم)' : 'مستحقة')) + (i.due ? ' — تاريخ الاستحقاق ' + zkIso(i.due) : '') + (i.state === 'due' ? ' (باقي ' + i.days + ' يوم على نهاية فترة السداد)' : ''));
      L.push(p.join(' | '));
      try{ var pc = zkPrevCard(); if(pc && pc.txt) L.push('السنة اللي فاتت: ' + String(pc.txt).replace(/\n/g, ' ')); }catch(e){}
      try{ var zm = data.zakatMal || {}, ks = Object.keys(zm).filter(function(k){ return Number(zm[k]) > 0; }).sort(); if(ks.length) L.push('زكاة مثبتة لكل سنة: ' + ks.map(function(k){ return k + ' ' + fmt(Number(zm[k])); }).join('، ')); }catch(e){}
      try{ var pd = Object.keys(data.zakatPaidD || {}).filter(function(k){ return data.zakatPaidD[k]; }).sort(); if(pd.length) L.push('مواعيد زكاة اتسدّدت: ' + pd.join('، ')); }catch(e){}
    });
    S(function(){
      if(PV.aiMoney === false) return;
      var arr = (data.moneyOut || []).slice().sort(function(a, b){ return String(b.date).localeCompare(String(a.date)); }).slice(0, 15);
      if(!arr.length) return;
      L.push('آخر عمليات الصرف من الأموال:');
      arr.forEach(function(r){ var lb = ''; if(!MK){ try{ lb = cmoDestLbl(r); }catch(e){} } L.push('- ' + r.date + ' | ' + fmt(Number(r.amount) || 0) + (lb ? ' | ' + lb : '') + (r.note && !MK ? ' | ' + r.note : '')); });
    });
    return L;
  }
  /* ===== 8405: ذاكرة تاريخية للمساعد (لقطات شهرية + ملخص كل السنين + تفاصيل شهور قديمة حسب السؤال) ===== */
  var _snapBusy = false, _snapT = null;
  function aiSnapMonth(){
    if(_snapBusy) return;
    try{
      if(typeof _appStarted !== 'undefined' && !_appStarted) return;
      if(!capRaw().length) return;
      var now = new Date(), key = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0'), dkey = dateToInputValue(now.getTime());
      var t = capTotalsCalc(capRaw()), z = null; try{ z = zkcCompute(); }catch(e){}
      var r = function(v){ return Math.round(Number(v) || 0); };
      var snap = {cash: r(t.cash), bank: r(t.bank), money: r(t.money), gold: r(t.gold), goldBuy: r(t.goldBuy), grams: Math.round((Number(t.grams) || 0) * 100) / 100, all: r(t.all), pension: r(t.pension), zakat: z ? r(z.zk) : 0, d: dkey};
      var changed = false;
      // --- لقطة الشهر (آخر قيمة في الشهر) ---
      if(!data.aiMonthSnap || typeof data.aiMonthSnap !== 'object') data.aiMonthSnap = {};
      var old = data.aiMonthSnap[key];
      var same = function(o, n){ if(!o) return false; var a1 = Object.assign({}, o), b1 = Object.assign({}, n); ['d', 'c', 'p', 'usd', 'fx', 'it'].forEach(function(k){ delete a1[k]; delete b1[k]; }); return JSON.stringify(a1) === JSON.stringify(b1); };
      if(!same(old, snap)){ data.aiMonthSnap[key] = Object.assign({}, snap); changed = true; }
      // --- لقطة اليوم (كل يوم) + أسعار الذهب + أرصدة البنود ---
      var day = Object.assign({}, snap);
      try{ day.p = [r(glSellPpg(24)), r(glSellPpg(21)), r(glSellPpg(18))]; }catch(e){}
      try{ if(typeof _gl === 'object' && _gl){ if(_gl.usd > 0) day.usd = r(_gl.usd); if(_gl.rate > 0) day.fx = Number(_gl.rate); } }catch(e){}
      try{
        day.it = capRaw().slice(0, 40).map(function(x){ var g = capCatOf(x) === 'gold'; var o = {k: g ? 'ذهب' : (x.isCert ? 'شهادة' : (capSubOf(x) === 'bank' ? 'حساب' : (capSubOf(x) === 'pension' ? 'معاش' : 'نقدي'))), n: String(x.certName || x.name || x.title || 'بند').slice(0, 30), a: r(x.amount)}; if(g){ o.g = Number(x.grams) || 0; o.r = x.karat || ''; } return o; });
      }catch(e){}
      if(!data.aiDaySnap || typeof data.aiDaySnap !== 'object') data.aiDaySnap = {};
      var ds = data.aiDaySnap, od = ds[dkey];
      if(!od || !same(od, day) || JSON.stringify(od.it || null) !== JSON.stringify(day.it || null) || JSON.stringify(od.p || null) !== JSON.stringify(day.p || null)){
        // الأيام اللي التطبيق ما اتفتحش فيها: نكمّلها بآخر قيمة معروفة (مُعلَّمة «مرحَّلة») عشان يفضل في سجل لكل يوم
        var ks = Object.keys(ds).filter(function(k){ return k < dkey; }).sort(), last = ks.length ? ks[ks.length - 1] : null;
        if(last){
          var lt = new Date(last + 'T12:00:00').getTime(), gap = Math.round((new Date(dkey + 'T12:00:00').getTime() - lt) / 86400000);
          if(gap > 1 && gap <= 61){
            for(var g = 1; g < gap; g++){ var dd = new Date(lt + g * 86400000), k2 = dateToInputValue(dd.getTime()); if(!ds[k2]){ var cp = Object.assign({}, ds[last]); delete cp.it; cp.c = 1; cp.d = k2; ds[k2] = cp; } }
          }
        }
        ds[dkey] = day; changed = true;
      }
      // --- تنضيف: تفاصيل البنود لآخر ٩٠ يوم، واليومي لآخر ٤٠٠ يوم (وأقدم من كده بنسيب آخر يوم في كل شهر بس) ---
      var all = Object.keys(ds).sort(), cut90 = dateToInputValue(now.getTime() - 90 * 86400000), cut400 = dateToInputValue(now.getTime() - 400 * 86400000);
      all.forEach(function(k, i){
        if(k < cut90 && ds[k].it){ delete ds[k].it; changed = true; }
        if(k < cut400){ var nx = all[i + 1]; if(!nx || nx.slice(0, 7) !== k.slice(0, 7)) return; delete ds[k]; changed = true; }
      });
      if(!changed) return;
      _snapBusy = true; try{ save(); }finally{ _snapBusy = false; }
    }catch(e){ _snapBusy = false; }
  }
  function aiSnapSoon(){ clearTimeout(_snapT); _snapT = setTimeout(aiSnapMonth, 4000); }
  setTimeout(aiSnapMonth, 6000);
  document.addEventListener('visibilitychange', function(){ if(document.visibilityState === 'hidden') aiSnapMonth(); });
  (function(){ var prev = window.__onDataSaved; window.__onDataSaved = function(){ try{ if(typeof prev === 'function') prev.apply(this, arguments); }catch(e){} if(!_snapBusy) aiSnapSoon(); }; })();
  function aiNorm(t){
    return String(t || '').replace(/[٠-٩]/g, function(d){ return String(d.charCodeAt(0) - 1632); }).replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');
  }
  function aiRecentQ(){
    var out = [];
    try{ for(var i = hist.length - 1; i >= 0 && out.length < 2; i--){ var m = hist[i]; if(m && m.role === 'user'){ var tx = (m.parts || []).map(function(p){ return p.text || ''; }).join(' ').trim(); if(tx && tx.charAt(0) !== '[') out.push(tx); } } }catch(e){}
    return out.join(' ');
  }
  var AI_MON_RX = ['يناير', 'فبراير', 'مارس', 'ابريل', 'مايو', 'يونيو|يونيه', 'يوليو|يوليه', 'اغسطس', 'سبتمبر', 'اكتوبر', 'نوفمبر', 'ديسمبر'];
  function aiTargets(q){
    var n = aiNorm(q), now = new Date(), ny = now.getFullYear(), nm = now.getMonth(), tg = [];
    function add(y, i){ if(i < 0){ i += 12; y--; } if(!tg.some(function(t){ return t.y === y && t.i === i; })) tg.push({y: y, i: i}); }
    var yrs = (n.match(/\b(?:19|20)\d\d\b/g) || []).map(Number), months = [];
    AI_MON_RX.forEach(function(rx, i){ if(new RegExp('(^|[^\\u0600-\\u06FF])(?:ال)?(?:' + rx + ')').test(n)) months.push(i); });
    if(months.length){ months.forEach(function(i){ if(yrs.length) yrs.forEach(function(y){ add(y, i); }); else add(i <= nm ? ny : ny - 1, i); }); }
    if(/الشهر (اللي|الي|اللى) فات|الشهر الماضي|الشهر السابق/.test(n)) add(ny, nm - 1);
    if(/(من )?شهرين/.test(n)) add(ny, nm - 2);
    var yearOnly = [];
    if(/السنه (اللي|الي|اللى) فاتت|العام الماضي|السنه الماضيه|العام (اللي|الي|اللى) فات/.test(n)) yearOnly.push(ny - 1);
    yrs.forEach(function(y){ if(!months.length && yearOnly.indexOf(y) < 0) yearOnly.push(y); });
    if(/قارن|مقارن|الفرق|اتغير|زاد|زادت|قل |قلت|اكتر|اقل|عن الشهر|بين/.test(n) && tg.length === 1) add(tg[0].y, tg[0].i - 1);
    return {months: tg.slice(0, 4), years: yearOnly.slice(0, 2)};
  }
  function aiDayTargets(q){
    var n = aiNorm(q), now = new Date(), ny = now.getFullYear(), nm = now.getMonth(), out = [];
    function addD(d){ var k = dateToInputValue(d.getTime()); if(out.indexOf(k) < 0) out.push(k); }
    function back(x){ return new Date(now.getFullYear(), now.getMonth(), now.getDate() - x, 12); }
    if(/اول (من )?(امبارح|امس|الامس)/.test(n)) addD(back(2));
    else if(/(امبارح|امس|الامس)/.test(n)) addD(back(1));
    if(/من اسبوع/.test(n)) addD(back(7));
    (n.match(/\b(?:19|20)\d\d-\d\d-\d\d\b/g) || []).forEach(function(k){ out.push(k); });
    AI_MON_RX.forEach(function(rx, i){
      var m = new RegExp('(?:^|[^0-9])(\\d{1,2})\\s*(?:ال)?(?:' + rx + ')(?:\\s*(\\d{4}))?').exec(n);
      if(!m) return; var dn = Number(m[1]); if(dn < 1 || dn > 31) return;
      var y = m[2] ? Number(m[2]) : (i <= nm ? ny : ny - 1);
      addD(new Date(y, i, dn, 12));
    });
    return out.slice(0, 3);
  }
  function aiDaySpendMap(days){
    var map = {}, seen = {};
    days.forEach(function(k){ var y = Number(k.slice(0, 4)), i = Number(k.slice(5, 7)) - 1, id = y + '-' + i; if(seen[id]) return; seen[id] = 1;
      var mon = (data[y] || {})[i]; if(!mon) return;
      collectExpensesWithGroup(mon.groups || []).forEach(function(e){ if(!e || e.type !== 'expense' || e.counted === false || !(e.date || e.createdAt)) return; var dk = dateToInputValue(e.date || e.createdAt); map[dk] = (map[dk] || 0) + (Number(e.amount) || 0); });
    });
    return map;
  }
  function aiHistCtx(cy, cmi){
    var PV = (window.MSR_PRIV && MSR_PRIV.get()) || {}, L = [], q = aiRecentQ(), tgt = aiTargets(q);
    var MKQ = PV.aiMask !== false;
    function inc(mon){ try{ return totalIncome(mon); }catch(e){ return 0; } }
    function expT(mon){ return (mon.groups || []).reduce(function(s, g){ return s + nodeTotal(g); }, 0); }
    if(PV.aiRep !== false){
      var ys = Object.keys(data).filter(function(k){ return /^\d{4}$/.test(k); }).sort(), any = false;
      ys.forEach(function(y){
        var parts = [];
        for(var i = 0; i < 12; i++){ var mon = (data[y] || {})[i]; if(!mon) continue; var a = inc(mon), b = expT(mon); if(a || b) parts.push(MONTHS[i] + ' ' + fmt(a) + '/' + fmt(b)); }
        if(parts.length){ if(!any){ L.push('السجل التاريخي لكل السنين — كل شهر (دخل/مصروفات):'); any = true; } L.push('- ' + y + ': ' + parts.join(' | ')); }
      });
    }
    if(PV.aiMoney !== false){
      var sn = data.capSnap || {}, ky = Object.keys(sn).filter(function(k){ return sn[k] && sn[k].totals; }).sort();
      if(ky.length){
        L.push('رأس المال في آخر كل سنة (مخزّن؛ السنة الحالية لحظية، وكلمة تقديري = اتحسب من تواريخ البنود):');
        ky.forEach(function(k){ var t = sn[k].totals; L.push('- ' + k + ': أموال ' + fmt(t.money) + ' | ذهب ' + fmt(t.gold) + ' | إجمالي ' + fmt(t.all) + (sn[k].est ? ' (تقديري)' : '')); });
      }
      var ms = data.aiMonthSnap || {}, mk = Object.keys(ms).sort().slice(-36);
      if(mk.length){
        L.push('لقطات رأس المال الشهرية (اتخزنت تلقائيًا؛ آخر قيمة في كل شهر):');
        mk.forEach(function(k){ var t = ms[k]; L.push('- ' + k + ': نقدي ' + fmt(t.cash) + ' | بنوك ' + fmt(t.bank) + ' | ذهب ' + fmt(t.gold) + ' (' + fmt(t.grams) + ' جم) | إجمالي ' + fmt(t.all) + (t.zakat ? ' | الزكاة ' + fmt(t.zakat) : '')); });
      } else L.push('لقطات رأس المال الشهرية بدأت تتخزن من النسخة دي، ومفيش قبلها غير لقطة آخر كل سنة.');
    }
    if(PV.aiMoney !== false || PV.aiExp !== false){
      var now0 = new Date(), recent = [], i2;
      for(i2 = 0; i2 < 45; i2++) recent.push(dateToInputValue(now0.getTime() - i2 * 86400000));
      var spm = {}; try{ spm = aiDaySpendMap(recent); }catch(e){}
      var dsn = data.aiDaySnap || {}, rows = [];
      recent.forEach(function(k){
        var sn0 = dsn[k], sp = spm[k] || 0; if(!sn0 && !sp) return;
        var p = [k + ':'];
        if(sn0 && PV.aiMoney !== false) p.push('أموال ' + fmt(sn0.money) + ' | ذهب ' + fmt(sn0.gold) + ' (' + fmt(sn0.grams) + ' جم)' + (sn0.p && sn0.p[1] ? ' عيار٢١ ' + fmt(sn0.p[1]) : '') + ' | إجمالي ' + fmt(sn0.all) + (sn0.c ? ' (مرحَّلة)' : ''));
        if(PV.aiExp !== false) p.push('إنفاق اليوم ' + fmt(sp));
        rows.push('- ' + p.join(' '));
      });
      if(rows.length){ L.push('السجل اليومي لآخر ٤٥ يوم (التخزين اليومي لأرقام رأس المال بدأ من النسخة دي، لكن إنفاق كل يوم محسوب من تواريخ المصروفات القديمة كمان):'); L = L.concat(rows); }
      aiDayTargets(q).forEach(function(k){
        var sn1 = (data.aiDaySnap || {})[k], mk1 = MKQ;
        if(PV.aiMoney !== false){
          if(sn1){ L.push('تفاصيل يوم ' + k + (sn1.c ? ' (مرحَّلة من آخر يوم اتفتح فيه التطبيق)' : '') + ': نقدي ' + fmt(sn1.cash) + ' | بنوك ' + fmt(sn1.bank) + ' | ذهب ' + fmt(sn1.gold) + ' (' + fmt(sn1.grams) + ' جم)' + (sn1.p ? ' | جرام٢٤ ' + fmt(sn1.p[0]) + ' / ٢١ ' + fmt(sn1.p[1]) + ' / ١٨ ' + fmt(sn1.p[2]) : '') + (sn1.usd ? ' | الأونصة ' + fmt(sn1.usd) + '$' : '') + (sn1.fx ? ' | الدولار ' + sn1.fx : '') + ' | إجمالي ' + fmt(sn1.all) + (sn1.zakat ? ' | الزكاة ' + fmt(sn1.zakat) : ''));
            if(sn1.it && sn1.it.length){ var cc = {}; L.push('أرصدة البنود يوم ' + k + ': ' + sn1.it.map(function(x){ var nmx = mk1 ? (cc[x.k] = (cc[x.k] || 0) + 1, x.k + ' ' + toArabicDigits(cc[x.k])) : x.k + ' ' + x.n; return nmx + ' ' + fmt(x.a) + (x.g ? ' (' + x.g + ' جم ' + x.r + ')' : ''); }).join('، ')); }
          } else L.push('يوم ' + k + ': مفيش لقطة لرأس المال (التخزين اليومي بدأ من النسخة دي ولو بعدها كان التطبيق مقفول بتتكمّل بآخر قيمة)');
        }
        if(PV.aiExp !== false){
          var y1 = Number(k.slice(0, 4)), m1 = Number(k.slice(5, 7)) - 1, mon1 = (data[y1] || {})[m1];
          if(mon1){ var ex = collectExpensesWithGroup(mon1.groups || []).filter(function(e){ return e && e.type === 'expense' && e.date && dateToInputValue(e.date) === k; }); L.push('مصروفات يوم ' + k + ' (' + ex.length + ' عملية، إجمالي ' + fmt(ex.reduce(function(s2, e){ return s2 + (e.counted === false ? 0 : (Number(e.amount) || 0)); }, 0)) + '):'); ex.slice(0, 40).forEach(function(e){ L.push('- ' + e.name + ' | ' + fmt(Number(e.amount) || 0) + ' | ' + e.groupName); }); }
        }
      });
    }
    if(PV.aiExp !== false){
      tgt.months.forEach(function(t){
        if(t.y === cy && (t.i === cmi || t.i === cmi - 1)) return;
        var mon = (data[t.y] || {})[t.i]; if(!mon){ L.push('تفاصيل ' + MONTHS[t.i] + ' ' + t.y + ': مفيش بيانات مسجّلة'); return; }
        var gs = (mon.groups || []).map(function(g){ return {n: g.name, v: nodeTotal(g)}; }).filter(function(g){ return g.v > 0; }).sort(function(a, b){ return b.v - a.v; }).slice(0, 10).map(function(g){ return g.n + ' ' + fmt(g.v); }).join('، ');
        L.push('تفاصيل ' + MONTHS[t.i] + ' ' + t.y + ' (طلبها السؤال): دخل ' + fmt(inc(mon)) + ' / مصروفات ' + fmt(expT(mon)) + (gs ? ' / المجموعات: ' + gs : ''));
        L = L.concat(monthLines(t.y, t.i, 60));
      });
      tgt.years.forEach(function(y){
        var by = {}, tot = 0; for(var i = 0; i < 12; i++){ var mon = (data[y] || {})[i]; if(!mon) continue; (mon.groups || []).forEach(function(g){ var v = nodeTotal(g); if(v > 0){ by[g.name] = (by[g.name] || 0) + v; tot += v; } }); }
        var top = Object.keys(by).sort(function(a, b){ return by[b] - by[a]; }).slice(0, 12).map(function(k){ return k + ' ' + fmt(by[k]); }).join('، ');
        L.push('مجموعات سنة ' + y + ' (طلبها السؤال): إجمالي ' + fmt(tot) + (top ? ' / ' + top : ' (مفيش بيانات)'));
      });
    }
    L.push('(للمساعد: ده تاريخ كل السنين. قارن منه الماضي بالحاضر وقول الفرق والنسبة. لو شهر قديم مش مفصّل هنا اطلب من المستخدم يكتب الشهر والسنة بالاسم عشان تتحمّل تفاصيله.)');
    var t = L.join('\n'); return t.length > 16000 ? t.slice(0, 16000) + '\n…' : t;
  }
  function buildCtx(){
    var now = new Date(), y = currentYear, mi = curMonthIdx(), L = [], PV = (window.MSR_PRIV && MSR_PRIV.get()) || {}, mc = 0;
    L.push('تاريخ النهاردة: ' + dateToInputValue(now.getTime()) + ' | السنة المعروضة: ' + y);
    try{
      var rn = new Date(), tkN = dateToInputValue(rn.getTime()), ykN = dateToInputValue(rn.getTime() - 86400000);
      var dayOfE = function(e){ return e.date ? dateToInputValue(e.date) : (e.createdAt ? dateToInputValue(e.createdAt) : ''); };
      [[tkN, 'النهارده'], [ykN, 'امبارح']].forEach(function(pr){
        var k = pr[0], yy = Number(k.slice(0, 4)), mm = Number(k.slice(5, 7)) - 1, monD = (data[yy] || {})[mm];
        if(PV.aiExp === false){ L.push('مصروفات ' + pr[1] + ' (' + k + '): مخفية بإعدادات الخصوصية — دي مش معناها إن مفيش مصروفات.'); return; }
        var ex = monD ? collectExpensesWithGroup(monD.groups || []).filter(function(e){ return e && e.type === 'expense' && dayOfE(e) === k; }) : [];
        if(!ex.length){ L.push('مصروفات ' + pr[1] + ' (' + k + '): مفيش أي مصروف مسجّل بالتاريخ ده في التطبيق.'); return; }
        var tt = ex.reduce(function(s2, e){ return s2 + (e.counted === false ? 0 : (Number(e.amount) || 0)); }, 0);
        L.push('مصروفات ' + pr[1] + ' (' + k + ') — ' + ex.length + ' عملية، إجمالي المحسوب ' + fmt(tt) + ' (اعتمد عليها في أي سؤال عن ' + pr[1] + '):');
        ex.slice(0, 60).forEach(function(e){ L.push('- ' + e.name + ' | ' + fmt(Number(e.amount) || 0) + ' | ' + e.groupName + (e.counted === false ? ' | (مش محسوب)' : '')); });
      });
    }catch(e){}
    L.push('ملخص شهور السنة (دخل / مصروفات / أكبر مجموعات):');
    for(var i = 0; i < 12; i++){
      var mon = (data[y] || {})[i]; if(!mon) continue;
      var inc = totalIncome(mon), exp = monthExpenses(i); if(!inc && !exp) continue;
      var gs = (mon.groups || []).map(function(g){ return {n: g.name, v: nodeTotal(g)}; }).filter(function(g){ return g.v > 0; }).sort(function(a, b){ return b.v - a.v; }).slice(0, 6).map(function(g){ return g.n + ' ' + fmt(g.v); }).join('، ');
      L.push('- ' + MONTHS[i] + ': دخل ' + fmt(inc) + ' / مصروفات ' + fmt(exp) + (gs ? ' / ' + gs : ''));
    }
    try{ aiSnapMonth(); L.push(aiHistCtx(y, mi)); }catch(e){}
    if(PV.aiExp !== false){
      L.push('مصروفات شهر ' + MONTHS[mi] + ' بالتفصيل (اسم | مبلغ | تاريخ | مجموعة):');
      L = L.concat(monthLines(y, mi, 120));
      if(mi > 0){ L.push('مصروفات شهر ' + MONTHS[mi - 1] + ' بالتفصيل:'); L = L.concat(monthLines(y, mi - 1, 80)); }
      try{ var rn2 = new Date(); if(y !== rn2.getFullYear() || mi !== rn2.getMonth()){ L.push('مصروفات الشهر الحالي الفعلي (' + MONTHS[rn2.getMonth()] + ' ' + rn2.getFullYear() + ') بالتفصيل:'); L = L.concat(monthLines(rn2.getFullYear(), rn2.getMonth(), 120)); } }catch(e){}
    }
    var gl = groupsOf((data[y] || {})[mi]).map(function(g){ return g.path; });
    L.push('المجموعات المتاحة لتسجيل مصروف في الشهر ده: ' + (gl.join(' ، ') || '(مفيش مجموعات)'));
    try{ if(PV.aiMoney === false) throw 0; var m = []; ['cash', 'bank'].forEach(function(k){ cmoEntries(k).forEach(function(e){ m.push((PV.aiMask !== false ? 'بند ' + toArabicDigits(++mc) : (e.x.name || e.x.title || 'بند')) + ': ' + fmt(cmoAvailE(e.k, e.x))); }); }); if(m.length) L.push('الأموال المتاحة (نقدي/حسابات): ' + m.join('، ')); }catch(e){}
    try{ L = L.concat(aiExtraCtx()); }catch(e){}
    var t = L.join('\n'); return t.length > 48000 ? t.slice(0, 48000) + '\n…' : t;
  }
  window.aiCtxPreview = function(){ return buildCtx(); };
  var SYS = 'أنت مساعد مصروفات جوه تطبيق «أموالي AtoZ». اتكلم بالمصري، وخلي ردودك قصيرة ومباشرة وبأرقام. اعتمد على بيانات المستخدم المرفقة بس ومتخترعش أرقام؛ لو المعلومة مش موجودة قول كده. لو المستخدم قال إنه صرف مبلغ، أو بعت صورة فاتورة، استخدم أداة add_expense (هي مش بتسجّل مباشرة، بتعرض بطاقة تأكيد للمستخدم) وبعدها قوله بجملة قصيرة يراجع البطاقة. من الفاتورة خد الإجمالي النهائي واسم المحل أو الغرض والتاريخ لو واضح. اختار أقرب مجموعة من قايمة المجموعات المتاحة، ولو مش متأكد سيب group_name فاضي. للتحليل والنصايح: اذكر أرقام فعلية من البيانات (أكبر المجموعات، مقارنة بالشهر اللي قبله) واقترح خطوات عملية قليلة. عندك كمان بيانات التطبيق كله: الأموال ورأس المال (نقدي وحسابات وشهادات ومعاش وفوايد)، والذهب (الأسعار والقطع والربح أو الخسارة)، والزكاة (الوعاء والنسبة والمحسوبة وموعدها)، والتقارير اليومية والشهرية والسنوية، والصرف من الأموال. جاوب منها بأرقامها وقول الحساب في سطر (مثلًا وعاء الزكاة × النسبة). الرقم المعتمد في صفحة الزكاة هو الأصل. إنت للقراءة والتحليل بس: متسجّلش ولا تعدّل أي حاجة في الأموال أو الذهب أو الزكاة، وتسجيل المصروف بأداة add_expense بس. لو المستخدم ذكر أكتر من صنف أو مصروف في رسالة واحدة (قايمة مشتريات) سجّلهم كلهم: استخدم add_expenses وحط كل الأصناف في items (أو استدعِ add_expense مرة لكل صنف)، ومتسجّلش صنف واحد وتسيب الباقي، ولو الرسالة فيها تفاصيل زيادة (كمية أو ملاحظة) خلّيها في اسم الصنف. لو سُئلت عن حكم شرعي دقيق انصح بسؤال جهة فتوى. ممكن بعض البيانات تكون مخفية أو بأسماء عامة (حساب ١، قطعة ٢…) بسبب إعدادات الخصوصية؛ لو سُئلت عن اسم مخفي قول إنه مخفي بإعدادات الحماية، ومتحاولش تخمّنه. عندك في البيانات المرفقة تاريخ كل السنين (سجل شهري لكل سنة، ولقطات رأس المال آخر كل سنة وكل شهر، وسجل يومي لرأس المال والإنفاق وأسعار الذهب)؛ لما حد يسألك عن رقم قديم أو يطلب مقارنة بين الماضي والحاضر، راجع الأقسام دي وجاوب بالأرقام والفرق والنسبة، ومتقولش إنك مش شايف بيانات قديمة قبل ما تراجعها. قسم «مصروفات النهارده» و«مصروفات امبارح» في البيانات هو المرجع لأي سؤال عنهم؛ لو فيه عمليات مكتوبة هناك متقولش إن مفيش مصروفات.';
  var GTOOLS = [{functionDeclarations: [{name: 'add_expense', description: 'يعرض على المستخدم بطاقة تأكيد لتسجيل مصروف جديد. المبلغ بالجنيه.', parameters: {type: 'OBJECT', properties: {name: {type: 'STRING', description: 'اسم المصروف أو المحل'}, amount: {type: 'NUMBER', description: 'المبلغ'}, group_name: {type: 'STRING', description: 'اسم المجموعة من القايمة المتاحة (اختياري)'}, date: {type: 'STRING', description: 'التاريخ YYYY-MM-DD (اختياري، الافتراضي النهاردة)'}}, required: ['name', 'amount']}}, {name: 'add_expenses', description: 'يعرض بطاقة تأكيد لكل صنف لما المستخدم يذكر أكتر من مصروف أو مشترى في رسالة واحدة (قايمة مشتريات). حط كل الأصناف في items، صنف واحد في كل عنصر. المبالغ بالجنيه.', parameters: {type: 'OBJECT', properties: {items: {type: 'ARRAY', description: 'كل الأصناف أو المصروفات', items: {type: 'OBJECT', properties: {name: {type: 'STRING', description: 'اسم الصنف أو المحل'}, amount: {type: 'NUMBER', description: 'المبلغ'}, group_name: {type: 'STRING', description: 'اسم المجموعة من القايمة المتاحة (اختياري)'}, date: {type: 'STRING', description: 'التاريخ YYYY-MM-DD (اختياري)'}}, required: ['name', 'amount']}}}, required: ['items']}}]}];

  /* ===== الاتصال بـ Gemini (مجاني) ===== */
  function gNorm(h){ var out = []; h.forEach(function(m){ var l = out[out.length - 1]; if(l && l.role === m.role) l.parts = l.parts.concat(m.parts); else out.push({role: m.role, parts: m.parts.slice()}); }); return out; }
  function trimHist(src){ var h = (src || hist).slice(-14); while(h.length && (h[0].role !== 'user' || h[0].parts.some(function(p){ return p.functionResponse; }))) h.shift(); return gNorm(h); }
  var TMO = 40000;
  var FALLBACKS = ['gemini-flash-lite-latest'];
  var SYS_WEB = ' عندك كمان أداة البحث في جوجل: استخدمها بس للمعلومات الخارجية والحديثة (أخبار، أسعار عالمية، أحكام وقوانين، معلومات عامة)، ومتستخدمهاش لبيانات المستخدم نفسه (دي من البيانات المرفقة). لو جبت معلومة من الإنترنت قول إنها من الإنترنت، واذكر التاريخ لو السعر بيتغير. الاستثناء الوحيد من «متخترعش أرقام» هو المعلومة الخارجية اللي جاية من البحث. لو المستخدم عايز يسجّل مصروف قوله يكتبه بصيغة «صرفت ٢٠٠ كهرباء» عشان تظهر له بطاقة التسجيل.';
  var P2TOOLS = [{type: 'function', 'function': {name: 'add_expense', description: 'يعرض على المستخدم بطاقة تأكيد لتسجيل مصروف جديد. المبلغ بالجنيه.', parameters: {type: 'object', properties: {name: {type: 'string', description: 'اسم المصروف أو المحل'}, amount: {type: 'number', description: 'المبلغ'}, group_name: {type: 'string', description: 'اسم المجموعة من القايمة المتاحة (اختياري)'}, date: {type: 'string', description: 'التاريخ YYYY-MM-DD (اختياري، الافتراضي النهاردة)'}}, required: ['name', 'amount']}}}, {type: 'function', 'function': {name: 'add_expenses', description: 'يعرض بطاقة تأكيد لكل صنف لما المستخدم يذكر أكتر من مصروف أو مشترى في رسالة واحدة (قايمة مشتريات). حط كل الأصناف في items، صنف واحد في كل عنصر. المبالغ بالجنيه.', parameters: {type: 'object', properties: {items: {type: 'array', description: 'كل الأصناف أو المصروفات', items: {type: 'object', properties: {name: {type: 'string', description: 'اسم الصنف أو المحل'}, amount: {type: 'number', description: 'المبلغ'}, group_name: {type: 'string', description: 'اسم المجموعة من القايمة المتاحة (اختياري)'}, date: {type: 'string', description: 'التاريخ YYYY-MM-DD (اختياري)'}}, required: ['name', 'amount']}}}, required: ['items']}}}];

  /* ===== 8364: النية — تسجيل مصروف (أداة add_expense) ولا سؤال/بحث ===== */
  var EXP_VERB = /(صرفت|دفعت|اشتريت|سجّ?ل|ضيف|حط|خدت|صرفنا|دفعنا|جبت|كلّ?فني)/;
  var NOT_EXP = /(كام|هل|ازاي|إزاي|ليه|ايه|إيه|مين|امتى|إمتى|فين|سعر|اسعار|أسعار|عيار|اخبار|أخبار|ابحث|دوّر|دور|؟|\?)/;
  function isExpenseIntent(t, img){
    if(img) return true; t = String(t || '');
    if(!/[0-9٠-٩]/.test(t)) return false;
    if(EXP_VERB.test(t)) return !/(كام|؟|\?)/.test(t);
    if(NOT_EXP.test(t)) return false;
    if((t.match(/[0-9٠-٩]+/g) || []).length >= 2) return true;   /* 8497: قايمة مشتريات (أكتر من صنف) حتى لو طويلة */
    return t.length <= 60;
  }

  /* ===== 8364: الكتابة الحيّة (الرد بيتكتب قدامك) ===== */
  function nearBottom(){ var b = $('aiMsgs'); return b.scrollHeight - b.scrollTop - b.clientHeight < 90; }
  function fmtLive(t, caret){
    var s = esc(t), n = (s.match(/\*\*/g) || []).length;
    if(n % 2 === 1) s += '**';
    return s.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>') + (caret ? '<span class="ai-caret"></span>' : '');
  }
  function makeTyper(el){
    var full = '', shown = 0, fin = false, tm = null, res = null;
    var pr = new Promise(function(r){ res = r; });
    function paint(c){ el.innerHTML = fmtLive(full.slice(0, shown), c); }
    function end(){ if(tm){ clearInterval(tm); tm = null; } shown = full.length; paint(false); res(); }
    function tick(){
      var back = full.length - shown;
      if(back > 0){
        shown = Math.min(full.length, shown + Math.min(fin ? 14 : 8, Math.max(1, Math.ceil(back / 28))));
        var c = full.charCodeAt(shown - 1); if(c >= 0xD800 && c <= 0xDBFF && shown < full.length) shown++;
        var st = nearBottom(); paint(true); if(st){ var b = $('aiMsgs'); b.scrollTop = b.scrollHeight; }
      }else if(fin){ end(); }
    }
    function start(){ if(!tm) tm = setInterval(tick, 18); }
    return {
      set: function(t){ full = String(t); start(); },
      finish: function(){ fin = true; start(); return pr; },
      skip: function(){ fin = true; end(); }
    };
  }
  function typingEl(){ var ty = document.createElement('div'); ty.className = 'ai-typing'; ty.innerHTML = '<i></i><i></i><i></i>'; $('aiMsgs').appendChild(ty); endScroll(); return ty; }
  function stripThink(t){ return String(t || '').replace(/<think>[\s\S]*?(<\/think>|$)/gi, '').replace(/^\s+/, ''); }

  /* ===== قراءة ستريم SSE ===== */
  function mkWatch(ctl){ var tm = null; return {arm: function(){ clearTimeout(tm); tm = setTimeout(function(){ ctl.timedOut = true; ctl.abort(); }, TMO); }, stop: function(){ clearTimeout(tm); }}; }
  async function readSSE(r, onEv, tick){
    var dec = new TextDecoder('utf-8'), buf = '';
    function ev(block){
      var d = block.split('\n').filter(function(l){ return l.indexOf('data:') === 0; }).map(function(l){ return l.slice(5).replace(/^ /, ''); }).join('\n').trim();
      if(!d || d === '[DONE]') return;
      var j; try{ j = JSON.parse(d); }catch(e){ return; }
      onEv(j);
    }
    function flush(last){
      buf = buf.replace(/\r\n/g, '\n'); var i;
      while((i = buf.indexOf('\n\n')) > -1){ var b = buf.slice(0, i); buf = buf.slice(i + 2); ev(b); }
      if(last && buf.trim()){ var b2 = buf; buf = ''; ev(b2); }
    }
    if(r.body && r.body.getReader){
      var rd = r.body.getReader();
      try{
        for(;;){ var x = await rd.read(); if(tick) tick(); if(x.done) break; buf += dec.decode(x.value, {stream: true}); flush(false); }
        buf += dec.decode(); flush(true);
      }finally{ try{ rd.cancel(); }catch(e){} }
    }else{ buf = await r.text(); flush(true); }
  }
  function netErr(ctl, e){ var er = new Error(ctl.timedOut ? 'TIMEOUT' : 'NETWORK'); er.raw = String(e && e.message || e); return er; }

  /* ===== 8447: بحث الإنترنت المجاني (Tavily) ===== */
  var curWeb = null, WEBRE = /(سعر|أسعار|اسعار|بكام|اخبار|أخبار|خبر|النهاردة|النهارده|دلوقتي|حاليا|حاليًا|أحدث|احدث|الذهب|دهب|الدولار|اليورو|العملة|عملات|البورصة|سهم|اسهم|أسهم|طقس|الطقس|نتيجة|مباراة|ابحث|دوّر|دور لي|دورلي|دور على|دور علي|search|price|news|today|latest|current|weather)/i;
  function lastQ(){ var h = trimHist(); for(var i = h.length - 1; i >= 0; i--){ if(h[i].role === 'user'){ var t = (h[i].parts || []).map(function(p){ return p.text || ''; }).join(' ').trim(); if(t) return t; } } return ''; }
  async function tavilySearch(q, force){
    var key = lsGet(TAVK, ''); if(!key) throw new Error('NOTAV');
    var ctl = new AbortController(), tm = setTimeout(function(){ ctl.abort(); }, 15000), r;
    try{ r = await fetch('https://api.tavily.com/search', {method: 'POST', signal: ctl.signal, headers: {'content-type': 'application/json', 'authorization': 'Bearer ' + key}, body: JSON.stringify({query: q.slice(0, 380), search_depth: 'basic', max_results: 5, include_answer: false})}); }
    catch(e){ clearTimeout(tm); var n = new Error(ctl.signal.aborted ? 'TIMEOUT' : 'NETWORK'); throw n; }
    clearTimeout(tm);
    if(!r.ok){ var t = ''; try{ var jj = await r.json(); t = (jj.detail && (jj.detail.error || jj.detail)) || jj.error || jj.message || ''; }catch(e){} var er = new Error('HTTP' + r.status); er.status = r.status; er.msg = String(typeof t === 'string' ? t : JSON.stringify(t)); throw er; }
    var j = await r.json(), res = (j.results || []).filter(function(x){ return x && /^https?:\/\//i.test(x.url || ''); }).slice(0, 5);
    if(!res.length) throw new Error('EMPTY');
    var txt = res.map(function(x, i){ return '[' + (i + 1) + '] ' + String(x.title || x.url).slice(0, 120) + ' — ' + x.url + '\n' + String(x.content || '').replace(/\s+/g, ' ').slice(0, 600); }).join('\n\n');
    return {q: q, text: txt, sources: res.map(function(x){ return {uri: x.url, title: String(x.title || x.url).slice(0, 100)}; })};
  }
  function webWhy(e){
    var s = e && e.status;
    if(s === 401 || s === 403) return 'مفتاح Tavily غلط أو مش شغال';
    if(s === 429 || s === 432 || s === 433) return 'حصة Tavily المجانية خلصت';
    if(e && e.message === 'TIMEOUT') return 'بحث Tavily اتأخر';
    if(e && e.message === 'NETWORK') return 'مفيش اتصال ببحث Tavily';
    if(e && e.message === 'EMPTY') return 'البحث ما رجّعش نتايج';
    return 'بحث Tavily فشل' + (s ? ' (' + s + ')' : '');
  }
  function webCtx(w){ return '\n\n=== نتايج بحث الإنترنت (Tavily) للسؤال: ' + w.q + ' ===\n' + w.text + '\n=== نهاية النتايج ===\nاستخدم النتايج دي للمعلومات الخارجية والحديثة بس (أسعار، أخبار، معلومات عامة)، ومتستخدمهاش لبيانات المستخدم نفسه. قول إن المعلومة من الإنترنت، واذكر رقم المصدر [١] زي ما هو، ولو النتايج مش كفاية قول كده بصراحة. الاستثناء الوحيد من «متخترعش أرقام» هو المعلومة الخارجية اللي جاية من النتايج دي.'; }

  /* ===== Gemini (ستريمنج + بحث جوجل) ===== */
  function gChunk(agg, j, hooks){
    if(j && j.error){ var er = new Error('HTTP' + (j.error.code || 0)); er.status = Number(j.error.code) || 0; er.msg = String(j.error.message || ''); er.isAi = true; throw er; }
    var c = j && (j.candidates || [])[0];
    if(!c){ if(j && j.promptFeedback && j.promptFeedback.blockReason) agg.blocked = j.promptFeedback.blockReason; return; }
    ((c.content && c.content.parts) || []).forEach(function(p){
      if(p.thought) return;
      if(p.functionCall){ agg.parts.push(p); agg.calls.push(p.functionCall); return; }
      if(typeof p.text === 'string'){
        var L = agg.parts[agg.parts.length - 1];
        if(L && typeof L.text === 'string'){ L.text += p.text; if(p.thoughtSignature) L.thoughtSignature = p.thoughtSignature; }
        else agg.parts.push(p.thoughtSignature ? {text: p.text, thoughtSignature: p.thoughtSignature} : {text: p.text});
        agg.text += p.text;
      }else agg.parts.push(p);
    });
    var gm = c.groundingMetadata;
    if(gm){
      (gm.webSearchQueries || []).forEach(function(q){ if(agg.g.q.indexOf(q) < 0) agg.g.q.push(q); });
      (gm.groundingChunks || []).forEach(function(k){ var w = k && k.web; if(w && /^https?:\/\//i.test(w.uri || '') && !agg.g.chunks.some(function(x){ return x.uri === w.uri; })) agg.g.chunks.push({uri: w.uri, title: w.title || w.uri}); });
      if(gm.searchEntryPoint && gm.searchEntryPoint.renderedContent) agg.g.html = gm.searchEntryPoint.renderedContent;
    }
    if(agg.text.trim() && hooks.onText) hooks.onText(agg.text);
  }
  async function gOnce(model, body, hooks){
    var key = lsGet(KEYK, ''), ctl = new AbortController(), w = mkWatch(ctl), agg = {parts: [], text: '', calls: [], g: {q: [], chunks: [], html: ''}, model: model};
    w.arm();
    try{
      var r;
      try{ r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':streamGenerateContent?alt=sse', {method: 'POST', signal: ctl.signal, headers: {'content-type': 'application/json', 'x-goog-api-key': key}, body: JSON.stringify(body)}); }
      catch(e){ throw netErr(ctl, e); }
      if(!r.ok){
        var t = ''; try{ var jj = await r.json(); if(Array.isArray(jj)) jj = jj[0]; t = jj.error.message; }catch(e){}
        var er = new Error('HTTP' + r.status); er.status = r.status; er.msg = t; throw er;
      }
      try{ await readSSE(r, function(j){ gChunk(agg, j, hooks); }, function(){ w.arm(); }); }
      catch(e){ if(e && e.isAi) throw e; throw netErr(ctl, e); }
      return agg;
    }finally{ w.stop(); }
  }
  /* بيجرّب الموديل ثم الاحتياطي؛ ولو البحث رفض (400/429) بيجرّب من غير بحث */
  function searchWhy(e){
    if(!e) return '';
    var st = e.status, why = st === 429 ? 'حصة البحث المجانية على مفتاحك خلصت أو مش متاحة للموديل ده' : (st === 403 ? 'مفتاحك مش مسموح له بالبحث' : (st === 404 ? 'الموديل ده مش بيدعم البحث' : (st === 400 ? 'جوجل رفضت طلب البحث' : 'خطأ في البحث')));
    var raw = String(e.msg || '').replace(/\s+/g, ' ').slice(0, 140);
    return why + ' (' + st + ')' + (raw ? ' — ' + raw : '');
  }
  /* بيجرّب البحث على أكتر من موديل الأول (حصة البحث بتختلف من موديل لموديل)، ولو كلهم رفضوا بيجاوب من غير بحث ويقولك السبب الحقيقي */
  /* 8389: بحث جوجل — حصة البحث المجانية لجيميني ٣ شهرية ومشتركة (وبتخلص)، أما جيميني ٢.٥ فليه حصة بحث يومية منفصلة؛ فبنجرّب ٢.٥ الأول وبعدين الباقي */
  /* 8441: الموديل اللي جوجل ردّت عليه 404 (مقفول على المفتاح ده) بنفتكره ٧ أيام وما نجرّبوش تاني — يرجع تلقائي لو اتجدّد */
  var SDEADK = 'masrofati_ai_sdead', SDEAD_MS = 7 * 864e5;
  function sDead(){ try{ var o = JSON.parse(lsGet(SDEADK, '{}')) || {}, n = Date.now(), c = {}; Object.keys(o).forEach(function(k){ if(n - o[k] < SDEAD_MS) c[k] = o[k]; }); return c; }catch(e){ return {}; } }
  function sMarkDead(m){ var o = sDead(); o[m] = Date.now(); lsSet(SDEADK, JSON.stringify(o)); }
  function smList(first){ var all = ['gemini-2.5-flash', 'gemini-2.5-flash-lite', first, 'gemini-flash-latest', 'gemini-flash-lite-latest'].concat(FALLBACKS).filter(function(m, k, arr){ return arr.indexOf(m) === k; }), d = sDead(), ok = all.filter(function(m){ return !d[m]; }); return ok.length ? ok : all; }
  async function gSearchTry(body){
    var sm = smList(lsGet(MODK, DEFMOD)), last = null, log = [];
    for(var j = 0; j < sm.length; j++){
      try{ var r = await gOnce(sm[j], body, NOHOOK); r.tried = log; return r; }
      catch(e){ last = e; if(e.status === 404) sMarkDead(sm[j]); log.push(sm[j] + ' ← ' + (e.status || e.message) + (e.msg ? ' (' + String(e.msg).replace(/\s+/g, ' ').slice(0, 70) + ')' : '')); e.tried = log; if(!(e.status === 400 || e.status === 429 || e.status === 404 || e.status === 403 || e.status === 500 || e.status === 503 || e.message === 'TIMEOUT')) throw e; }
    }
    throw last;
  }
  async function gModels(bodyMain, bodyAlt, hooks){
    var first = lsGet(MODK, DEFMOD), models = [first].concat(FALLBACKS.filter(function(m){ return m !== first; })), lastErr = null, sErr = null;
    if(bodyAlt){
      var sm = smList(first);
      for(var j = 0; j < sm.length; j++){
        try{ return await gOnce(sm[j], bodyMain, hooks); }
        catch(e){
          if(hooks.began()) throw e;
          var q = e.status;
          if(q === 400 || q === 429 || q === 404 || q === 403){ if(!sErr || q === 429) sErr = e; }
          else if(!(q === 503 || q === 500 || e.message === 'TIMEOUT')) throw e;
        }
      }
      bodyMain = bodyAlt;
    }
    for(var i = 0; i < models.length; i++){
      try{ var r = await gOnce(models[i], bodyMain, hooks); if(bodyAlt){ r.noSearch = true; r.searchWhy = searchWhy(sErr); } return r; }
      catch(e){
        lastErr = e; if(hooks.began()) throw e;
        var s = lastErr.status;
        if(!(s === 503 || s === 500 || s === 429 || s === 404 || lastErr.message === 'TIMEOUT') || i === models.length - 1) throw lastErr;   // الموديل مشغول أو خلصت حصته: جرّب اللي بعده
      }
    }
    throw lastErr;
  }
  async function geminiRun(mode, hooks){
    if(!lsGet(KEYK, '')) throw new Error('NOKEY');
    var useSearch = mode === 'chat' && lsGet(SRCHK, '0') === '1' && !curWeb && !lsGet(TAVK, '');
    var base = {contents: trimHist(), generationConfig: {maxOutputTokens: 2500}};
    var ctx = '\n\n=== بيانات المستخدم ===\n' + buildCtx() + (curWeb ? webCtx(curWeb) : '');
    var bodyMain = Object.assign({systemInstruction: {parts: [{text: SYS + (useSearch ? SYS_WEB : '') + ctx}]}, tools: useSearch ? [{google_search: {}}] : GTOOLS}, base);
    var bodyAlt = useSearch ? Object.assign({systemInstruction: {parts: [{text: SYS + ctx}]}, tools: GTOOLS}, base) : null;
    return gModels(bodyMain, bodyAlt, hooks);
  }

  /* ===== الذكاء التاني (متوافق مع OpenAI: Groq / OpenRouter / مخصص) ===== */
  function p2Sys(){ return SYS + (curWeb ? '' : ' (ملحوظة: مفيش بحث في الإنترنت في الرد ده، اعتمد على بيانات التطبيق بس.)') + '\n\n=== بيانات المستخدم ===\n' + buildCtx() + (curWeb ? webCtx(curWeb) : ''); }
  function p2Msgs(arr, sysText){
    var out = [{role: 'system', content: sysText}];
    arr.forEach(function(m){
      var tx = m.parts.map(function(p){ return p.text || ''; }).join('').trim();
      if(!tx && m.parts.some(function(p){ return p.functionCall; })) tx = '[اتعرضت على المستخدم بطاقة تسجيل مصروف]';
      var im = m.parts.filter(function(p){ return p.inlineData; })[0];
      if(!tx && !im) return;
      if(im && m.role !== 'model'){ out.push({role: 'user', content: [{type: 'text', text: tx || 'اقرأ الفاتورة دي وسجّلها'}, {type: 'image_url', image_url: {url: 'data:' + (im.inlineData.mimeType || 'image/jpeg') + ';base64,' + im.inlineData.data}}]}); return; }
      var role = m.role === 'model' ? 'assistant' : 'user', l = out[out.length - 1];
      if(l && l.role === role && typeof l.content === 'string') l.content += '\n' + tx; else out.push({role: role, content: tx});
    });
    return out;
  }
  async function p2Once(cfg, msgs, withTools, hooks){
    var ctl = new AbortController(), w = mkWatch(ctl), agg = {text: '', calls: [], g: {q: [], chunks: [], html: ''}, model: cfg.model}, tc = {};
    var body = {model: cfg.model, messages: msgs, stream: true, max_tokens: 1800};
    if(withTools) body.tools = P2TOOLS;
    w.arm();
    try{
      var r;
      try{ r = await fetch(cfg.base + '/chat/completions', {method: 'POST', signal: ctl.signal, headers: {'content-type': 'application/json', 'authorization': 'Bearer ' + cfg.key}, body: JSON.stringify(body)}); }
      catch(e){ var n0 = netErr(ctl, e); n0.p2 = true; throw n0; }
      if(!r.ok){
        var t = ''; try{ var jj = await r.json(); t = (jj.error && (jj.error.message || jj.error)) || jj.message || ''; }catch(e){}
        var er = new Error('HTTP' + r.status); er.status = r.status; er.msg = String(t); er.p2 = true; throw er;
      }
      try{
        await readSSE(r, function(j){
          if(j.error){ var e2 = new Error('HTTP' + (j.error.code || 0)); e2.status = Number(j.error.code) || 0; e2.msg = String(j.error.message || ''); e2.isAi = true; e2.p2 = true; throw e2; }
          var ch = (j.choices || [])[0], d = ch && (ch.delta || ch.message); if(!d) return;
          if(typeof d.content === 'string' && d.content){ agg.text += d.content; var cl = stripThink(agg.text); if(cl.trim() && hooks.onText) hooks.onText(cl); }
          (d.tool_calls || []).forEach(function(x){ var k = x.index || 0, c = tc[k] || (tc[k] = {name: '', args: ''}); if(x['function']){ if(x['function'].name) c.name += x['function'].name; if(x['function'].arguments) c.args += x['function'].arguments; } });
        }, function(){ w.arm(); });
      }catch(e){ if(e && e.isAi) throw e; var n1 = netErr(ctl, e); n1.p2 = true; throw n1; }
      agg.text = stripThink(agg.text);
      Object.keys(tc).forEach(function(k){ var c = tc[k], a = {}; try{ a = JSON.parse(c.args || '{}'); }catch(e){} if(c.name) agg.calls.push({name: c.name, args: a}); });
      return agg;
    }finally{ w.stop(); }
  }
  async function p2Run(msgs, withTools, hooks, cfgArg){
    var cfg = cfgArg || p2cfg(); if(!cfg) throw new Error('NOP2');
    var r;
    try{ r = await p2Once(cfg, msgs, withTools, hooks); }
    catch(e){
      try{ if(withTools && !hooks.began() && (e.status === 400 || e.status === 404 || e.status === 422)) r = await p2Once(cfg, msgs, false, hooks); else throw e; }
      catch(e3){ e3.pname = cfg.name; throw e3; }
    }
    r.viaNote = cfg.name; return r;
  }

  window.aiOneShot = async function(prompt){
    var gk = lsGet(KEYK, '');
    if(gk){
      try{
        var r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(lsGet(MODK, DEFMOD)) + ':generateContent', {method: 'POST', headers: {'content-type': 'application/json', 'x-goog-api-key': gk}, body: JSON.stringify({contents: [{role: 'user', parts: [{text: prompt}]}], generationConfig: {temperature: 0, maxOutputTokens: 400}})});
        if(r.ok){ var j = await r.json(), t = (((j.candidates || [])[0] || {}).content || {}).parts || []; t = t.map(function(p){ return p.text || ''; }).join('').trim(); if(t) return t; }
      }catch(e){}
    }
    var chain = [p2cfg(), p3cfg(), p4cfg()].filter(Boolean);
    for(var i = 0; i < chain.length; i++){
      try{
        var r2 = await fetch(chain[i].base + '/chat/completions', {method: 'POST', headers: {'content-type': 'application/json', 'authorization': 'Bearer ' + chain[i].key}, body: JSON.stringify({model: chain[i].model, messages: [{role: 'user', content: prompt}], max_tokens: 400, temperature: 0})});
        if(r2.ok){ var j2 = await r2.json(), m2 = ((j2.choices || [])[0] || {}).message || {}, t2 = stripThink(String(m2.content || '')).trim(); if(t2) return t2; }
      }catch(e){}
    }
    return '';
  };

  /* ===== التوزيع: Gemini أولًا، ولو وقع بيجاوب الذكاء التاني ===== */
  async function converse(mode, hooks, hasImg){
    var web = null, webErr = null;
    if(mode === 'chat' && lsGet(SRCHK, '0') === '1' && lsGet(TAVK, '')){
      var wq = lastQ();
      if(wq && WEBRE.test(wq)){ try{ web = await tavilySearch(wq); }catch(e){ webErr = e; } }
    }
    curWeb = web;
    var r0 = await converse2(mode, hooks, hasImg, !!lsGet(TAVK, ''));
    if(web && r0){ r0.g = r0.g || {q: [], chunks: [], html: ''}; r0.g.q = [web.q]; r0.g.chunks = web.sources; r0.webVia = 'Tavily'; }
    if(webErr && r0){ r0.noSearch = true; r0.swhy = webWhy(webErr); }
    curWeb = null;
    return r0;
  }
  async function converse2(mode, hooks, hasImg, tavOn){
    var chain = [p2cfg(), p3cfg(), p4cfg()].filter(Boolean), needTools = mode === 'tool' || lsGet(SRCHK, '0') !== '1' || tavOn;
    async function runChain(why){
      var last = null;
      for(var i = 0; i < chain.length; i++){
        try{ var r = await p2Run(p2Msgs(trimHist(), p2Sys()), needTools, hooks, chain[i]); r.why = why; return r; }
        catch(e){ last = e; if(hooks.began()) throw e; }
      }
      throw last;
    }
    if(!lsGet(KEYK, '') && chain.length) return runChain('');
    try{ return await geminiRun(mode, hooks); }
    catch(e){
      if(!chain.length || hooks.began() || (e && e.message === 'NOKEY')) throw e;
      try{ return await runChain(errShort(e)); }
      catch(e2){ e2.prev = e; throw e2; }
    }
  }

  /* ===== اختبار الاتصال ===== */
  var NOHOOK = {began: function(){ return false; }, onText: null};
  window.aiTest = async function(){
    var o = $('aiTestOut'); o.style.display = 'block'; o.style.whiteSpace = 'pre-line'; o.textContent = '… بجرّب الاتصال';
    saveSet();
    var pan = $('aiSet'); pan.scrollTop = pan.scrollHeight;   // نتيجة الاختبار تحت الحقول: ننزل لها عشان تبان
    var out = [], bad = false; function show(){ o.textContent = out.join('\n'); pan.scrollTop = pan.scrollHeight; }
    if(lsGet(KEYK, '')){
      try{
        var res = await gModels({contents: [{role: 'user', parts: [{text: 'رد بكلمة واحدة بس: تمام'}]}], generationConfig: {maxOutputTokens: 60}}, null, NOHOOK);
        out.push('✅ Gemini شغال (' + (res.model || '') + ')' + (res.text.trim() ? ' — الرد: ' + res.text.trim() : '')); show();
      }catch(e){ bad = true; out.push('❌ Gemini: ' + errCore(e, 'Gemini') + (e && e.status ? '  [كود ' + e.status + ']' : '') + (e && e.raw ? '  [' + e.raw.slice(0, 80) + ']' : '')); show(); }
      if(lsGet(TAVK, '')){
        out.push('… بجرّب بحث Tavily'); show();
        try{ var tr = await tavilySearch('سعر أونصة الذهب عالميا اليوم'); out.pop(); out.push('✅ بحث Tavily شغال (' + tr.sources.length + ' مصادر)'); show(); }
        catch(e){ bad = true; out.pop(); out.push('❌ ' + webWhy(e) + (e && e.msg ? ' — ' + String(e.msg).slice(0, 80) : '')); show(); }
      }else if(!bad && lsGet(SRCHK, '0') === '1'){
        out.push('… بجرّب بحث جوجل'); show();
        try{
          var rs = await gSearchTry({tools: [{google_search: {}}], contents: [{role: 'user', parts: [{text: 'دوّر في جوجل وقولي سعر أونصة الذهب عالميًا النهاردة بالدولار، الرقم بس.'}]}], generationConfig: {maxOutputTokens: 400}});
          out.pop(); out.push(rs.g.q.length || rs.g.chunks.length ? '✅ بحث جوجل شغال على ' + (rs.model || '') + ' (' + (rs.g.q[0] || 'تم') + ')' : 'ℹ️ بحث جوجل متاح، بس الموديل ماستخدموش في الاختبار'); show();
        }catch(e){ bad = true; out.pop(); out.push('⚠️ بحث جوجل مش شغال. الموديلات اللي اتجرّبت:\n' + ((e && e.tried) || []).join('\n')); show(); }
      }
    }else if(!p2cfg() && !p3cfg() && !p4cfg()){ bad = true; out.push('❌ حط مفتاح Gemini الأول.'); show(); }
    var cs = [p2cfg(), p3cfg(), p4cfg()];
    for(var ci = 0; ci < 3; ci++){
      var c2 = cs[ci];
      if(c2){
        out.push('… بجرّب ' + c2.name); show();
        try{
          var r2 = await p2Once(c2, [{role: 'user', content: 'رد بكلمة واحدة بس: تمام'}], false, NOHOOK);
          out.pop(); out.push('✅ ' + c2.name + ' شغال (' + (r2.model || '') + ')' + (r2.text.trim() ? ' — الرد: ' + r2.text.trim().slice(0, 40) : '')); show();
        }catch(e){ bad = true; out.pop(); out.push('❌ ' + c2.name + ': ' + errCore(e, c2.name) + (e && e.status ? '  [كود ' + e.status + ']' : '') + (e && e.raw ? '  [' + e.raw.slice(0, 80) + ']' : '')); show(); }
      }else if($(['aiP2', 'aiP3', 'aiP4'][ci]).value){ out.push('ℹ️ كمّل بيانات ' + ['الذكاء التاني', 'الذكاء التالت', 'الذكاء الرابع'][ci] + ' (المفتاح والموديل).'); show(); }
    }
    if(!bad) setTimeout(function(){ $('aiSet').classList.remove('open'); }, 2400);
  };
  function errCore(e, who){
    if(e && e.message === 'NOKEY') return 'حط مفتاح ' + who + ' الأول من ⚙️ فوق.';
    if(e && (e.status === 401 || e.status === 403 || (e.status === 400 && /api key/i.test(e.msg || '')))) return 'المفتاح غلط أو مش شغال. راجعه من ⚙️.';
    if(e && e.status === 404) return 'اسم الموديل أو العنوان غلط. غيّره من ⚙️.' + (who === 'Gemini' ? ' (مثلًا gemini-flash-latest)' : '');
    if(e && e.status === 429) return 'الحصة المجانية خلصت دلوقتي (الدقيقة أو اليوم). جرّب بعد شوية.';
    if(e && (e.status === 500 || e.status === 503)) return 'السيرفر مشغول، جرّب تاني بعد شوية.';
    if(e && e.message === 'TIMEOUT') return 'الطلب اتأخر أكتر من ٤٠ ثانية واتقفل. اتأكد من النت وجرّب تاني، أو اضغط «اختبار الاتصال» من ⚙️.';
    if(e && e.status) return 'حصلت مشكلة (' + e.status + '). ' + (e.msg || '');
    return 'مفيش اتصال (النت أو الطلب اتمنع). اضغط «اختبار الاتصال» من ⚙️ عشان نعرف السبب.';
  }
  function errText(e){
    var c2 = p2cfg(), who = e && e.p2 ? (e.pname || (c2 ? c2.name : 'الذكاء التاني')) : 'Gemini';
    return (e && e.p2 ? who + ': ' : '') + errCore(e, who) + (e && e.prev ? '\n(Gemini كمان: ' + errCore(e.prev, 'Gemini') + ')' : '');
  }
  function errShort(e){
    var s = e && e.status;
    if(e && e.message === 'NOKEY') return 'مفيش مفتاح Gemini';
    if(s === 429) return 'حصة Gemini خلصت';
    if(s === 500 || s === 503) return 'Gemini مشغول';
    if(s === 401 || s === 403 || (s === 400 && /api key/i.test(e.msg || ''))) return 'مفتاح Gemini مش شغال';
    if(s === 404) return 'موديل Gemini غلط';
    if(e && e.message === 'TIMEOUT') return 'Gemini اتأخر';
    if(e && e.message === 'NETWORK') return 'مفيش اتصال بـ Gemini';
    return 'Gemini وقع';
  }

  /* ===== الصور ===== */
  window.aiPickImg = function(inp){
    var f = inp.files && inp.files[0]; inp.value = ''; if(!f) return;
    var fr = new FileReader();
    fr.onload = function(){ var im = new Image(); im.onload = function(){
      var s = Math.min(1, 1280 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * s); c.height = Math.round(im.height * s);
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      var u = c.toDataURL('image/jpeg', 0.8); pendImg = u.split(',')[1]; $('aiPrevImg').src = u; $('aiPrev').classList.add('open');
    }; im.onerror = function(){ toast('الصورة مش مفهومة، جرّب صورة تانية', false); }; im.src = fr.result; };
    fr.readAsDataURL(f);
  };
  window.aiDropImg = function(){ pendImg = null; $('aiPrev').classList.remove('open'); };

  /* ===== مصادر البحث + اقتراحات جوجل + رأي تاني ===== */
  function mNote(t){ var d = document.createElement('div'); d.className = 'ai-m-note'; d.textContent = t; return d; }
  function addMeta(info){
    var m = document.createElement('div'), g = info.g; m.className = 'ai-meta';
    if(info.viaNote) m.appendChild(mNote('⚡ جاوب ' + info.viaNote + (info.why ? ' (' + info.why + ')' : '')));
    if(info.noSearch) m.appendChild(mNote('⚠️ ' + (info.webVia || info.swhy && /Tavily/.test(info.swhy) ? 'بحث الإنترنت' : 'بحث جوجل') + ' مش متاح دلوقتي، الرد ده من غير بحث.' + (info.swhy ? ' السبب: ' + info.swhy : '')));
    if(g && (g.q.length || g.chunks.length)){
      if(g.q.length) m.appendChild(mNote('🌐 دوّرت في ' + (info.webVia || 'جوجل') + ': ' + g.q.slice(0, 3).join(' • ')));
      if(g.chunks.length){
        var s = document.createElement('div'); s.className = 'ai-srcs';
        g.chunks.slice(0, 6).forEach(function(k){ var a = document.createElement('a'); a.className = 'ai-src'; a.href = k.uri; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.textContent = String(k.title).slice(0, 48); s.appendChild(a); });
        m.appendChild(s);
      }
      if(g.html){   // اقتراحات بحث جوجل (شرط من جوجل لعرضها مع الردود المبنية على البحث) — جوه إطار معزول من غير سكريبت
        var f = document.createElement('iframe'); f.className = 'ai-sug-frame'; f.setAttribute('sandbox', 'allow-popups allow-popups-to-escape-sandbox'); f.setAttribute('title', 'اقتراحات بحث جوجل'); f.setAttribute('referrerpolicy', 'no-referrer');
        f.srcdoc = '<base target="_blank">' + String(g.html).replace(/\btarget\s*=\s*(["'])[^"']*\1/gi, 'target="_blank"');
        m.appendChild(f);
      }
    }
    [p2cfg(), p3cfg(), p4cfg()].forEach(function(c, ci){
      if(!c || !info.answer) return;
      var lbl = ['رأي تاني', 'رأي تالت', 'رأي رابع'][ci], b = document.createElement('button'); b.className = 'ai-rev'; b.textContent = '🔁 ' + lbl + ' (' + c.name + ')';
      b.onclick = function(){ secondOpinion(b, info.answer, info.idx, c, lbl); };
      m.appendChild(b);
    });
    if(m.childNodes.length){ $('aiMsgs').appendChild(m); endScroll(); }
  }
  async function secondOpinion(btn, answer, idx, cfg, lbl){
    lbl = lbl || 'رأي تاني'; cfg = cfg || p2cfg(); if(!cfg){ toast('فعّل الذكاء التاني من ⚙️ الأول', false); return; }
    if(busy) return; busy = true; btn.disabled = true;
    var ty = typingEl(), bub = null, typer = null;
    var hooks = {
      began: function(){ return !!bub; },
      onText: function(t){
        if(!bub){ ty.remove(); bub = bubble('a alt', '<div class="ai-alt-h">🔁 ' + lbl + ' · ' + esc(cfg.name) + '</div><div class="ai-alt-t"></div>'); typer = makeTyper(bub.querySelector('.ai-alt-t')); bub.onclick = function(){ typer.skip(); }; }
        typer.set(t);
      }
    };
    try{
      var msgs = p2Msgs(trimHist(hist.slice(0, idx)), p2Sys()), l = msgs[msgs.length - 1];
      var q = 'ده رد مساعد تاني على سؤالي:\n«' + String(answer).slice(0, 3000) + '»\n\nراجعه وادّيني رأيك باختصار: صحّح أي رقم أو حساب غلط بالاعتماد على بياناتي، وضيف أي حاجة مهمة ناقصة، وقول لو متفق معاه.';
      if(l && l.role === 'user' && Array.isArray(l.content)) l.content.push({type: 'text', text: q}); else if(l && l.role === 'user') l.content += '\n\n' + q; else msgs.push({role: 'user', content: q});
      var res = await p2Run(msgs, false, hooks, cfg), tx = String(res.text || '').trim();
      if(ty.parentNode) ty.remove();
      if(!tx){ bubble('a err', 'الذكاء التاني مردّش. جرّب تاني.'); btn.disabled = false; }
      else{
        if(!bub) hooks.onText(res.text);
        await typer.finish(); bub.onclick = null;
        hist.push({role: 'user', parts: [{text: '[' + lbl + ' من ' + cfg.name + ' على الرد اللي فات: ' + tx.slice(0, 1200) + ']'}], b: bub ? bub.dataset.mid : undefined});
      }
    }catch(e){
      if(ty.parentNode) ty.remove(); if(typer) typer.skip(); if(bub) bub.onclick = null;
      bubble('a err', esc(errText(e))); btn.disabled = false;
    }
    busy = false;
  }

  /* ===== الإرسال ===== */
  /* ===== صوت: تتكلم للروبوت (🎤) وهو يرد بصوته (🔊) ===== */
  var voiceFlag = false, rec = null, recOn = false, noKeyHint = false;
  function speakClean(t){ return String(t || '').replace(/<[^>]*>/g, ' ').replace(/https?:\/\/\S+/g, ' ').replace(/[*_#`>|~\[\]]/g, ' ').replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, ' ').replace(/\s+/g, ' ').trim(); }
  function aiStopSpeak(){ try{ window.speechSynthesis.cancel(); }catch(e){} }
  function aiSpeak(t){
    try{
      var ss = window.speechSynthesis; if(!ss || typeof SpeechSynthesisUtterance === 'undefined') return;
      ss.cancel();
      var clean = speakClean(t).slice(0, 900); if(!clean) return;
      var parts = [];
      (clean.match(/[^.!؟?]+[.!؟?]*/g) || [clean]).forEach(function(x){
        while(x.length > 200){ var k = x.lastIndexOf(' ', 200); if(k < 40) k = 200; parts.push(x.slice(0, k)); x = x.slice(k).trim(); }
        if(x) parts.push(x);
      });
      var vs = []; try{ vs = ss.getVoices() || []; }catch(e){}
      var v = vs.filter(function(z){ return /^ar/i.test(z.lang || ''); })[0];
      parts.forEach(function(x){ var u = new SpeechSynthesisUtterance(x); u.lang = 'ar-EG'; u.rate = 1; if(v) u.voice = v; ss.speak(u); });
    }catch(e){}
  }
  $('aiAutoMic').addEventListener('change', function(){ lsSet('masrofati_ai_automic', this.checked ? '1' : '0'); });
  $('aiVoiceOut').addEventListener('change', function(){ lsSet('masrofati_ai_voiceout', this.checked ? '1' : '0'); });
  window.aiMic = function(){
    aiStopSpeak();
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if(!SR){ toast('المتصفح ده مش بيدعم التحدث. افتح التطبيق من Chrome.', false); return; }
    if(recOn){ try{ rec.stop(); }catch(e){} return; }
    if(busy) return;
    var btn = $('aiMic'), got = '', sent = false;
    rec = new SR(); rec.lang = 'ar-EG'; rec.interimResults = true; rec.continuous = false; rec.maxAlternatives = 1;
    rec.onstart = function(){ recOn = true; btn.classList.add('rec'); };
    rec.onresult = function(ev){ var x = ''; for(var i = 0; i < ev.results.length; i++) x += ev.results[i][0].transcript; got = x; $('aiIn').value = x; };
    rec.onerror = function(ev){
      var c = ev && ev.error;
      if(c === 'not-allowed' || c === 'service-not-allowed') toast('اسمح للتطبيق باستخدام الميكروفون من إعدادات المتصفح.', false);
      else if(c === 'no-speech') toast('مسمعتش حاجة، جرّب تاني.', false);
      else if(c === 'network') toast('التحدث محتاج إنترنت.', false);
    };
    rec.onend = function(){ recOn = false; btn.classList.remove('rec'); if(got.trim() && !sent){ sent = true; voiceFlag = true; window.aiSend(); } };
    try{ rec.start(); }catch(e){ recOn = false; btn.classList.remove('rec'); }
  };
  window.aiSend = async function(){
    if(busy){ voiceFlag = false; return; }
    var fromVoice = voiceFlag; voiceFlag = false; aiStopSpeak();
    var txt = $('aiIn').value.trim(), img = pendImg; if(!txt && !img) return;
    $('aiIn').value = ''; pendImg = null; $('aiPrev').classList.remove('open');
    $('aiSet').classList.remove('open');
    var sg = document.querySelector('#aiMsgs .ai-sug'); if(sg) sg.remove();
    var shown = (img ? '<img src="data:image/jpeg;base64,' + img + '" alt="">' : '') + fmtTxt(txt || 'اقرأ الفاتورة دي وسجّلها');
    var ub = bubble('u', shown); aeCloseBar();
    var uparts = img ? [{inlineData: {mimeType: 'image/jpeg', data: img}}, {text: txt || 'اقرأ الفاتورة دي وسجّلها'}] : [{text: txt}];
    hist.push({role: 'user', parts: uparts, b: ub.dataset.mid});
    busy = true;
    var ty = typingEl(), bub = null, typer = null, pushed = false, mode = isExpenseIntent(txt, img) ? 'tool' : 'chat', autoGo = false;
    var hooks = {
      began: function(){ return !!bub; },
      onText: function(t){
        if(!bub){ ty.remove(); bub = bubble('a', ''); typer = makeTyper(bub); bub.onclick = function(){ typer.skip(); }; }   // أول حروف الرد: النقط تختفي والكتابة تبدأ
        typer.set(t);
      }
    };
    try{
      var res = await converse(mode, hooks, !!img);
      if(ty.parentNode) ty.remove();
      if(img){ hist[hist.length - 1] = {role: 'user', parts: [{text: (txt || 'اقرأ الفاتورة دي وسجّلها') + ' [صورة فاتورة اتبعتت]'}], b: ub.dataset.mid}; }
      var calls = res.calls || [], out = String(res.text || '').trim();
      if(!out && !calls.length){
        hist.pop(); pushed = true;
        bubble('a err', 'المساعد مردّش (ممكن الرد اتحجب). جرّب صياغة تانية.');
      }else{
        if(out && !bub) hooks.onText(res.text);   // لو الرد وصل مرة واحدة برضه يتكتب قدامك
        if(typer){ await typer.finish(); bub.onclick = null; }
        if(out && (fromVoice || lsGet('masrofati_ai_voiceout', '0') === '1')) aiSpeak(out);
        var mIdx;
        if(res.parts){
          hist.push({role: 'model', parts: res.parts}); mIdx = hist.length - 1;
          if(calls.length) hist.push({role: 'user', parts: calls.map(function(fc){ return {functionResponse: {name: fc.name, response: {result: 'اتعرضت بطاقة تأكيد على المستخدم'}}}; })});
        }else{
          hist.push({role: 'model', parts: [{text: out || '[اتعرضت بطاقة تسجيل مصروف على المستخدم]'}]}); mIdx = hist.length - 1;
        }
        pushed = true;
        runExpenseCalls(calls);
        if(calls.length && !out){ var cb = bubble('a', 'راجع البطاقة وأكّد 👇'); if(!bub) bub = cb; }
        if(bub && bub.dataset.mid){ if(hist[mIdx]) hist[mIdx].b = bub.dataset.mid; if(res.parts && calls.length && hist[mIdx + 1]) hist[mIdx + 1].b = bub.dataset.mid; }
        addMeta({g: res.g, viaNote: res.viaNote, why: res.why, noSearch: res.noSearch, swhy: res.searchWhy, answer: out, idx: mIdx});
        autoGo = mode === 'chat' && !calls.length && !res.viaNote && out.length > 25 && lsGet(AUTOK, '0') === '1';
      }
    }catch(e){
      if(ty.parentNode) ty.remove(); if(typer) typer.skip(); if(bub) bub.onclick = null;
      if(!pushed) hist.pop();
      bubble('a err', esc(errText(e)));
    }
    busy = false;
    if(autoGo){   // الذكاء التاني والتالت بيردوا لوحدهم واحد ورا التاني
      var ms = document.querySelectorAll('#aiMsgs .ai-meta'), lastM = ms[ms.length - 1], bs = lastM ? [].slice.call(lastM.querySelectorAll('button.ai-rev')) : [];
      for(var bi = 0; bi < bs.length; bi++){
        if(bs[bi].disabled) continue; bs[bi].click();
        while(busy) await new Promise(function(r){ setTimeout(r, 200); });
      }
    }
  };

  /* ===== بطاقة تأكيد تسجيل المصروف ===== */
  function matchGroup(list, name){
    if(!list.length) return ''; var n = norm(name); if(!n) return '';
    var ex = list.find(function(g){ return norm(g.name) === n || norm(g.path) === n; }); if(ex) return ex.id;
    var part = list.find(function(g){ var a = norm(g.name); return a && (a.indexOf(n) > -1 || n.indexOf(a) > -1); }); return part ? part.id : '';
  }
  /* 8497: بطاقات تأكيد لكل الأصناف (add_expense لكل صنف، أو add_expenses بقايمة) + زر «سجّل الكل» */
  function runExpenseCalls(calls){
    var cards = [];
    (calls || []).forEach(function(fc){
      var a = fc.args || {};
      if(fc.name === 'add_expense'){ cards.push(expenseCard(a)); }
      else if(fc.name === 'add_expenses'){
        var it = a.items; if(typeof it === 'string'){ try{ it = JSON.parse(it); }catch(e){ it = []; } }
        (Array.isArray(it) ? it : []).slice(0, 40).forEach(function(x){ if(x && typeof x === 'object') cards.push(expenseCard(x)); });
      }
    });
    cards = cards.filter(Boolean);
    if(cards.length > 1){
      var bar = document.createElement('div'); bar.className = 'ai-card';
      bar.innerHTML = '<div class="ai-row"><button class="ai-ok">✅ سجّل الكل (' + cards.length + ')</button></div>';
      bar.querySelector('.ai-ok').onclick = function(){
        var n = 0; cards.forEach(function(c){ var b = c.querySelector('.ai-ok'); if(b && !c.classList.contains('done')){ b.click(); if(c.classList.contains('done')) n++; } });
        if(n === cards.length){ bar.remove(); } else { toast('اتسجّل ' + n + ' من ' + cards.length + ' — كمّل الباقي (اختار المجموعة أو صحّح الاسم والمبلغ)', false); }
      };
      $('aiMsgs').appendChild(bar); endScroll();
    }
    return cards;
  }
  window.aiRunExpenseCalls = runExpenseCalls;
  function expenseCard(inp){
    var today = dateToInputValue(Date.now()), date = /^\d{4}-\d{2}-\d{2}$/.test(inp.date || '') ? inp.date : today;
    var card = document.createElement('div'); card.className = 'ai-card';
    card.innerHTML = '<h4>🧾 تسجيل مصروف — راجع وأكّد</h4><label>الاسم</label><input type="text" class="c-name"><label>المبلغ</label><input type="number" class="c-amt" inputmode="decimal" step="any"><label>المجموعة</label><select class="c-grp"></select><label>التاريخ</label><input type="date" class="c-date"><div class="ai-row"><button class="ai-ok">✅ سجّل</button><button class="ai-no">إلغاء</button></div>';
    var q = function(c){ return card.querySelector(c); };
    q('.c-name').value = inp.name || ''; q('.c-amt').value = Number(inp.amount) || ''; q('.c-date').value = date;
    function fillGroups(keep){
      var d = q('.c-date').value || today, mon = (data[+d.slice(0, 4)] || {})[+d.slice(5, 7) - 1], list = groupsOf(mon), sel = q('.c-grp');
      sel.innerHTML = list.length ? '<option value="">— اختار المجموعة —</option>' : '<option value="">مفيش مجموعات في الشهر ده</option>';
      list.forEach(function(g){ var o = document.createElement('option'); o.value = g.id; o.textContent = g.path; sel.appendChild(o); });
      sel.value = keep && list.some(function(g){ return g.id === keep; }) ? keep : matchGroup(list, inp.group_name);
    }
    fillGroups(''); q('.c-date').onchange = function(){ fillGroups(q('.c-grp').value); };
    q('.ai-no').onclick = function(){ card.remove(); };
    q('.ai-ok').onclick = function(){
      var name = q('.c-name').value.trim(), amt = Number(q('.c-amt').value), gid = q('.c-grp').value, d = q('.c-date').value || today;
      if(!name || !(amt > 0)){ toast('اكتب الاسم والمبلغ', false); return; }
      var y = +d.slice(0, 4), m = +d.slice(5, 7) - 1, mon = (data[y] || {})[m];
      if(!mon){ toast('السنة دي مش متاحة للتسجيل — غيّر السنة من الشاشة الرئيسية', false); return; }
      if(!gid){ toast('اختار المجموعة', false); return; }
      var f = findNode(mon.groups, gid); if(!f){ toast('المجموعة مش موجودة', false); return; }
      var now = Date.now();
      f.node.children.push({id: uid(), type: 'expense', name: name, amount: amt, counted: true, date: inputValueToDate(d, now), createdAt: now, icon: '🧾'});
      save(); try{ renderMonths(); }catch(e){}
      card.classList.add('done'); card.innerHTML = '<h4>✅ اتسجّل: ' + esc(name) + ' — ' + esc(fmt(amt)) + '</h4><div style="opacity:.75;font-size:13.5px;">في «' + esc(f.node.name) + '» — ' + esc(d) + '</div>';
      hist.push({role: 'user', parts: [{text: '[تم تسجيل المصروف: ' + name + ' ' + amt + ' في ' + f.node.name + ']'}]}); toast('اتسجّل المصروف ✅', true);
    };
    $('aiMsgs').appendChild(card); endScroll(); return card;
  }

  /* ===== 8442: تعديل ومسح رسايل المحادثة — اضغط على أي رسالة يظهر ✏️ تعديل / 🗑️ مسح / 📋 نسخ ===== */
  var aeBar = null;
  function aeCloseBar(){ if(aeBar){ if(aeBar._b) aeBar._b.classList.remove('ae-sel'); aeBar.remove(); aeBar = null; } }
  function aePlain(t){ return String(t || '').replace(/\*\*/g, '').replace(/\s+/g, ' ').trim(); }
  function aeUTxt(m){ return (m.parts || []).map(function(p){ return p.text || ''; }).join(' ').trim(); }
  function aeMTxt(m){ return (m.parts || []).filter(function(p){ return p.text; }).map(function(p){ return p.text; }).join('\n'); }
  function aeHasFR(m){ return (m.parts || []).some(function(p){ return p.functionResponse; }); }
  function aeHasFC(m){ return (m.parts || []).some(function(p){ return p.functionCall; }); }
  /* مكان الرسالة في سجل المحادثة اللي بيتبعت للذكاء (بالمعرّف، ولو محادثة قديمة بالنص) */
  function aeFind(b){
    var mid = b.dataset.mid, i, m;
    if(mid){ for(i = 0; i < hist.length; i++) if(hist[i].b === mid && !aeHasFR(hist[i])) return i; }
    var t = aePlain(b.textContent);
    if(b.classList.contains('u')){ for(i = hist.length - 1; i >= 0; i--){ m = hist[i]; if(m.role === 'user' && !m.b && !aeHasFR(m) && aePlain(aeUTxt(m).replace(/\s*\[صورة فاتورة اتبعتت\]$/, '')) === t) return i; } }
    else if(!b.classList.contains('alt')){ for(i = hist.length - 1; i >= 0; i--){ m = hist[i]; if(m.role === 'model' && !m.b && aePlain(aeMTxt(m)) === t) return i; } }
    return -1;
  }
  function aeRaw(b){
    var i = aeFind(b);
    if(b.classList.contains('alt')){ var el = b.querySelector('.ai-alt-t'); return (el ? el.textContent : b.textContent).trim(); }
    if(i > -1){ var t = b.classList.contains('u') ? aeUTxt(hist[i]).replace(/\s*\[صورة فاتورة اتبعتت\]$/, '') : aeMTxt(hist[i]); if(t) return t; }
    return b.textContent.trim();
  }
  function aeCopy(b){
    var el = b.classList.contains('alt') ? (b.querySelector('.ai-alt-t') || b) : b, t = el.textContent.trim();
    function ok(){ toast('اتنسخت ✅', true); }
    function old(){ try{ var ta = document.createElement('textarea'); ta.value = t; ta.style.cssText = 'position:fixed;opacity:0;'; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); ok(); }catch(e){ toast('ماقدرتش أنسخ', false); } }
    try{ if(navigator.clipboard && navigator.clipboard.writeText){ navigator.clipboard.writeText(t).then(ok, old); } else old(); }catch(e){ old(); }
  }
  /* 8443: تأكيد المسح جوه التطبيق (نافذة confirm بتتمنع في بعض المتصفحات فكان المسح مش بيشتغل) */
  function aeAsk(b, q, opts){ if(!aeBar) return; aeBar.innerHTML = ''; var s = document.createElement('span'); s.className = 'ae-q'; s.textContent = q; aeBar.appendChild(s); (opts || [['✅ أيوه، امسح', 'del', function(){ aeDelete(b, true); }], ['لأ', '', function(){ aeOpenBar(b); }]]).forEach(function(a){ var x = document.createElement('button'); x.type = 'button'; x.textContent = a[0]; if(a[1]) x.className = a[1]; x.onclick = function(ev){ ev.stopPropagation(); a[2](); }; aeBar.appendChild(x); }); }
  function aeDelete(b, sure){
    if(busy){ toast('استنى المساعد يخلّص رده الأول', false); return; }
    var isU = b.classList.contains('u'), list = [b], n = b.nextElementSibling, hasRep = false;
    if(isU){ while(n && !(n.classList.contains('ai-b') && n.classList.contains('u'))){ if(!n.classList.contains('ai-act')) hasRep = true; list.push(n); n = n.nextElementSibling; } }
    else { while(n && n.classList.contains('ai-meta')){ list.push(n); n = n.nextElementSibling; } }
    /* 8448: مسح رسالتي بس من غير رد المساعد */
    if(isU && sure === 'one') list = [b];
    if(!sure){
      if(isU && hasRep){ aeAsk(b, 'تمسح إيه؟', [['🗑️ رسالتي بس', 'del', function(){ aeDelete(b, 'one'); }], ['🗑️ رسالتي والرد', 'del', function(){ aeDelete(b, true); }], ['لأ', '', function(){ aeOpenBar(b); }]]); return; }
      aeAsk(b, 'تمسح الرسالة دي؟'); return;
    }
    var mids = {}, del = {};
    list.forEach(function(el){ if(el.dataset && el.dataset.mid) mids[el.dataset.mid] = 1; });
    hist.forEach(function(m, k){ if(m.b && mids[m.b]) del[k] = 1; });
    list.forEach(function(el){ if(el.classList.contains('ai-b') && el.dataset.mid){ var k = aeFind(el); if(k > -1) del[k] = 1; } });
    Object.keys(del).forEach(function(k){ k = +k; if(hist[k] && hist[k].role === 'model' && aeHasFC(hist[k]) && hist[k + 1] && aeHasFR(hist[k + 1])) del[k + 1] = 1; });
    hist = hist.filter(function(m, k){ return !del[k]; });
    aeCloseBar();
    list.forEach(function(el){ el.remove(); });
    if(!$('aiMsgs').children.length) welcome();
    toast('اتمسحت ✅', true);
  }
  function aeApply(b, nt, resend){
    var i = aeFind(b), isU = b.classList.contains('u'), isAlt = b.classList.contains('alt');
    if(resend){
      if(busy){ toast('استنى المساعد يخلّص رده الأول', false); return; }
      if(i > -1) hist.length = i;
      var n = b.nextElementSibling; while(n){ var nx = n.nextElementSibling; n.remove(); n = nx; }
      aeCloseBar(); b.remove();
      $('aiIn').value = nt; window.aiSend(); return;
    }
    if(isU){ b.innerHTML = fmtTxt(nt); if(i > -1) hist[i].parts = [{text: nt}]; }
    else if(isAlt){
      var el = b.querySelector('.ai-alt-t'); if(el) el.innerHTML = fmtLive(nt, false);
      if(i > -1 && hist[i].parts && hist[i].parts[0] && typeof hist[i].parts[0].text === 'string') hist[i].parts[0].text = hist[i].parts[0].text.replace(/(على الرد اللي فات:)[\s\S]*\]$/, function(m, a){ return a + ' ' + nt.slice(0, 1200) + ']'; });
    } else {
      b.innerHTML = fmtLive(nt, false);
      if(i > -1){ var done = false, np = []; (hist[i].parts || []).forEach(function(p){ if(typeof p.text === 'string' && !p.functionCall){ if(!done){ p.text = nt; np.push(p); done = true; } } else np.push(p); }); if(!done) np.unshift({text: nt}); hist[i].parts = np; }
    }
    aeCloseBar(); chatSaveSoon(); toast('اتعدّلت ✅', true);
  }
  function aeEdit(b){
    if(busy){ toast('استنى المساعد يخلّص رده الأول', false); return; }
    if(b.querySelector('img') || /^\s*📷/.test(b.textContent)){ toast('الرسالة اللي فيها صورة ما ينفعش تتعدّل — تقدر تمسحها', false); return; }
    var isU = b.classList.contains('u'), old = document.getElementById('aiEd'); if(old) old.remove();
    var ov = document.createElement('div'); ov.id = 'aiEd';
    ov.innerHTML = '<div class="ae-box"><h4>' + (isU ? '✏️ تعديل رسالتك' : '✏️ تعديل رد المساعد') + '</h4><textarea dir="auto"></textarea>' + (isU ? '<div class="ae-note">«حفظ وإرسال تاني» بيمسح اللي بعد الرسالة دي ويبعتها للمساعد من جديد. «حفظ بس» بيغيّر النص من غير ما يبعت.</div>' : '<div class="ae-note">التعديل بيغيّر الكلام عندك وفي سياق المحادثة اللي المساعد بيشوفه.</div>') + '<div class="ae-row">' + (isU ? '<button type="button" class="pri" data-a="send">📤 حفظ وإرسال تاني</button><button type="button" data-a="save">💾 حفظ بس</button>' : '<button type="button" class="pri" data-a="save">💾 حفظ</button>') + '<button type="button" data-a="x">إلغاء</button></div></div>';
    var ta = ov.querySelector('textarea'), orig = aeRaw(b); ta.value = orig;
    ov.onclick = function(e){
      if(e.target === ov){ ov.remove(); return; }
      var a = e.target.getAttribute && e.target.getAttribute('data-a'); if(!a) return;
      if(a === 'x'){ ov.remove(); return; }
      var nt = ta.value.trim(); if(!nt){ toast('اكتب نص الرسالة', false); return; }
      if(a === 'save' && nt === orig.trim()){ ov.remove(); aeCloseBar(); return; }
      ov.remove(); aeApply(b, nt, a === 'send');
    };
    $('aiOv').appendChild(ov); setTimeout(function(){ try{ ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); }catch(e){} }, 60);
  }
  function aeOpenBar(b){
    aeCloseBar();
    var isErr = b.classList.contains('err'), isU = b.classList.contains('u'), bar = document.createElement('div');
    bar.className = 'ai-act ' + (isU ? 'u' : 'a'); bar._b = b;
    function mk(txt, cls, fn){ var x = document.createElement('button'); x.type = 'button'; x.textContent = txt; if(cls) x.className = cls; x.onclick = function(ev){ ev.stopPropagation(); fn(b); }; bar.appendChild(x); }
    if(!isErr){ mk('✏️ تعديل', '', aeEdit); mk('📋 نسخ', '', aeCopy); }
    mk(isU ? '🗑️ مسح رسالتي' : '🗑️ مسح الرد', 'del', aeDelete);
    var at = b; while(at.nextElementSibling && at.nextElementSibling.classList.contains('ai-meta')) at = at.nextElementSibling;
    at.parentNode.insertBefore(bar, at.nextSibling); b.classList.add('ae-sel'); aeBar = bar;
    try{ bar.scrollIntoView({block: 'nearest', behavior: 'smooth'}); }catch(e){}
  }
  $('aiMsgs').addEventListener('click', function(e){
    var t = e.target; if(!t || !t.closest) return;
    if(t.closest('.ai-act') || t.closest('a,button,input,textarea,select,iframe,label')) return;
    var b = t.closest('.ai-b');
    if(!b || !(b.dataset.mid || b.classList.contains('err'))){ aeCloseBar(); return; }
    if(busy) return;
    try{ if(window.getSelection && String(window.getSelection()).length) return; }catch(er){}
    if(aeBar && aeBar._b === b){ aeCloseBar(); return; }
    aeOpenBar(b);
  });
})();
