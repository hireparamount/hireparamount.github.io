/*! Usage events 1.1.1: where people get stuck. A shared file: do not edit this copy.
 * Sends names from the page's code: data-pm, a field's or button's name or id, page, step and message names, the plain words of a failed request's path, seconds and counts. Never what
 * someone types or picks in the app's form ("Was anything hard?" is counted), a text on the page, a title, a query or an error message. No cookie for people, only our own tests get one (pm_test). A random number per browser tab. The server throws away every
 * word that is not on the app's list, so a name or id made from data leaves the browser but is not stored.
 * <script src="/_pm/pm.js" data-page="form" data-step="opened" defer></script>      Switched off: the server sends a stub instead.   data-words: also the words on a button without a name
 * pm.page('done')  pm.step('sent')  pm.field('phone', 'too_short')  pm.code()  pm.link(url)  data-pm="name"  data-pm-step="name"  data-pm-error="field:rule"  data-pm-msg="name"  data-pm-many  data-pm-private */
(function (w, d) {
  'use strict';
  if (w.pm && w.pm.usage) return;   // window.pm is shared with the design system's paramount.js
  var startA = 0, tag = d.currentScript || d.querySelector('script[src*="/_pm/pm.js"]'), set = tag ? tag.dataset : {};
  var to = new URL(set.to || (tag ? tag.src.split(/[?#]/)[0].replace(/[^/]*$/, 'e') : '/_pm/e'), d.baseURI);
  var own = to.origin === location.origin, base = own ? to.pathname.replace(/\/_pm\/.*$/, '') : '', KEY = 'pm:' + to.pathname;
  var ua = navigator.userAgent, robot = navigator.webdriver === true || /bot|crawl|spider|headless|lighthouse/i.test(ua.replace(/\(Linux;[^)]*Android[^)]*\)/, '')) || (/iP(hone|ad|od).* Version\//.test(ua) && 'connection' in navigator);   // without the phone's own name: there is a Cubot and a Spider 8. The last: a scanner that says it is Safari on an iPhone, no Safari has navigator.connection
  var fetch0 = w.fetch, now = function () { return Date.now(); }, tick = function () { return performance.now(); };
  var page = (set.page || '').slice(0, 80) || undefined, step, buf = [], held = [], timer = 0, fails = 0, waitUntil = 0, kept = false, last, touched, leaving = false, counts = {}, V, failedCode, failedRid, gone, stamped;
  var marked = d.hidden ? null : performance.now(), F = {}, focused = null, busy = 0, busySince = 0, worked = 0;
  var safe = function (f) { return function (e) { try { return f(e); } catch (x) { /* never the app's problem */ } }; };
  var on = function (name, f, target, bubble) { (target || w).addEventListener(name, safe(f), { capture: !bubble, passive: true }); };

  // ---- the visit: a random number and a counter for this tab. Storage can be blocked in another site's frame: then window.name if it is free, else this page only
  function fresh() {
    var b = crypto.getRandomValues(new Uint8Array(16)); b[6] = b[6] & 15 | 64; b[8] = b[8] & 63 | 128;
    var h = Array.prototype.map.call(b, function (x) { return (x + 256).toString(16).slice(1); }).join('');
    return { i: h.slice(0, 8) + '-' + h.slice(8, 12) + '-' + h.slice(12, 16) + '-' + h.slice(16, 20) + '-' + h.slice(20), s: now(), q: 0, l: now(), h: [], a: 0, b: 0 };
  }
  // another of our apps opened this page: go on with its number (#pm=number.start.press, .t: our own test), and take it out of the address at once. Only within a minute of the press: a link that was copied or mailed carries nobody's number
  function handed() {
    var m = /^#pm=([0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})\.(\d{13})\.(\d{13})(\.t)?$/.exec(location.hash); if (!m) return null;
    history.replaceState(history.state, '', location.pathname + location.search);
    if (+m[2] > +m[3] || +m[3] > now() || now() - m[3] > 6e4 || now() - m[2] > 432e5) return null;
    if (d.referrer) { var from = new URL(d.referrer).hostname; if (from !== location.hostname && !OURS.test(from)) return null; }
    var v = fresh(); v.i = m[1]; v.s = +m[2]; if (m[4]) v.w = true; return v;
  }
  function read() {
    var t = null, h = null; try { h = handed(); } catch (x) { /* a page whose address can't be changed */ }
    try { t = sessionStorage.getItem(KEY); } catch (x) { t = w.name.indexOf(KEY + '|') === 0 ? w.name.slice(KEY.length + 1) : null; }
    try { t = JSON.parse(t); } catch (x) { t = null; }
    if (!(t && t.i && Array.isArray(t.h) && t.q >= 0 && t.s <= now() && now() - t.l < 72e5)) t = null;   // two hours without anything: a new visit
    if (h && !(t && t.i === h.i)) return h; if (t) return t;
    var v = fresh(); if (stampSeen()) v.w = true; return v;
  }
  // our own tests only: a normal form or link can't carry a header, so the server finds the mark in a cookie, for 30 minutes after the last thing done. A person never gets it. In another site's frame it is kept for that site alone, where the browser allows it
  function stampSeen() { try { return own && /(^|; *)pm_test=1(;|$)/.test(d.cookie); } catch (x) { return false; } }
  function stamp() {
    if (!own || !(robot || V.w) || tick() - stamped < 6e4) return; stamped = tick();
    try { d.cookie = 'pm_test=1; Path=/; Max-Age=1800' + (location.protocol === 'https:' ? '; Secure; SameSite=None' + (w.top === w ? '' : '; Partitioned') : '; SameSite=Lax'); } catch (x) { /* a frame without storage */ }
  }
  function save() {
    var t = JSON.stringify(V); try { sessionStorage.setItem(KEY, t); } catch (x) { if (!w.name || w.name.indexOf('pm:') === 0) w.name = KEY + '|' + t; }
  }

  // ---- sending: in the background, at most every 5 seconds. What did not go out waits here: tried again after 30 seconds, when the line is back, or on the next page
  var pointer = w.matchMedia ? function (q) { return matchMedia(q).matches; } : function () { return false; };
  var device = !pointer('(any-pointer:fine)') && pointer('(pointer:coarse)') ? (Math.min(screen.width, screen.height) < 600 ? 'phone' : 'tablet') : 'computer';
  var browser = /Edg/.test(ua) ? 'edge' : /Firefox|FxiOS/.test(ua) ? 'firefox' : /Chrome|CriOS/.test(ua) ? 'chrome' : /Safari/.test(ua) ? 'safari' : 'other';
  function add(kind, more) {
    if (now() - V.l > 72e5) { hold(); var own = V.w; V = fresh(); V.w = own; }
    stamp(); if (V.q > 5000) return;
    var e = { k: kind, t: Math.max(0, now() - V.s), q: V.q++, p: page }; for (var k in more) if (more[k] !== undefined) e[k] = more[k];
    V.l = now(); save(); buf.push(e); if (buf.length > 300) buf.shift();   // no line for long: the oldest go
    if (set.debug !== undefined) console.debug('pm', JSON.stringify(e));
    if (buf.length >= 25) flush(); else if (!timer) timer = setTimeout(flush, 5000);
  }
  // held: [{i, s, w, e: [events]}], each with the visit it belongs to. At most 300 events and a day old. One that arrives twice is stored once: the number, the counter and the time are the key
  function hold() { if (buf.length) held.push({ i: V.i, s: V.s, w: V.w, e: buf }); buf = []; }
  function flush(force) {
    clearTimeout(timer); timer = 0; if (!buf.length && !held.length) return;
    if (force !== true && tick() < waitUntil) { timer = setTimeout(flush, waitUntil - tick()); return; }
    hold(); var some = held.reduce(function (all, x) { for (var n = 0; n < x.e.length; n += 50) all.push({ i: x.i, s: x.s, w: x.w, e: x.e.slice(n, n + 50) }); return all; }, []); held = [];
    some.forEach(post);
  }
  function post(x) {
    var body = JSON.stringify({ v: '1.1.1', i: x.i, z: now() - x.s, d: device, b: browser, rel: set.rel, w: robot || x.w || undefined, e: x.e });
    try {
      if (leaving && !('keepalive' in Request.prototype)) { navigator.sendBeacon(to, body); return; }
      fetch0.call(w, to, { method: 'POST', body: body, headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, keepalive: true, credentials: own ? 'same-origin' : 'omit',
        referrerPolicy: 'origin', priority: 'low' }).then(safe(function () { fails = waitUntil = 0; if (kept && !held.length) { kept = false; sessionStorage.removeItem(KEY + ':late'); } }), safe(function () {
        held.push(x); fails++; waitUntil = tick() + 30000;
        for (var n = held.reduce(function (sum, y) { return sum + y.e.length; }, 0); n > 300; n -= held.shift().e.length);   // the oldest go
        if (leaving) keepLate(); else if (!timer && fails < 20) timer = setTimeout(flush, 30000);
      }));
    } catch (e) { /* nothing to do */ }
  }
  function keepLate() { hold(); try { kept = held.length > 0; if (kept) sessionStorage.setItem(KEY + ':late', JSON.stringify(held)); } catch (x) { /* lost */ } }
  function takeLate() {
    try {
      var t = JSON.parse(sessionStorage.getItem(KEY + ':late')); sessionStorage.removeItem(KEY + ':late');
      if (Array.isArray(t)) held = t.filter(function (x) { return x && x.i && x.s <= now() && Array.isArray(x.e) && x.e.length && now() - x.s - x.e[x.e.length - 1].t < 864e5; });
    } catch (x) { /* none */ }
  }
  on('online', function () { fails = 0; flush(true); });
  function often(key, max) { counts[key] = (counts[key] || 0) + 1; return counts[key] <= max; }   // per page

  // ---- time with somebody at it: the page is in view, and a gap without any input counts 30 seconds at most. A video, a recording and our own server's work count in full
  function playing() { return Array.prototype.some.call(d.querySelectorAll('video,audio'), function (m) { return !m.paused && !m.loop; }); }
  function mark(full) {
    if (marked === null) return; var t = tick(), gap = t - marked, work = worked + (busy ? t - busySince : 0); marked = t; worked = 0; if (busy) busySince = t;
    V.a = Math.round((V.a || 0) + (full ? gap : Math.min(gap, 30000 + work)));
  }

  // ---- names: from our own code only
  function fix(s) { s = String(s || ''); return /@|\d{7}/.test(s.replace(/[^\w@]/g, '')) ? '' : s.replace(/[^\w.:-]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 60); }   // no mail address, no phone number
  function nameOf(el) { var p = el.closest('[data-pm]'); return fix(p ? p.getAttribute('data-pm') : el.getAttribute('name') || el.getAttribute('id')) || label(el) || 'unnamed'; }
  // no name in the code, and the page asks for it (data-words): the words on the button, "l:see_my_steps". Like every word it is stored only when it is on the app's list
  function label(el) {
    if (set.words === undefined || !el.matches('a,button,summary,[role=button],[role=tab],[role=menuitem],[role=link],input[type=submit],input[type=button]') || el.isContentEditable || el.matches('[aria-pressed],[aria-checked]') || el.closest('[data-pm-private],fieldset,[role=radiogroup],[role=listbox],.pm-answers,[data-pm-step] form label')) return '';   // never a field, never a button that is an answer
    var t = el.getAttribute('aria-label') || (el.matches('input') ? el.value : el.innerText) || el.title || ''; t = t.trim().toLowerCase();
    return !t || t.length > 40 || /[@\d]/.test(t) || /^(yes|no|maybe|not sure|i don.?t know|none|other|true|false)\b/.test(t) ? '' : 'l:' + fix(t.normalize('NFKD').replace(/[\u0300-\u036f'\u2019]/g, ''));
  }

  // ---- pages and steps
  function turned(what) {   // A, B and back to A within 7 seconds of reaching B
    var h = V.h.filter(function (x) { return x[0].slice(0, 2) === what.slice(0, 2); }), b = h[h.length - 1], a = h[h.length - 2];
    if (b && b[0] === what) return;
    if (a && a[0] === what && now() - b[1] < 7000) add('uturn', { n: b[0].slice(2) });
    V.h.push([what, now()]); V.h = V.h.slice(-8); save();
  }
  // the id of the request goes along only when this page shows its code to the person, so a normal visit has no thread to the app's own log
  function codeShown() { return set.rid && d.body && (Array.prototype.some.call(d.querySelectorAll('[data-pm-code]'), shown) || [d.body.textContent, 0].every(function (s) { return (s || d.body.innerText).indexOf(set.rid.slice(0, 8)) > -1; })) ? set.rid : undefined; }
  function view(how) { counts = {}; startA = V.a || 0; touched = step = undefined; seenFor = 0; since = d.hidden ? 0 : tick(); acted = tick(); add('view', { r: codeShown(), c: how }); if (page) turned('p:' + page); }
  function goStep(n) { n = fix(n); if (!n) return; mark(playing()); acted = tick(); if (n === step) return; fields(); step = n; add('step', { n: n, m: V.a - (V.b || 0) }); V.b = V.a; save(); turned('s:' + n); }
  function goPage(n) { if (!n || n === page) return; if (page) leave(); page = String(n).slice(0, 80); view(); }
  function fieldError(n, rule) {
    n = fix(n); var k = 'f:' + n, at = tick(); if (!n || (rule === 'marked' && at - (lastError[n] || -1e4) < 1500) || at - (lastError[n + ':' + rule] || -1e4) < 1500) return;
    lastError[n] = lastError[n + ':' + rule] = at; if (often(k + rule, 10)) add('field_error', { n: n, c: String(rule || 'marked').replace(/[^A-Za-z0-9_-]+/g, '_').slice(0, 40) });
  }
  function ruleOf(el) { var v = el.validity; for (var k in v) if (k !== 'valid' && v[k] === true) return /^(range|step)/.test(k) ? 'marked' : k; }   // "date too low" would tell the answer
  var scanned = false, lastError = {}, seen = new Map(), scanning = 0;
  // each question a person was in, once per page or step: seconds in it, and x: 1 when a typed answer was corrected later. Never what is in it. Choices send no count (the number of changes can tell which one it is), and nothing at all goes out for a single box, boxes that may all stay empty, or a choice that the page has made already: "touched" would say it is ticked, or changed
  function box(el) { return el.type === 'checkbox'; }
  function lone(el) { return box(el) && !el.closest('[data-pm-any]'); }   // boxes count only where at least one is needed: else a missing line would say "none"
  function preset(el) { return el.type === 'radio' || box(el) ? Array.prototype.some.call(el.name ? d.getElementsByName(el.name) : [el], function (x) { return x.defaultChecked; }) : el.tagName === 'SELECT' && Array.prototype.some.call(el.options, function (x, i) { return x.value && (x.defaultSelected || !i); }); }
  function typed(el) { return el.matches('textarea,input:not([type]),input[type=text],input[type=email],input[type=tel],input[type=url],input[type=search]') && !['fieldset', '[data-pm]'].some(function (s) { var g = el.closest(s); return g && g.querySelector('select,[type=radio],[type=checkbox]'); }); }
  function hushed(el) { return !!(el.closest && el.closest('[data-pm-private]')); }
  function inField(el) {
    if (!el || !el.matches || !el.matches('input:not([type=password]):not([type=hidden]):not([type=submit]):not([type=button]):not([type=reset]):not([type=image]),select,textarea') || hushed(el) || lone(el) || preset(el)) return '';
    return nameOf(el);
  }
  function endField() { if (focused) { var f = F[focused[0]] = F[focused[0]] || { m: 0, n: 0 }; f.m += Math.min(tick() - focused[1], 120000); focused = null; } }
  function fields() { var now0 = focused; endField(); for (var k in F) if (often('q' + k, 3)) add('field', { n: k, m: Math.round(F[k].m), x: F[k].n > 1 ? 1 : undefined }); F = {}; if (now0) focused = [now0[0], tick()]; }
  on('focusin', function (e) { endField(); var n = inField(e.target); if (n) { focused = [n, tick()]; if (box(e.target)) F[n] = F[n] || { m: 0 }; } });
  on('focusout', endField);
  on('change', function (e) { var n = inField(e.target); if (!n) return; F[n] = F[n] || { m: 0, n: 0 }; if (typed(e.target)) F[n].n++; });
  function shown(el) { return el.getClientRects().length > 0; }
  function scan() {   // steps that came into view, fields that are marked wrong
    scanning = 0; var next = new Map();
    d.querySelectorAll('[data-pm-step],[aria-invalid="true"],[data-pm-error],[data-pm-msg],.pm-alert--danger,.pm-alert--warning,[role=alert]:not(.pm-errors):not([data-pm-hint])').forEach(function (el) {
      if (!shown(el) || hushed(el) && !el.hasAttribute('data-pm-step')) return;
      var s = el.getAttribute('data-pm-step'), r = el.getAttribute('data-pm-error'), key = s + '|' + r + '|' + (el.getAttribute('aria-invalid') === 'true') + '|' + (el.getAttribute('data-pm-msg') || ''), said = el.matches('[data-pm-msg],.pm-alert--danger,.pm-alert--warning,[role=alert]') && !r && (el.innerText || '').trim(); if (said) key += said.length; next.set(el, key);
      if (seen.get(el) === key) return;
      if (said && !(el.parentElement && el.parentElement.closest('[role=alert]:not(.pm-errors),[data-pm-msg]'))) { var id = fix(el.getAttribute('data-pm-msg')) || 'unnamed'; if ((id !== 'unnamed' || scanned || !el.matches('.pm-alert--warning')) && often('m' + id, 5)) add('msg', { n: id, r: failedCode ? failedRid : id === 'error_page' ? codeShown() : undefined }); }
      if (s && !(seen.get(el) || '').startsWith(s + '|')) goStep(s);
      if (r) { var two = r.split(':'); fieldError(two[1] ? two[0] : nameOf(el), two[1] || two[0]); } else if (el.getAttribute('aria-invalid') === 'true' && !hushed(el) && !lone(el)) fieldError(nameOf(el), ruleOf(el) || 'marked');
    });
    seen = next; scanned = true;
  }
  function lostPage() {   // answered with 404: "we can't find this page", when no message with a name came or stands there
    var g = gone; gone = null; if (!g || g !== page) return;
    if (!Object.keys(counts).some(function (k) { return k[0] === 'm' && k !== 'munnamed'; }) && !Array.prototype.some.call(d.querySelectorAll('[data-pm-msg]'), function (el) { return shown(el) && (el.innerText || '').trim(); })) add('msg', { n: 'not_found', r: codeShown() });
  }

  // ---- clicks: used, dead (no reaction in 2.5 s), rage (3 in a row, each within a second and 30 px)
  var ACT = 'button,a,summary,[role=button],[role=tab],[role=menuitem],[role=link],input[type=submit],input[type=button],input[type=reset],input[type=image],input[type=file]', clicks = [], waiting = new Set(), down;
  function alive() { last = tick(); }
  function dead(el, code) { if (often('d' + nameOf(el), 5)) add('dead', { n: nameOf(el), c: code }); }
  on('click', function (e) {
    var t = e.target; if (!t || !t.closest) return;
    if (!e.isTrusted) { if (t.closest('a')) alive(); return; }   // a download our own code starts
    var el = t.closest(ACT) || t.closest('[data-pm]'), at = tick(), p = clicks[clicks.length - 1];
    var lab = t.closest('label'); if (lab && lab.control && /^(radio|checkbox)$/.test(lab.control.type)) return;
    if (t.closest('input:not([type=submit]):not([type=button]):not([type=reset]):not([type=image]):not([type=file]),select,textarea,option,label:not([data-pm])')) return;   // an answer, not a button
    if (!(p && at - p[2] < 1000 && Math.abs(e.clientX - p[0]) + Math.abs(e.clientY - p[1]) < 30)) clicks = [];
    clicks.push([e.clientX, e.clientY, at]);
    if (clicks.length === 3 && !t.closest('[data-pm-many]') && (el || getSelection().isCollapsed)) add('rage', { n: nameOf(el || t) });
    if (!el) return;
    touched = nameOf(el); add('click', { n: touched });
    var link = el.closest('a'), href = link && link.getAttribute('href');
    if ((href && !/^(#|javascript:)/i.test(href)) || e.ctrlKey || e.metaKey || e.shiftKey || waiting.has(el) || !el.matches(ACT)) return;
    waiting.add(el); setTimeout(function () { if (tick() - at > 400) alive(); }, 0);   // an alert or a dialog held the page
    setTimeout(safe(function () { waiting.delete(el); if (!(last >= at) && !d.hidden) dead(el); }), 2500);
  });
  on('pointerdown', function (e) { down = [e.clientX, e.clientY, tick()]; });
  on('pointerup', function (e) {   // a button that is switched off gets no click
    var el = e.target && e.target.closest && e.target.closest('button,input,fieldset'); if (!el || !e.isTrusted || !el.matches(':disabled') || !down) return;
    if (tick() - down[2] < 700 && Math.abs(e.clientX - down[0]) + Math.abs(e.clientY - down[1]) < 12) dead(el, 'disabled');
  });
  new MutationObserver(function () { alive(); if (!scanning) scanning = setTimeout(safe(scan), 200); }).observe(d.documentElement, { subtree: true, childList: true, attributes: true, characterData: true });
  ['scroll', 'selectionchange', 'submit', 'pagehide', 'change', 'visibilitychange'].forEach(function (k) { on(k, alive); });
  on('blur', alive, w, true);
  on('focusin', function (e) { if (!e.target.closest || !e.target.closest(ACT)) alive(); if (e.target.matches && e.target.matches('input,select,textarea') && !lone(e.target) && !preset(e.target) && !hushed(e.target)) touched = nameOf(e.target); });
  on('invalid', function (e) {
    alive(); if (!hushed(e.target) && !lone(e.target)) fieldError(nameOf(e.target), ruleOf(e.target) || 'customError');
  });

  // ---- a long pause on a step or a form: 30 seconds in view without any input
  var acted = tick(), pause;
  function resume() { if (marked !== null && tick() - marked > 500) mark(playing()); acted = tick(); if (pause) { var p = pause; pause = null; if (often('idle', 5)) add('idle', { n: p[1], m: Math.round(tick() - p[0]) }); } }
  ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchmove', 'input'].forEach(function (k) { on(k, resume); });
  setInterval(safe(function () {
    if (d.hidden || busy || pause || (!step && !touched) || tick() - acted < 30000) return;
    if (playing()) { mark(true); acted = tick(); return; }   // watching or recording
    pause = [acted, touched || step];
  }), 2000);

  // ---- browser errors: kind and place in our files, never the message
  function spot(url, line, col) {
    if (/^(chrome|moz|safari|safari-web|ms-browser)-extension:/.test(url || '')) return null;
    if (!url) return 'outside';
    var file; try { file = new URL(url, d.baseURI); if (file.origin !== location.origin && file.origin !== to.origin) return 'outside'; file = file.pathname.split('/').pop(); } catch (x) { return 'outside'; }
    file = /^[\w.-]+\.(m?js|css)$/.test(file) ? file.slice(-48) : 'page'; return line ? file + ':' + line + ':' + (col || 0) : file;
  }
  function broke(err, name, where) { if (where && often('e' + name + where, 3)) add('js_error', { n: where, c: name }); }
  function kindOf(err) { return err !== null && typeof err === 'object' ? (/^[A-Z][A-Za-z]{2,38}$/.test(err.name) ? err.name : 'Error') : 'ThrownValue'; }
  on('error', function (e) {
    var t = e.target;
    if (t && t.tagName) { var u = t.src || t.href; if (/^(SCRIPT|LINK)$/.test(t.tagName) && u && new URL(u, d.baseURI).origin === location.origin) broke(null, 'LoadFailed', spot(u)); return; }
    if (/^ResizeObserver/.test(e.message)) return;
    broke(e.error, e.error ? kindOf(e.error) : 'Error', spot(e.filename, e.lineno, e.colno));
  });
  on('unhandledrejection', function (e) {
    var r = e.reason, name = kindOf(r), stack = r && typeof r.stack === 'string' ? (r.message ? r.stack.split(String(r.message)).join('') : r.stack).slice(0, 4000) : '', m = /^(?:[ \t]*at .*?\(?|[^\s@]*@)((?:https?|[a-z-]+-extension):[^\s()]+?):(\d+):(\d+)\)?$/m.exec(stack);   // only a line of the stack itself, the message can hold an address too
    if (name !== 'AbortError') broke(r, name, m ? spot(m[1], m[2], m[3]) : 'outside');
  });

  // ---- requests: failed ones and those slower than 3 seconds. A GET goes out untouched (an added header breaks a redirect to another site) and the id comes from the answer
  function hex() { return Array.prototype.map.call(crypto.getRandomValues(new Uint8Array(8)), function (x) { return (x + 256).toString(16).slice(1); }).join(''); }
  function mine(url) { return new URL(url, d.baseURI).origin === location.origin; }
  function begin(url, method) { var u = new URL(url, d.baseURI); alive(); if (!busy++) busySince = tick(); return { at: tick(), own: u.origin === location.origin, reads: /^(get|head)$/i.test(method || 'GET'), path: u.pathname, rid: hex() }; }
  function masked(path) { return (base && path.indexOf(base + '/') === 0 ? path.slice(base.length) : path).split('/').map(function (s) { return !s || /^(v\d|[a-z][a-z_-]{0,29}(\.[a-z]{2,4})?)$/.test(s) ? s : '{}'; }).join('/').slice(0, 80); }
  function end(r, status, why, head) {   // head: reads a header of an answer that came from our own site. why 'skip': the browser hides the status, or the page took the request back
    if (r.done) return; r.done = true; if (busy && !--busy) worked += tick() - busySince; if (tick() - r.at > 2000) acted = tick(); alive(); if (why === 'skip' || leaving) return;
    var id = head && head('X-PM-Request-Id'), ms = Math.round(tick() - r.at), bad = status >= 400 || !status, n = r.own ? head && head('X-PM-Route') || masked(r.path) : 'outside';
    if (/^[0-9a-f]{16}$/.test(id || '')) r.rid = id;
    if (bad && r.own) { failedCode = r.rid.slice(0, 8); failedRid = r.rid; }
    if ((bad || ms > 3000) && often('r' + n + status, 10)) add('req', { n: n, c: bad ? (status ? String(status) : why || 'network') : 'slow', o: !bad, m: ms, r: r.own && bad ? r.rid : undefined });
  }
  function headers(r, put) { if (!r.own || r.reads) return; put('X-PM-Request-Id', r.rid); put('X-PM-Visit', V.i + '.' + (now() - V.s) + (robot || V.w ? '.t' : '')); }
  if (fetch0) w.fetch = function (input, init) {
    var r, args = arguments;
    try {
      if (args.length) {
        var asked = input && typeof input === 'object' && 'url' in input ? input : null; r = begin(asked ? asked.url : input, init && init.method || asked && asked.method);
        if (r.own && !r.reads && (!init || Object.getPrototypeOf(init) === Object.prototype)) {
          var h = new Headers(init && init.headers || asked && asked.headers || undefined); headers(r, function (k, v) { h.set(k, v); }); args = [input, Object.assign({}, init, { headers: h })];
        }
      }
    } catch (x) { args = arguments; }
    var p = fetch0.apply(this || w, args);
    try { if (r) p.then(safe(function (a) {
      var hidden = a.type === 'opaque' || a.type === 'opaqueredirect'; end(r, a.status, hidden ? 'skip' : '', r.own && !hidden && mine(a.url || r.path) ? function (k) { return a.headers.get(k); } : null);
    }), safe(function (x) { var n = x && x.name; end(r, 0, n === 'AbortError' ? 'skip' : n === 'TimeoutError' ? 'timeout' : 'network'); })); } catch (x) { /* the app has its answer */ }
    return p;
  };
  var X = w.XMLHttpRequest && XMLHttpRequest.prototype, open0 = X && X.open, send0 = X && X.send, asks = new WeakMap();
  if (X) {
    X.open = function (m, url) {   // an object that is used again: what was still running is given up without an event
      try { var o = asks.get(this); if (o && o.r) end(o.r, 0, 'skip'); asks.set(this, { m: String(m), url: String(url) }); } catch (x) { /* */ }
      return open0.apply(this, arguments);
    };
    X.send = function () {
      var x = this;
      try {
        var o = asks.get(x), r = o.r = begin(o.url, o.m); headers(r, function (k, v) { x.setRequestHeader(k, v); });
        var when = function (k, f) { x.addEventListener(k, safe(f), { capture: true, once: true }); };   // capture: before the page's own onload, which may use the object again
        when('load', function () { end(r, x.status, x.status ? '' : 'skip', r.own && mine(x.responseURL || r.path) ? function (k) { return x.getResponseHeader(k); } : null); });
        when('abort', function () { end(r, 0, 'skip'); }); when('timeout', function () { end(r, 0, 'timeout'); }); when('error', function () { end(r, 0, 'network'); });
      } catch (e) { /* the app's request goes out as it was */ }
      return send0.apply(x, arguments);
    };
  }

  // ---- page speed (good: lcp 2500 ms, inp 200 ms, cls 0.1) and leaving
  var speed = {}, wasHidden = d.hidden, seenFor = 0, since = wasHidden ? 0 : tick(), left = false;
  function watch(type, f, more) { try { new PerformanceObserver(safe(function (l) { if (speed) l.getEntries().forEach(f); })).observe(Object.assign({ type: type, buffered: true }, more)); } catch (x) { /* not in this browser */ } }
  watch('largest-contentful-paint', function (e) { speed.lcp = Math.round(e.startTime); });
  watch('layout-shift', function (e) { if (!e.hadRecentInput) speed.cls = Math.round(((speed.cls || 0) + e.value) * 1000) / 1000; });
  watch('event', function (e) { if (e.interactionId) speed.inp = Math.max(speed.inp || 0, e.duration); }, { durationThreshold: 40 });
  function leave() { if (since) { seenFor += tick() - since; since = 0; } mark(playing()); fields(); add('leave', { n: touched, m: Math.round(seenFor), x: Math.round((V.a - startA) / 1000) }); }
  function hide() {
    if (left) return; left = true; if (pause) resume(); safe(lostPage)(); var n = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
    if (speed && !wasHidden) { if (n && n.responseStart > 0) speed.ttfb = Math.round(n.responseStart); for (var k in speed) add('vital', { n: k, x: speed[k] }); }
    speed = null; leave(); marked = null; if (navigator.onLine === false || fails) keepLate(); flush(true);
  }
  function back() { if (!left) return; left = leaving = false; since = acted = marked = tick(); }
  on('visibilitychange', function () { if (d.hidden) hide(); else back(); }, d);
  on('pagehide', function () { leaving = true; hide(); flush(true); });
  on('pageshow', function (e) { if (e.persisted) { left = leaving = false; hold(); V = read(); marked = tick(); view('back'); } });

  // ---- once for each visit in an app: where the person came from, and on what
  var HOSTS = { 'mail.google.': 'mail', 'outlook.': 'mail', 'mail.yahoo.': 'mail', 'google.': 'google', 'bing.': 'bing', 'linkedin.': 'linkedin', 'lnkd.in': 'linkedin', 'indeed.': 'indeed', 'facebook.': 'facebook', 'teams.': 'teams', 'calendly.': 'calendly', 'bullhornstaffing.': 'bullhorn', 'hireparamount.github.io': 'public_site', 'hireparamount.com': 'website' };
  function source() {
    var m = /[?&]from=(mail|text|reminder|recruiter|job_ad|qr)(?=&|$)/.exec(location.search); if (m) return m[1];
    if (!d.referrer) return 'direct'; var h = new URL(d.referrer).hostname; if (h === location.hostname) return undefined;
    var own = /^([a-z]{2,20})\.hireparamount\.com$/.exec(h); if (own) return own[1] === 'www' ? 'website' : 'app_' + own[1];
    for (var k in HOSTS) if (h === k || h.indexOf(k) === 0 || h.indexOf('.' + k) > 0) return HOSTS[k]; return 'other_site';
  }
  function around() {   // ios18, android, windows ... "-app": inside another app's own browser, where a camera often does not open
    var m, os = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) ? 'ios' + ((m = /Version\/(\d+)/.exec(ua) || /OS (\d+)_/.exec(ua)) ? m[1] : '') : (m = /Android (\d+)/.exec(ua)) ? 'android' + m[1] : /CrOS/.test(ua) ? 'chromeos' : /Windows/.test(ua) ? 'windows' : /Mac/.test(ua) ? 'mac' : 'linux';
    var inside = /; wv\)|FBAN|FBAV|Instagram|GSA\/|LinkedInApp/.test(ua) || (/^ios/.test(os) && !/Safari\//.test(ua)); add('env', { n: os + (inside ? '-app' : ''), c: navigator.connection && navigator.connection.effectiveType });
  }
  // ---- camera and microphone: opened, or why not
  var md = navigator.mediaDevices, gum0 = md && md.getUserMedia;
  if (gum0) try {
    md.getUserMedia = function (c) {   // the browser's own call first, its own promise goes to the app; counting comes after and can not get in the way
      var p = gum0.apply(this, arguments);
      try {
        var at = tick(), n = c && c.video ? (c.audio ? 'camera_microphone' : 'camera') : 'microphone';
        p.then(safe(function () { if (often('g1' + n, 3)) add('media', { n: n, o: true, m: Math.round(tick() - at) }); }), safe(function (x) { if (often('g0' + n, 5)) add('media', { n: n, o: false, c: kindOf(x), m: Math.round(tick() - at) }); }));
      } catch (x) { /* never the app's problem */ }
      return p;
    };
  } catch (x) { /* a browser that does not allow it */ }
  // ---- a link to another of our pages for candidates takes the number along, so mail > survey > test > video is one visit. Never a tool for staff, never a link that has a # part already
  var OURS = /^((aep|apply|assessment|liveops|nb|pin|readiness|solix|speedtest|survey|taxjobs|tools|ttec|videointerview)\.hireparamount\.com|hireparamount\.github\.io)$/;
  function onward(url) {
    try { var u = new URL(url, d.baseURI); if (u.origin !== location.origin && u.protocol === 'https:' && OURS.test(u.hostname) && u.href.indexOf('#') < 0) return u.href + '#pm=' + V.i + '.' + V.s + '.' + now() + (robot || V.w ? '.t' : ''); } catch (x) { /* no address */ }
    return String(url);
  }
  function hand(e) {   // only while the browser follows the link: the address in the page stays as it was, also for "copy link"
    var a = e.button < 2 && e.target.closest && e.target.closest('a[href]'), was = a && a.getAttribute('href'), to = was && !a.hasAttribute('download') && onward(was); if (!to || to === was) return;
    a.setAttribute('href', to); setTimeout(function () { if (a.getAttribute('href') === to) a.setAttribute('href', was); }, 0);
  }
  on('click', hand); on('auxclick', hand);

  function code() { return failedCode || (set.rid || '').slice(0, 8); }
  w.pm = Object.assign(w.pm || {}, { usage: '1.1.1', page: safe(goPage), step: safe(goStep), field: function (n, rule) { try { fieldError(n, rule); } catch (x) { /* never the app's problem */ } }, send: function () { flush(true); }, code: code, link: onward });
  function start() {
    var asked = /[?&]pmtest(?=[=&]|$)/.test(location.search); if (asked) V.w = true;   // our own try: ?pmtest
    var nav = performance.getEntriesByType && performance.getEntriesByType('navigation')[0], first = !V.q, src = source();
    gone = !!nav && (nav.responseStatus === 404 || Array.prototype.some.call(nav.serverTiming || [], function (x) { return x.name === 'pm' && x.description === '404'; })); if (gone) gone = page = page || 'unmatched';   // Safari knows the status only from our server's header
    takeLate(); view(nav && (nav.type === 'back_forward' ? 'back' : nav.type === 'reload' ? 'reload' : undefined)); if (src && (first || src !== 'direct')) add('from', { n: src }); if (first) around(); if (set.step) goStep(set.step);
    if (asked) try {   // out of the address, so nobody copies it into a link for a person
      if (sessionStorage.getItem(KEY)) history.replaceState(history.state, '', location.pathname + ('?' + location.search.slice(1).split('&').filter(function (x) { return !/^pmtest(=|$)/.test(x); }).join('&')).replace(/^\?$/, '') + location.hash);
    } catch (x) { /* no storage: the address keeps it */ }
    var f = function () {
      scan(); if (gone) setTimeout(safe(lostPage), 1500);   // the page's own script may still draw its message
      d.querySelectorAll('[data-pm-code]').forEach(function (el) { if (!el.textContent.trim() && code()) el.textContent = code(); });
    };
    if (d.readyState === 'loading') on('DOMContentLoaded', f, d); else safe(f)();
  }
  V = read(); if (d.prerendering) d.addEventListener('prerenderingchange', safe(function () { V = read(); marked = tick(); start(); }), { once: true }); else safe(start)();
})(window, document);
