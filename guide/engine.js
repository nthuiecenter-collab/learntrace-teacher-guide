/* 學跡 LearnTrace 教師互動學習中心：引導引擎。
   掛在「假資料模式」建出來的模擬教師端上，不改教師端的程式；教學內容全部在 guides.js。
   三種跑法共用同一份步驟：watch（自動示範）、do（自己操作）、challenge（情境挑戰）；另有 free（自由探索）。 */
(function () {
  'use strict';
  var D = window.LT_GUIDES; if (!D) return;
  var ROOT = window.LT_ROOT || '';
  function curPath() { var p = location.pathname; return (ROOT && p.indexOf(ROOT) === 0 ? p.slice(ROOT.length) : p) || '/'; }   /* 去掉子路徑之後的網址 */
  var SS = 'lt.guide.run', LS = 'lt.guide.progress';
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var run = read(sessionStorage, SS);           // { id, i, mode, playing, from }
  var guide = run && D.guides[run.id];
  var ui = {}, timer = null, busy = false, token = 0;

  function read(st, k) { try { return JSON.parse(st.getItem(k) || 'null'); } catch (e) { return null; } }
  function save() { if (run) sessionStorage.setItem(SS, JSON.stringify(run)); else sessionStorage.removeItem(SS); }
  function progress() { return read(localStorage, LS) || {}; }
  function markDone(id, mode) { var p = progress(); p[id] = p[id] || {}; p[id][mode] = Date.now(); localStorage.setItem(LS, JSON.stringify(p)); }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function esc(s) { return String(s).replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; }); }
  function rich(s) { return esc(s).replace(/「([^」]*)」/g, '<b>「$1」</b>'); }

  /* ---------- 在真的畫面上找元素 ---------- */
  var TAGS = { b: 'button,[role=button]', a: 'a', h: 'h1,h2,h3', i: 'input,textarea,select', t: 'button,a,label,summary,[role=tab],[role=radio],li,span,p,div' };
  function txt(e) { return (e.innerText || e.getAttribute('aria-label') || e.getAttribute('placeholder') || e.getAttribute('title') || '').replace(/\s+/g, ' ').trim(); }
  function vis(e) { var r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1 && r.right > 4 && r.left < innerWidth - 4 && getComputedStyle(e).visibility !== 'hidden'; /* 收在畫面外的面板不算看得到 */ }
  function findAll(q) {
    if (!q) return [];
    var scope = q.in ? document.querySelector(q.in) : document; if (!scope) return [];
    var out = [];
    Object.keys(TAGS).forEach(function (k) {
      if (!q[k]) return; var re = new RegExp(q[k]);
      var m = [].filter.call(scope.querySelectorAll(TAGS[k]), function (e) { return re.test(txt(e)); });
      if (k === 't') m = m.filter(function (e) { return !m.some(function (o) { return o !== e && e.contains(o); }); });
      out = out.concat(m);
    });
    if (q.s) out = out.concat([].slice.call(scope.querySelectorAll(q.s)));
    out = out.filter(function (e) { return vis(e) && !e.closest('.ltg'); });
    if (q.inView) out = out.filter(function (e) { var r = e.getBoundingClientRect(); return r.top < innerHeight - 40 && r.bottom > 8; });
    if (q.main) out = out.filter(function (e) { return !e.closest('nav,aside,header'); });
    return out;
  }
  function find(q) { var a = findAll(q); if (!a.length) return null; return q.last ? a[a.length - 1] : a[q.nth || 0] || null; }
  function test(c) {
    if (!c) return true;
    if (c.url && !new RegExp(c.url).test(curPath() + location.search)) return false;
    if (c.has && !find(c.has)) return false;
    if (c.gone && find(c.gone)) return false;
    if (c.count) { var n = findAll(c.count.of).length; if (c.count.min != null && n < c.count.min) return false; if (c.count.is != null && n !== c.count.is) return false; }
    if (c.text && !new RegExp(c.text).test((document.querySelector(c.textIn || 'main') || document.body).innerText.replace(/\s+/g, ' '))) return false;
    return true;
  }
  function waitFor(fn, ms) {
    var t0 = Date.now(), my = token;
    return new Promise(function (res) { (function tick() { if (my !== token) return res(null); var v = fn(); if (v) return res(v); if (Date.now() - t0 > (ms || 8000)) return res(null); setTimeout(tick, 120); })(); });
  }
  function atRoute(r) {
    if (!r) return true; var u = new URL(r, location.origin);
    if (u.pathname.replace(/\/$/, '') !== curPath().replace(/\/$/, '')) return false;
    var here = new URLSearchParams(location.search), ok = true;
    u.searchParams.forEach(function (v, k) { if (here.get(k) !== v) ok = false; });
    return ok;
  }

  /* ---------- 對畫面做動作（自動示範與補進度共用） ---------- */
  function setValue(e, v) {
    var proto = e.tagName === 'SELECT' ? HTMLSelectElement.prototype : e.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(proto, 'value').set.call(e, v);
    e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true }));
  }
  async function act(step, fast) {
    if (step.kind === 'info' || step.kind === 'wait' || (step.minWidth && innerWidth < step.minWidth)) return true;
    var e = await waitFor(function () { return find(step.target); }, fast ? 6000 : 9000); if (!e) return false;
    if (step.kind === 'type') {
      e.focus(); var v = step.value || '';
      if (fast || reduce) setValue(e, v); else for (var k = 1; k <= v.length; k++) { setValue(e, v.slice(0, k)); await sleep(45); }
    } else if (step.kind === 'select') {
      var o = [].find.call(e.options, function (x) { return new RegExp(step.value).test(x.textContent.trim()); }); if (o) setValue(e, o.value);
    } else { ui.self = true; e.click(); ui.self = false; }
    return true;
  }
  async function settle(step, fast) {
    if (step.until) await waitFor(function () { return test(step.until); }, step.timeout || 12000);
    await sleep(fast ? 180 : 420);
  }

  /* ---------- 介面：焦點框、提示卡、控制列、游標 ---------- */
  function build() {
    var root = ui.root = el('div', 'ltg');
    ui.ring = el('div', 'ltg-ring'); ui.arrow = el('div', 'ltg-arrow', '<svg viewBox="0 0 24 24"><path d="M12 4v14m0 0l-6-6m6 6l6-6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>');
    ui.cursor = el('div', 'ltg-cursor'); ui.card = el('div', 'ltg-card'); ui.bar = el('div', 'ltg-bar'); ui.toast = el('div', 'ltg-toast'); ui.list = el('div', 'ltg-list'); ui.sheet = el('div', 'ltg-sheet');
    [ui.ring, ui.arrow, ui.cursor, ui.card, ui.list, ui.bar, ui.toast, ui.sheet].forEach(function (x) { root.appendChild(x); });
    document.body.appendChild(root);
    root.addEventListener('click', onUi);
    setInterval(function () { if (!document.body.contains(root)) document.body.appendChild(root); }, 300);   // 畫面整個重畫時把引導層放回去
  }
  function lowBar() { return /\/teach$/.test(curPath()) && innerWidth < 1100; }   // iPad 的課堂畫面底部有自己的工具列：控制列放上面
  function place() {
    if (ui.root && !document.body.contains(ui.root)) document.body.appendChild(ui.root);   // 畫面整個重畫時把引導層放回去
    if (!run || !guide || run.mode === 'free') return;
    var step = guide.steps[run.i], e = step && step.target && !ui.hide ? find(step.target) : null;
    ui.el = e;
    if (!e) { ui.ring.classList.remove('on'); ui.arrow.classList.remove('on'); ui.bar.classList.toggle('lift', lowBar()); dock(null); return; }
    var r = e.getBoundingClientRect(), p = 6;
    ui.ring.style.cssText = 'left:' + (r.left - p) + 'px;top:' + (r.top - p) + 'px;width:' + (r.width + p * 2) + 'px;height:' + (r.height + p * 2) + 'px';
    ui.ring.classList.add('on');
    var showArrow = run.mode !== 'watch' && step.kind !== 'info' && step.kind !== 'wait';
    ui.arrow.classList.toggle('on', showArrow);
    var above = r.top > 70;
    ui.arrow.style.cssText = 'left:' + (r.left + r.width / 2 - 16) + 'px;top:' + (above ? r.top - 46 : r.bottom + 12) + 'px';
    ui.arrow.classList.toggle('up', !above);
    var lift = lowBar(), bw = (ui.bar.offsetWidth || 420) / 2 + 12, cx = innerWidth / 2, by = innerHeight - (lift ? 88 : 16) - 60;
    var hit = r.bottom > by && r.top < by + 64 && r.right > cx - bw && r.left < cx + bw;   // 控制列會蓋到目標：讓到上面
    ui.bar.classList.toggle('lift', lift && !hit); ui.bar.classList.toggle('top', hit);
    dock(r);
  }
  /* 提示卡放在不會蓋到目標的地方：寬螢幕放目標旁邊，窄螢幕貼上緣或下緣 */
  function dock(r) {
    var c = ui.card, W = innerWidth, H = innerHeight, narrow = W < 820;
    c.classList.toggle('narrow', narrow);
    if (narrow) { var top = r && r.top + r.height / 2 > H / 2, low = ui.bar.classList.contains('top'); c.style.cssText = top ? 'left:12px;right:12px;top:' + (low ? 76 : 12) + 'px' : 'left:12px;right:12px;bottom:' + (ui.bar.classList.contains('lift') ? 150 : 84) + 'px'; return; }
    var cw = 340, ch = c.offsetHeight || 170, x, y;
    if (!r) { c.style.cssText = 'right:24px;bottom:' + (lowBar() ? 170 : 96) + 'px;width:' + cw + 'px'; return; }
    var sp = { right: W - r.right, left: r.left, below: H - r.bottom - 80, above: r.top };
    if (sp.right > cw + 40) { x = r.right + 24; y = r.top + r.height / 2 - ch / 2; }
    else if (sp.left > cw + 40) { x = r.left - cw - 24; y = r.top + r.height / 2 - ch / 2; }
    else if (sp.below > ch + 60) { x = r.left + r.width / 2 - cw / 2; y = r.bottom + 60; }
    else if (sp.above > ch + 60) { x = r.left + r.width / 2 - cw / 2; y = r.top - ch - 60; }
    else { x = W - cw - 24; y = H - ch - 96; }
    x = Math.max(16, Math.min(W - cw - 16, x)); y = Math.max(16, Math.min(H - ch - (lowBar() ? 166 : 92), y));
    c.style.cssText = 'left:' + x + 'px;top:' + y + 'px;width:' + cw + 'px';
  }
  function card(step) {
    var n = guide.steps.length, watch = run.mode === 'watch';
    var manual = step.kind === 'info' || (step.kind === 'type' && !watch);
    ui.card.innerHTML = '<div class="ltg-k">' + esc(guide.title) + '<span>' + (run.i + 1) + '／' + n + '</span></div>' +
      (step.why ? '<p class="ltg-why">' + rich(step.why) + '</p>' : '') + '<p class="ltg-say">' + rich(step.say) + '</p>' +
      (step.kind === 'wait' ? '<p class="ltg-wait"><i></i>' + esc(step.waiting || '等畫面更新…') + '</p>' : '') +
      (manual && !watch ? '<button class="ltg-btn primary" data-a="next">' + (step.kind === 'type' ? '填好了，下一步' : '知道了，下一步') + '</button>' : '') +
      (!watch && step.kind !== 'info' && step.kind !== 'wait' ? '<button class="ltg-link" data-a="demo">示範給我看</button>' : '');
    ui.card.classList.add('on');
  }
  function bar() {
    var n = guide.steps.length, watch = run.mode === 'watch';
    var dots = guide.steps.map(function (s, k) { return '<button class="ltg-dot' + (k === run.i ? ' on' : k < run.i ? ' done' : '') + '" data-a="jump" data-i="' + k + '" title="第 ' + (k + 1) + ' 步"></button>'; }).join('');
    ui.bar.innerHTML = '<button data-a="home" title="回學習中心">' + ic('home') + '</button>' +
      '<button data-a="prev" title="上一步"' + (run.i ? '' : ' disabled') + '>' + ic('prev') + '</button>' +
      (watch ? '<button class="big" data-a="toggle" title="' + (run.playing ? '暫停' : '播放') + '">' + ic(run.playing ? 'pause' : 'play') + '</button>' : '') +
      '<button data-a="skip" title="下一步"' + (run.i < n - 1 ? '' : ' disabled') + '>' + ic('next') + '</button>' +
      '<div class="ltg-dots">' + dots + '</div>' +
      '<button data-a="steps" title="全部步驟">' + ic('list') + '</button>' +
      '<button data-a="replay" title="重新開始">' + ic('replay') + '</button>' +
      '<button class="txt" data-a="mode">' + (watch ? '換我操作' : '看示範') + '</button>' +
      '<button class="txt" data-a="free">自由探索</button>';
    ui.bar.classList.add('on');
    ui.list.innerHTML = '<div class="ltg-k">' + esc(guide.title) + '</div>' + (guide.stages ? '<div>' + guide.stages.map(function (s) { return '<button class="stage" data-a="jump" data-i="' + s[1] + '">' + esc(s[0]) + '</button>'; }).join('') + '</div>' : '') + guide.steps.map(function (s, k) { return '<button class="' + (k === run.i ? 'on' : '') + '" data-a="jump" data-i="' + k + '"><i>' + (k + 1) + '</i>' + rich(s.say) + '</button>'; }).join('');
  }
  var ICON = { home: 'M3 11l9-7 9 7v9a1 1 0 01-1 1h-5v-6h-6v6H4a1 1 0 01-1-1z', prev: 'M15 5l-7 7 7 7', next: 'M9 5l7 7-7 7', play: 'M7 4l13 8-13 8z', pause: 'M7 4h3v16H7zM14 4h3v16h-3z', list: 'M4 6h16M4 12h16M4 18h16', replay: 'M4 12a8 8 0 108-8H7m0 0l3-3M7 4l3 3', close: 'M6 6l12 12M18 6L6 18' };
  function ic(k) { return '<svg viewBox="0 0 24 24" width="20" height="20"><path d="' + ICON[k] + '" fill="' + (k === 'play' || k === 'pause' ? 'currentColor' : 'none') + '" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'; }
  function toast(msg, kind) { ui.toast.innerHTML = rich(msg); ui.toast.className = 'ltg-toast on ' + (kind || ''); clearTimeout(ui.tt); ui.tt = setTimeout(function () { ui.toast.classList.remove('on'); }, 2600); }
  async function cursorTo(e) {
    var r = e.getBoundingClientRect(), c = ui.cursor;
    c.classList.add('on'); c.style.transform = 'translate(' + (r.left + r.width / 2) + 'px,' + (r.top + r.height / 2) + 'px)';
    await sleep(reduce ? 60 : 720); c.classList.add('tap'); await sleep(reduce ? 60 : 260); c.classList.remove('tap');
  }

  /* ---------- 跑一步 ---------- */
  async function show() {
    var my = ++token; clearTimeout(timer); busy = false; ui.hide = false;
    var step = guide.steps[run.i]; save();
    if (step.route && !atRoute(step.route)) { location.assign(ROOT + step.route); return; }   // 這一步在別的頁面：帶過去
    card(step); bar(); ui.list.classList.remove('on'); ui.sheet.classList.remove('on');
    if (step.minWidth && innerWidth < step.minWidth && run.i < guide.steps.length - 1) { run.i++; return show(); }   // 這一步只有寬螢幕的版面才有
    if (step.skipIf && test(step.skipIf)) { if (run.i < guide.steps.length - 1) { run.i++; return show(); } return finish(); }   // 這一步已經做過了
    if (step.ensure) { await waitFor(function () { return find(step.ensure.need) || find(step.ensure.click); }, 6000); if (my !== token) return; }
    if (step.ensure && !find(step.ensure.need)) { var op = find(step.ensure.click); if (op) { ui.self = true; op.click(); ui.self = false; await sleep(500); if (my !== token) return; } }   // 需要的面板被關掉了：先打開
    if (step.target) { var e = await waitFor(function () { return find(step.target); }, 7000); if (my !== token) return; if (e) { var r = e.getBoundingClientRect(); if (r.top < 60 || r.bottom > innerHeight - 100) { e.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' }); await sleep(reduce ? 50 : 420); } } else if (step.kind !== 'info' && step.kind !== 'wait') { lost(); return; } }
    place(); ui.v0 = ui.el && 'value' in ui.el ? ui.el.value : null;
    if (step.kind === 'wait') { await waitFor(function () { return test(step.until); }, step.timeout || 60000); if (my !== token) return; await sleep(500); return advance(my); }
    if (run.mode === 'watch' && run.playing) {
      await sleep(reduce ? 500 : step.kind === 'info' ? (step.hold || 2600) : 1100); if (my !== token || !run.playing) return;
      if (step.kind !== 'info') { var t = find(step.target); if (t) await cursorTo(t); if (my !== token) return; await act(step); await settle(step); if (my !== token) return; }
      advance(my);
    }
  }
  function lost() {
    ui.ring.classList.remove('on'); ui.arrow.classList.remove('on'); dock(null);
    ui.card.innerHTML = '<div class="ltg-k">' + esc(guide.title) + '</div><p class="ltg-say">畫面跟這一步對不上了。</p><button class="ltg-btn primary" data-a="jump" data-i="' + run.i + '">帶我回到這一步</button><button class="ltg-link" data-a="free">我想自己逛逛</button>';
  }
  function advance(my) {
    if (my != null && my !== token) return;
    ui.ring.classList.add('ok'); setTimeout(function () { ui.ring.classList.remove('ok'); }, 500);
    if (run.i >= guide.steps.length - 1) return finish();
    run.i++; show();
  }
  function finish() {
    markDone(run.id, run.mode); token++; ui.ring.classList.remove('on'); ui.arrow.classList.remove('on'); ui.card.classList.remove('on'); ui.cursor.classList.remove('on');
    var next = guide.next && D.guides[guide.next];
    ui.sheet.innerHTML = '<div class="ltg-check"><svg viewBox="0 0 52 52"><circle cx="26" cy="26" r="23"/><path d="M15 27l8 8 15-17"/></svg></div><h3>完成：' + esc(guide.title) + '</h3><p>' + esc(guide.done || '這個功能你已經會了。') + '</p><div class="ltg-row">' +
      (run.mode === 'watch' ? '<button class="ltg-btn primary" data-a="practice">換我操作一次</button>' : '') +
      (next ? '<button class="ltg-btn' + (run.mode === 'watch' ? '' : ' primary') + '" data-a="go" data-id="' + guide.next + '">下一個：' + esc(next.title) + '</button>' : '') +
      '<button class="ltg-btn" data-a="replay">再看一次</button><button class="ltg-btn" data-a="free">留在這裡自由探索</button><button class="ltg-btn" data-a="home">回學習中心</button></div>';
    ui.sheet.classList.add('on'); run.playing = false; save(); bar();
  }

  /* ---------- 跳到某一步：回到最近一個有網址的步驟，再把中間的動作快轉補上 ---------- */
  function anchorOf(i) { for (var k = i; k >= 0; k--) if (guide.steps[k].route) return k; return 0; }
  function jump(i) { run.i = i; run.catchup = true; save(); var a = guide.steps[anchorOf(i)]; location.assign(ROOT + (a.route || guide.route || '/home')); }
  async function resume() {
    var k = anchorOf(run.i), a = guide.steps[k];
    if (!atRoute(a.route || guide.route)) { run.catchup = true; save(); location.replace(ROOT + (a.route || guide.route || '/home')); return; }
    build(); ui.card.innerHTML = '<p class="ltg-say">準備畫面中…</p>'; ui.card.classList.add('on'); dock(null);
    await sleep(900);
    if (run.catchup) { var my = ++token; for (var j = k; j < run.i; j++) { var s = guide.steps[j]; if (s.kind === 'wait') { await waitFor(function () { return test(s.until); }, s.timeout || 60000); } else { await act(s, true); await settle(s, true); } if (my !== token) return; } }
    run.catchup = false; save(); show();
  }

  /* ---------- 使用者的操作 ---------- */
  function onUi(ev) {
    var b = ev.target.closest('[data-a]'); if (!b) return; var a = b.dataset.a;
    if (a === 'next') { var st = guide.steps[run.i], f = st.kind === 'type' && find(st.target); if (f && f.value === ui.v0) act(st, true).then(function () { advance(); }); else advance(); }   // 沒改就按下一步：幫忙填範例，後面才走得下去
    else if (a === 'skip') { if (run.i < guide.steps.length - 1) jump(run.i + 1); }
    else if (a === 'prev') { if (run.i > 0) jump(run.i - 1); }
    else if (a === 'jump') jump(+b.dataset.i);
    else if (a === 'replay') { run.playing = run.mode === 'watch'; jump(0); }
    else if (a === 'toggle') { run.playing = !run.playing; save(); bar(); if (run.playing) show(); else token++; }
    else if (a === 'mode') { run.mode = run.mode === 'watch' ? 'do' : 'watch'; run.playing = run.mode === 'watch'; ui.cursor.classList.remove('on'); save(); show(); }
    else if (a === 'practice') { run.mode = 'do'; run.playing = false; jump(0); }
    else if (a === 'demo') { var s = guide.steps[run.i], t = find(s.target); if (t) cursorTo(t).then(function () { return act(s); }).then(function () { return settle(s); }).then(function () { ui.cursor.classList.remove('on'); advance(); }); }
    else if (a === 'steps') ui.list.classList.toggle('on');
    else if (a === 'free') { run = { mode: 'free' }; save(); location.reload(); }
    else if (a === 'home') { leave(); }
    else if (a === 'go') { start(b.dataset.id, run.mode === 'challenge' ? 'do' : run.mode); }
    else if (a === 'reset') { if (confirm('把模擬資料與練習進度都清掉，回到一開始？')) { localStorage.clear(); sessionStorage.clear(); location.assign(ROOT + '/guide/'); } }
    else if (a === 'hint') hint();
    else if (a === 'here') ui.list.classList.toggle('on');
  }
  function leave() { sessionStorage.removeItem(SS); location.assign(ROOT + '/guide/'); }
  function start(id, mode) { var g = D.guides[id]; if (!g) return; run = { id: id, i: 0, mode: mode || 'watch', playing: (mode || 'watch') === 'watch', catchup: false }; save(); location.assign(ROOT + (g.steps && g.steps[0].route || g.route || '/home')); }
  window.LTGuide = { start: start, progress: progress };

  /* 自己操作時：點對了就往下，點錯了溫和提醒、不讓畫面跑掉 */
  function guard(ev) {
    if (!run || !guide || run.mode !== 'do' || ui.self) return;
    if (ev.target.closest && ev.target.closest('.ltg')) return;
    var step = guide.steps[run.i]; if (!step || step.kind === 'info' || step.kind === 'wait' || step.loose) return;
    var t = find(step.target) || (ui.el && document.contains(ui.el) ? ui.el : null); if (!t) return;
    var inside = t.contains(ev.target) || (step.also && findAll(step.also).some(function (x) { return x.contains(ev.target); }));
    if (inside) {
      if (ev.type !== 'click' || step.kind === 'type' || step.kind === 'select') return;
      var my = token; setTimeout(function () { settle(step).then(function () { if (my === token) advance(my); }); }, 0);
      return;
    }
    if (ev.type === 'click') { ev.preventDefault(); toast(step.miss || '先試試亮起來的地方。想自己逛逛，可以按下面的「自由探索」。'); ui.ring.classList.add('nudge'); setTimeout(function () { ui.ring.classList.remove('nudge'); }, 700); }
    ev.stopPropagation();
  }
  function onChange(ev) {
    if (!run || !guide || run.mode !== 'do') return; var step = guide.steps[run.i];
    if (step && step.kind === 'select' && ui.el && ui.el.contains(ev.target)) { var my = token; settle(step).then(function () { if (my === token && (!step.until || test(step.until))) advance(my); }); }
  }

  /* ---------- 情境挑戰：不給提示，自己完成；做到一項就打勾 ---------- */
  function challenge() {
    build(); var done = {}, c = guide.challenge;
    function draw() {
      ui.card.classList.add('on', 'task'); dock(null);
      ui.card.innerHTML = '<div class="ltg-k">情境挑戰<span>' + Object.keys(done).length + '／' + c.goals.length + '</span></div><p class="ltg-why">' + rich(c.brief) + '</p><ul class="ltg-goals">' + c.goals.map(function (g, k) { return '<li class="' + (done[k] ? 'done' : '') + '">' + rich(g.say) + '</li>'; }).join('') + '</ul><button class="ltg-link" data-a="hint">給我一點提示</button><button class="ltg-link" data-a="home">離開挑戰</button>';
    }
    draw();
    setInterval(function () { var ch = false; c.goals.forEach(function (g, k) { if (!done[k] && test(g.done)) { done[k] = true; ch = true; } }); if (ch) { draw(); if (Object.keys(done).length === c.goals.length) { run.mode = 'challenge'; finish(); } } }, 600);
    ui.hintOf = function () { for (var k = 0; k < c.goals.length; k++) if (!done[k]) return c.goals[k]; };
    setInterval(function () { if (ui.hinting) { var e = find(ui.hinting); if (e) { var r = e.getBoundingClientRect(); ui.ring.style.cssText = 'left:' + (r.left - 6) + 'px;top:' + (r.top - 6) + 'px;width:' + (r.width + 12) + 'px;height:' + (r.height + 12) + 'px'; ui.ring.classList.add('on'); } else ui.ring.classList.remove('on'); } }, 300);
  }
  function hint() { var g = ui.hintOf && ui.hintOf(); if (!g) return; toast(g.hint || g.say); ui.hinting = g.target || null; setTimeout(function () { ui.hinting = null; ui.ring.classList.remove('on'); }, 6000); }

  /* ---------- 自由探索：只留一顆小按鈕，列出這一頁查得到的指南 ---------- */
  function free() {
    build(); ui.bar.classList.add('on', 'mini');
    function draw() {
      var here = Object.keys(D.guides).filter(function (id) { var g = D.guides[id]; return g.steps && (g.where || []).some(function (w) { return curPath().replace(/\/$/, "") === w; }); });
      ui.bar.innerHTML = '<button data-a="home" title="回學習中心">' + ic('home') + '</button><button class="txt" data-a="here">這一頁怎麼用（' + here.length + '）</button><button class="txt" data-a="reset">重設模擬資料</button>';
      ui.list.innerHTML = '<div class="ltg-k">這一頁的快速指南</div>' + (here.map(function (id) { return '<button data-a="go" data-id="' + id + '"><i>▶</i>' + esc(D.guides[id].title) + '</button>'; }).join('') || '<p class="ltg-why">這一頁沒有專屬的指南，回學習中心可以搜尋。</p>');
    }
    draw(); var last = location.href; setInterval(function () { if (location.href !== last) { last = location.href; draw(); } }, 500);
  }

  /* ---------- 開始 ---------- */
  function init() {
    if (/^\/guide(\/|$)/.test(curPath())) return;   // 學習中心自己的頁面不掛引導
    if (!run) return;
    if (run.mode === 'free') return free();
    if (!guide) return;
    ['click', 'pointerdown', 'mousedown'].forEach(function (t) { document.addEventListener(t, guard, true); });
    document.addEventListener('change', onChange, true);
    addEventListener('resize', place); addEventListener('scroll', place, true); setInterval(place, 400);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') ui.list && ui.list.classList.remove('on'); });
    if (run.mode === 'challenge' && guide.challenge) { if (!atRoute(guide.challenge.route)) { location.replace(ROOT + guide.challenge.route); return; } return challenge(); }
    resume();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
