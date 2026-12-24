/*! Usage events 1.0.1: where people get stuck. Copied from hireparamount/monitoring, clients/usage. Do not edit the copy (clients/check_copies.py).
 * Sends names from the page's code: data-pm, a field's or button's name or id, page and step names, the plain words of a failed request's path. Never what
 * someone types or picks in the app's form ("Was anything hard?" is counted), a text on the page, a title, a query or an error message. No cookie. A random number per browser tab. The server throws away every
 * word that is not on the app's list, so a name or id made from data leaves the browser but is not stored.
 * <script src="/_pm/pm.js" data-page="form" data-step="opened" defer></script>      Switched off (no USAGE_DSN): the server sends a stub instead. How to add it: clients/USAGE.md
 * pm.page('done')  pm.step('sent')  pm.field('phone', 'too_short')  pm.code()  data-pm="name"  data-pm-step="name"  data-pm-error="field:rule"  data-pm-many */
(function (w, d) {
  'use strict';
  if (w.pm && w.pm.usage) return;   // window.pm is shared with the design system's paramount.js
  var tag = d.currentScript || d.querySelector('script[src*="/_pm/pm.js"]'), set = tag ? tag.dataset : {};
  var to = new URL(set.to || (tag ? tag.src.split(/[?#]/)[0].replace(/[^/]*$/, 'e') : '/_pm/e'), d.baseURI);
  var own = to.origin === location.origin, base = own ? to.pathname.replace(/\/_pm\/.*$/, '') : '', KEY = 'pm:' + to.pathname;
  var ua = navigator.userAgent, robot = navigator.webdriver === true || /bot|crawl|spider|headless|lighthouse/i.test(ua);
  var fetch0 = w.fetch, now = function () { return Date.now(); }, tick = function () { return performance.now(); };
  var page = (set.page || '').slice(0, 80) || undefined, step, buf = [], timer = 0, last, touched, leaving = false, counts = {}, V, failedCode;
  var safe = function (f) { return function (e) { try { return f(e); } catch (x) { /* never the app's problem */ } }; };
  var on = function (name, f, target, bubble) { (target || w).addEventListener(name, safe(f), { capture: !bubble, passive: true }); };

  // ---- the visit: a random number and a counter for this tab. Storage can be blocked in another site's frame: then window.name if it is free, else this page only
  function fresh() {
    var b = crypto.getRandomValues(new Uint8Array(16)); b[6] = b[6] & 15 | 64; b[8] = b[8] & 63 | 128;
    var h = Array.prototype.map.call(b, function (x) { return (x + 256).toString(16).slice(1); }).join('');
    return { i: h.slice(0, 8) + '-' + h.slice(8, 12) + '-' + h.slice(12, 16) + '-' + h.slice(16, 20) + '-' + h.slice(20), s: now(), q: 0, l: now(), h: [] };
  }
  function read() {
    var t; try { t = sessionStorage.getItem(KEY); } catch (x) { t = w.name.indexOf(KEY + '|') === 0 ? w.name.slice(KEY.length + 1) : null; }
    try { t = JSON.parse(t); } catch (x) { t = null; }
    return t && t.i && t.q >= 0 && t.s <= now() && now() - t.l < 72e5 ? t : fresh();   // two hours without anything: a new visit
  }
  function save() {
    var t = JSON.stringify(V); try { sessionStorage.setItem(KEY, t); } catch (x) { if (!w.name || w.name.indexOf('pm:') === 0) w.name = KEY + '|' + t; }
  }

  // ---- sending: in the background, at most every 5 seconds, thrown away when it fails
  var pointer = w.matchMedia ? function (q) { return matchMedia(q).matches; } : function () { return false; };
  var device = !pointer('(any-pointer:fine)') && pointer('(pointer:coarse)') ? (Math.min(screen.width, screen.height) < 600 ? 'phone' : 'tablet') : 'computer';
  var browser = /Edg/.test(ua) ? 'edge' : /Firefox|FxiOS/.test(ua) ? 'firefox' : /Chrome|CriOS/.test(ua) ? 'chrome' : /Safari/.test(ua) ? 'safari' : 'other';
  function add(kind, more) {
    if (now() - V.l > 72e5) V = fresh();
    if (V.q > 5000) return;
    var e = { k: kind, t: Math.max(0, now() - V.s), q: V.q++, p: page }; for (var k in more) if (more[k] !== undefined) e[k] = more[k];
    V.l = now(); save(); buf.push(e);
    if (set.debug !== undefined) console.debug('pm', JSON.stringify(e));
    if (buf.length >= 25) flush(); else if (!timer) timer = setTimeout(flush, 5000);
  }
  function flush() {
    clearTimeout(timer); timer = 0; if (!buf.length) return;
    var body = JSON.stringify({ v: '1.0.1', i: V.i, z: now() - V.s, d: device, b: browser, rel: set.rel, w: robot || undefined, e: buf.splice(0, 50) });
    try {
      if (leaving && !('keepalive' in Request.prototype)) { navigator.sendBeacon(to, body); return; }
      fetch0.call(w, to, { method: 'POST', body: body, headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, keepalive: true, credentials: own ? 'same-origin' : 'omit',
        referrerPolicy: own ? 'same-origin' : 'origin', priority: 'low' }).catch(function () { /* the server is away */ });
    } catch (x) { /* nothing to do */ }
    if (buf.length) flush();
  }
  function often(key, max) { counts[key] = (counts[key] || 0) + 1; return counts[key] <= max; }   // per page

  // ---- names: from our own code only
  function fix(s) { s = String(s || ''); return /@|\d{7}/.test(s.replace(/[^\w@]/g, '')) ? '' : s.replace(/[^\w.:-]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 60); }   // no mail address, no phone number
  function nameOf(el) { var p = el.closest('[data-pm]'); return fix(p ? p.getAttribute('data-pm') : el.getAttribute('name') || el.getAttribute('id')) || 'unnamed'; }

  // ---- pages and steps
  function turned(what) {   // A, B and back to A within 7 seconds of reaching B
    var h = V.h.filter(function (x) { return x[0].slice(0, 2) === what.slice(0, 2); }), b = h[h.length - 1], a = h[h.length - 2];
    if (b && b[0] === what) return;
    if (a && a[0] === what && now() - b[1] < 7000) add('uturn', { n: b[0].slice(2) });
    V.h.push([what, now()]); V.h = V.h.slice(-8); save();
  }
  function view(rid) { counts = {}; touched = step = undefined; seenFor = 0; since = d.hidden ? 0 : tick(); acted = tick(); add('view', { r: rid }); if (page) turned('p:' + page); }
  function goStep(n) { n = fix(n); if (!n) return; acted = tick(); if (n === step) return; step = n; add('step', { n: n }); turned('s:' + n); }
  function goPage(n) { if (!n || n === page) return; if (page) leave(); page = String(n).slice(0, 80); view(); }
  function fieldError(n, rule) {
    n = fix(n); var k = 'f:' + n, at = tick(); if (!n || (rule === 'marked' && at - (lastError[n] || -1e4) < 1500) || at - (lastError[n + ':' + rule] || -1e4) < 1500) return;
    lastError[n] = lastError[n + ':' + rule] = at; if (often(k + rule, 10)) add('field_error', { n: n, c: String(rule || 'marked').replace(/[^A-Za-z0-9_-]+/g, '_').slice(0, 40) });
  }
  function ruleOf(el) { var v = el.validity; for (var k in v) if (k !== 'valid' && v[k] === true) return k; }
  var lastError = {}, seen = new Map(), scanning = 0;
  function shown(el) { return el.getClientRects().length > 0; }
  function scan() {   // steps that came into view, fields that are marked wrong
    scanning = 0; var next = new Map();
    d.querySelectorAll('[data-pm-step],[aria-invalid="true"],[data-pm-error]').forEach(function (el) {
      if (!shown(el)) return;
      var s = el.getAttribute('data-pm-step'), r = el.getAttribute('data-pm-error'), key = s + '|' + r + '|' + (el.getAttribute('aria-invalid') === 'true'); next.set(el, key);
      if (seen.get(el) === key) return;
      if (s && !(seen.get(el) || '').startsWith(s + '|')) goStep(s);
      if (r) { var two = r.split(':'); fieldError(two[1] ? two[0] : nameOf(el), two[1] || two[0]); } else if (el.getAttribute('aria-invalid') === 'true') fieldError(nameOf(el), ruleOf(el) || 'marked');
    });
    seen = next;
  }

  // ---- clicks: used, dead (no reaction in 2.5 s), rage (3 in a row, each within a second and 30 px)
  var ACT = 'button,a,summary,[role=button],[role=tab],[role=menuitem],[role=link],input[type=submit],input[type=button],input[type=reset],input[type=image],input[type=file]', clicks = [], waiting = new Set(), down;
  function alive() { last = tick(); }
  function dead(el, code) { if (often('d' + nameOf(el), 5)) add('dead', { n: nameOf(el), c: code }); }
  on('click', function (e) {
    var t = e.target; if (!t || !t.closest) return;
    if (!e.isTrusted) { if (t.closest('a')) alive(); return; }   // a download our own code starts
    var el = t.closest(ACT) || t.closest('[data-pm]'), at = tick(), p = clicks[clicks.length - 1];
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
  on('focusin', function (e) { if (!e.target.closest || !e.target.closest(ACT)) alive(); if (e.target.matches && e.target.matches('input,select,textarea')) touched = nameOf(e.target); });
  on('invalid', function (e) {
    alive(); fieldError(nameOf(e.target), ruleOf(e.target) || 'customError');
  });

  // ---- a long pause on a step or a form: 30 seconds in view without any input
  var acted = tick(), pause, busy = 0;
  function resume() { acted = tick(); if (pause) { var p = pause; pause = null; if (often('idle', 5)) add('idle', { n: p[1], m: Math.round(tick() - p[0]) }); } }
  ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchmove', 'input'].forEach(function (k) { on(k, resume); });
  setInterval(safe(function () {
    if (d.hidden || busy || pause || (!step && !touched) || tick() - acted < 30000) return;
    if (Array.prototype.some.call(d.querySelectorAll('video,audio'), function (m) { return !m.paused; })) { acted = tick(); return; }   // watching or recording
    pause = [acted, touched || step];
  }), 2000);

  // ---- browser errors: kind and place in our files, never the message
  function spot(url, line, col) {
    if (/^(chrome|moz|safari|safari-web|ms-browser)-extension:/.test(url || '')) return null;
    if (!url) return 'outside';
    var file; try { file = new URL(url, d.baseURI).pathname.split('/').pop(); } catch (x) { return 'outside'; }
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
    var r = e.reason, name = kindOf(r), stack = r && typeof r.stack === 'string' ? r.stack : '', head = r && r.name + ': ' + r.message, m = /((?:https?|[a-z-]+-extension):[^\s()]+?):(\d+):(\d+)/.exec(stack.indexOf(head) === 0 ? stack.slice(head.length) : stack);
    if (name !== 'AbortError') broke(r, name, m ? spot(m[1], m[2], m[3]) : 'outside');
  });

  // ---- requests: failed ones and those slower than 3 seconds. A GET goes out untouched (an added header breaks a redirect to another site) and the id comes from the answer
  function hex() { return Array.prototype.map.call(crypto.getRandomValues(new Uint8Array(8)), function (x) { return (x + 256).toString(16).slice(1); }).join(''); }
  function mine(url) { return new URL(url, d.baseURI).origin === location.origin; }
  function begin(url, method) { var u = new URL(url, d.baseURI); alive(); busy++; return { at: tick(), own: u.origin === location.origin, reads: /^(get|head)$/i.test(method || 'GET'), path: u.pathname, rid: hex() }; }
  function masked(path) { return (base && path.indexOf(base + '/') === 0 ? path.slice(base.length) : path).split('/').map(function (s) { return !s || /^(v\d|[a-z][a-z_-]{0,29}(\.[a-z]{2,4})?)$/.test(s) ? s : '{}'; }).join('/').slice(0, 80); }
  function end(r, status, why, head) {   // head: reads a header of an answer that came from our own site. why 'skip': the browser hides the status, or the page took the request back
    if (r.done) return; r.done = true; busy = Math.max(0, busy - 1); if (tick() - r.at > 2000) acted = tick(); alive(); if (why === 'skip' || leaving) return;
    var id = head && head('X-PM-Request-Id'), ms = Math.round(tick() - r.at), bad = status >= 400 || !status, n = r.own ? head && head('X-PM-Route') || masked(r.path) : 'outside';
    if (/^[0-9a-f]{16}$/.test(id || '')) r.rid = id;
    if (bad && r.own) failedCode = r.rid.slice(0, 8);
    if ((bad || ms > 3000) && often('r' + n + status, 10)) add('req', { n: n, c: bad ? (status ? String(status) : why || 'network') : 'slow', o: !bad, m: ms, r: r.own ? r.rid : undefined });
  }
  function headers(r, put) { if (!r.own || r.reads) return; put('X-PM-Request-Id', r.rid); put('X-PM-Visit', V.i + '.' + (now() - V.s) + (robot ? '.t' : '')); }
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
    if (r) p.then(safe(function (a) {
      var hidden = a.type === 'opaque' || a.type === 'opaqueredirect'; end(r, a.status, hidden ? 'skip' : '', r.own && !hidden && mine(a.url || r.path) ? function (k) { return a.headers.get(k); } : null);
    }), safe(function (x) { var n = x && x.name; end(r, 0, n === 'AbortError' ? 'skip' : n === 'TimeoutError' ? 'timeout' : 'network'); }));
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
  function leave() { if (since) { seenFor += tick() - since; since = 0; } add('leave', { n: touched, m: Math.round(seenFor) }); }
  function hide() {
    if (left) return; left = true; if (pause) resume(); var n = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
    if (speed && !wasHidden) { if (n && n.responseStart > 0) speed.ttfb = Math.round(n.responseStart); for (var k in speed) add('vital', { n: k, x: speed[k] }); }
    speed = null; leave(); flush();
  }
  function back() { if (!left) return; left = leaving = false; since = acted = tick(); }
  on('visibilitychange', function () { if (d.hidden) hide(); else back(); }, d);
  on('pagehide', function () { leaving = true; hide(); flush(); });
  on('pageshow', function (e) { if (e.persisted) { left = leaving = false; V = read(); view(); } });

  function code() { return failedCode || (set.rid || '').slice(0, 8); }
  w.pm = Object.assign(w.pm || {}, { usage: '1.0.1', page: goPage, step: goStep, field: fieldError, send: flush, code: code });
  function start() {
    V = read(); view(set.rid); if (set.step) goStep(set.step);
    var f = function () { scan(); d.querySelectorAll('[data-pm-code]').forEach(function (el) { if (!el.textContent.trim() && code()) el.textContent = code(); }); };
    if (d.readyState === 'loading') on('DOMContentLoaded', f, d); else safe(f)();
  }
  V = read(); if (d.prerendering) d.addEventListener('prerenderingchange', start, { once: true }); else start();
})(window, document);
