/* Paramount design system v1.2.5 (2026-12-25)
 * Optional helpers for paramount.css. A copy: do not edit it in an app.
 *   <script src="paramount.js" defer></script>     no inline script needed, sends nothing
 * In the HTML:  form[data-pm-form]  form[data-pm-steps]  form[data-pm-keep=KEY]  [data-pm-forget=KEY]  input[data-pm-email]
 *               form[data-pm-sent=URL]  fieldset[data-pm-any=TEXT]  [data-pm-kept=KEY]  button[data-pm-sure=TEXT]  a[data-pm-go]
 *               a[data-pm-help]  [data-pm-page=NAME]  .pm-consent  a[data-pm-share=URL]  [data-pm-ask]  [data-pm-open=ID]  [data-pm-close]  [data-pm-copy=TEXT]
 *               [data-pm-drop]  html[data-pm-frame]
 * From a script: pm.toast  pm.notice  pm.errors  pm.clearErrors  pm.busy  pm.timer  pm.online  pm.go  pm.forget  pm.scan  pm.moved
 * Stores nothing, except what was typed into a form[data-pm-keep]: on this device only, for one day, or until data-pm-forget.
 * data-pm-forget leaves one mark "sent" in this tab, for the back button.
 */
(function () {
  "use strict";
  var d = document, pm = (window.pm = window.pm || {});
  pm.version = "1.2.5";

  function make(tag, cls, text) {
    var e = d.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function all(sel, root) { return Array.prototype.slice.call((root || d).querySelectorAll(sel)); }

  /* ---- Toast: pm.toast("Saved", "success"). Only for news that may be missed; an error belongs on the page. ---- */
  pm.toast = window.pmToast = function (text, kind) {
    var box = d.querySelector(".pm-toasts");
    if (!box) { box = make("div", "pm-toasts"); box.setAttribute("aria-live", "polite"); d.body.appendChild(box); }
    var t = make("div", "pm-toast" + (kind ? " pm-toast--" + kind : ""), text);
    box.appendChild(t);
    setTimeout(function () { t.remove(); }, Math.max(5000, String(text).length * 90));
  };

  /* ---- Busy button: pm.busy(button, true) blocks a second click and shows a spinner. ---- */
  pm.busy = function (btn, on) {
    if (!btn) return;
    var was = btn.getAttribute("aria-busy") === "true";
    if (on) { btn.setAttribute("aria-busy", "true"); if (!was) btn.pmBusy = Date.now(); }
    else { btn.removeAttribute("aria-busy"); if (was) pm.moved = Date.now(); }
  };

  /* ---- Notice above the main button: pm.notice(form, {title, text, code, kind, id}), pm.notice(form) takes it away. ---- */
  pm.notice = function (where, o) {
    var old = where.querySelector("[data-pm-notice]"); if (old) old.remove();
    if (!o) return;
    var box = make("div", "pm-alert pm-alert--" + (o.kind || "warning")), body = box.appendChild(make("div", "pm-alert__body"));
    box.setAttribute("data-pm-notice", ""); box.setAttribute("role", "alert");
    if (o.id) box.setAttribute("data-pm-msg", o.id);   /* a fixed name for the usage tool, never the words */
    if (o.title) body.appendChild(make("p", "pm-alert__title", o.title));
    if (o.text) body.appendChild(make("p", "", o.text));
    if (o.code) {
      var h = body.appendChild(make("p", "", "If it happens again, write to ")), a = h.appendChild(make("a", "", DESK)); a.setAttribute("data-pm-help", ""); h.append(".");
      var c = body.appendChild(make("p", "pm-code", "Code: ")); c.appendChild(make("b", "", o.code)); desk(a);
    }
    var at = where.querySelector(".pm-actions");
    if (at) at.before(box); else where.appendChild(box);
    box.scrollIntoView({ block: "center" }); pm.moved = Date.now();
    return box;
  };

  /* ---- a[data-pm-help]: the mail to the one address for a page that does not work. It says the app, the code on this page, the page's fixed name and the time.
     The page name comes from [data-pm-page] or the usage tag, never from the address, the title or a heading: those can hold a person's name or a key. ---- */
  var DESK = "support@hireparamount.com";
  function desk(a) {
    var app = d.querySelector(".pm-nav__app"), at = d.querySelector("[data-pm-page]") || d.querySelector("script[data-page]"), form = d.querySelector("form[data-pm-steps]"),
      code = (a.closest("[data-pm-notice]") || d).querySelector(".pm-code b"), step = form && form.pmSteps && (form.pmSteps.now() || form).getAttribute("data-pm-step"), lines = ["What happened?", "", "", ""];
    app = app ? app.textContent.trim() : "Paramount"; code = code && code.getClientRects().length ? code.textContent.trim() : "";
    if (!/^([0-9a-f]{8}|(?=.*\d)(?=.*[A-Z])[0-9A-Z]{6,8})$/.test(code)) code = "";   /* our own kind of code, never a name or a phone number */
    at = ((at && (at.getAttribute("data-pm-page") || at.getAttribute("data-page"))) || "").split(/[?#]/)[0]; if (/[@%]|\d{5}|[\w-]{25}/.test(at)) at = "";
    if (at) lines.push("Page: " + at + (step ? ", " + step : ""));
    lines.push("Time: " + new Date().toLocaleString("en-US", { dateStyle: "medium", timeStyle: "long" }));
    a.href = "mailto:" + DESK + "?subject=" + encodeURIComponent("[" + app + "] Problem" + (code ? ", code " + code : "")) + "&body=" + encodeURIComponent(lines.join("\r\n"));
    if (!a.hasAttribute("data-pm")) a.setAttribute("data-pm", "help_mail");
  }
  /* Not opened by a second press of the button after the page moved: quiet for mouse and finger while a button is busy (20 s at most) and 1 s after pm.moved, which an app may set too. */
  function quiet() {
    var t = Date.now();
    return t - (pm.moved || 0) < 1000 || all('[aria-busy="true"]').some(function (b) { return t - (b.pmBusy || 0) < 20000; });
  }
  window.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a[data-pm-help]"), hand = e.detail && (e.clientX || e.clientY);   /* keyboard in Firefox: detail 1 at 0, 0 */
    if (a && hand && quiet()) { e.preventDefault(); e.stopImmediatePropagation(); } else if (a) desk(a);
  }, true);

  /* ---- .pm-consent in .pm-actions: the sentence above the button that says what a press means. Read out with the button; in steps only on the page that sends. ---- */
  function consent(root, off) {
    all(".pm-actions > .pm-consent", root).forEach(function (p) {
      var b = p.parentNode.querySelector(".pm-btn:not(.pm-btn--ghost):not(.pm-btn--secondary)");
      if (off != null) p.hidden = off;
      if (!p.id) p.id = "pm-consent" + all(".pm-consent[id]").length;
      if (b) describe(b, p.id, !p.hidden);
    });
  }

  /* ---- Form errors: a list on top, one message at each field, focus on the list. ---- */
  function control(form, id) { return form.querySelector("#" + CSS.escape(id)) || form.elements[id]; }
  function first(c) { return c && !c.tagName && c.length ? c[0] : c; }
  function holder(c) { return c.closest(".pm-field, .pm-fieldset") || c.parentNode; }
  function describe(c, id, on) {
    var ids = (c.getAttribute("aria-describedby") || "").split(/\s+/).filter(function (x) { return x && x !== id; });
    if (on) ids.push(id);
    if (ids.length) c.setAttribute("aria-describedby", ids.join(" ")); else c.removeAttribute("aria-describedby");
  }
  function clearField(c) {
    var h = holder(c), m = h.querySelector(".pm-error[data-pm-auto]");
    if (m) { all("[aria-describedby]", h).forEach(function (x) { describe(x, m.id, false); }); m.remove(); }
    describe(h, m ? m.id : "", false); h.classList.remove("is-invalid");
    all("[aria-invalid]", h).forEach(function (x) { x.removeAttribute("aria-invalid"); });
  }
  pm.clearErrors = function (form) {
    all(".pm-error[data-pm-auto]", form).forEach(function (m) { clearField(m); });
    var s = form.querySelector(".pm-errors"); if (s) s.hidden = true;
  };
  /* pm.errors(form, [{id: "email", text: "Enter your email address"}, {text: "Not tied to one field", msg: "email_unknown"}])
     msg: a fixed name of this message for the usage tool. */
  pm.errors = function (form, list) {
    pm.clearErrors(form);
    if (!list.length) return;
    /* One thing per page, one mistake: the message at the field is enough, no list on top. */
    var only = list.length === 1 && form.closest(".pm-one") && list[0].id && first(control(form, list[0].id));
    var box = form.querySelector(".pm-errors");
    if (!box) { box = make("div", "pm-errors"); form.insertBefore(box, form.firstChild); }
    box.hidden = !!only; box.tabIndex = -1; box.setAttribute("role", "alert");
    box.textContent = "";
    box.appendChild(make("h2", "pm-errors__title", list.length > 1 ? "Please fix " + list.length + " things" : "Please fix this"));
    var ul = box.appendChild(make("ul"));
    list.forEach(function (e, i) {
      var li = ul.appendChild(make("li")), c = e.id && first(control(form, e.id));
      if (e.msg && !only) li.setAttribute("data-pm-msg", e.msg);
      if (!c) { li.textContent = e.text; return; }
      if (!c.id) c.id = "pm-f" + i + "-" + (c.name || "x");
      var a = li.appendChild(make("a", "", e.text));
      a.href = "#" + c.id; a.setAttribute("data-pm", "fix_field");
      a.addEventListener("click", function (ev) { ev.preventDefault(); c.focus(); c.scrollIntoView({ block: "center" }); });
      var h = holder(c), group = c.type === "radio" || h.matches(".pm-fieldset"), msg = make("p", "pm-error", e.text);
      msg.id = c.id + "-error"; msg.setAttribute("data-pm-auto", "");
      if (e.msg && only) msg.setAttribute("data-pm-msg", e.msg);
      if (group) {
        h.classList.add("is-invalid"); describe(h, msg.id, true);
        /* On the answers, not on the fieldset: the usage tool takes the name from there, and counts the group once. */
        all("input", h).forEach(function (x) { if (x.name && x.name === c.name) x.setAttribute("aria-invalid", "true"); });
        c.setAttribute("aria-invalid", "true");
        var lg = h.querySelector("legend"); h.insertBefore(msg, lg ? lg.nextSibling : h.firstChild);
      } else {
        c.setAttribute("aria-invalid", "true"); describe(c, msg.id, true);
        var at = c; while (at.parentNode !== h) at = at.parentNode;
        h.insertBefore(msg, at);
      }
    });
    if (only) {
      var part = holder(only), said = part.querySelector(".pm-error");
      only.focus({ preventScroll: true }); (said && part.offsetHeight > innerHeight / 2 ? said : part).scrollIntoView({ block: "center" });   /* a long list of answers: the message, not the middle of the list */
      return;
    }
    box.focus();
    box.scrollIntoView({ block: "nearest" });
  };

  function labelOf(c) {
    var h = c.type === "radio" && c.closest("fieldset");
    var l = h ? h.querySelector("legend") : c.labels && c.labels[0];
    if (!l) return c.getAttribute("aria-label") || c.name;
    return bare(l).replace(/[\s:*?]+$/, "");
  }
  function bare(l) {
    l = l.cloneNode(true);
    all(".pm-optional, .pm-required, input, select, textarea", l).forEach(function (x) { x.remove(); });
    return l.textContent.replace(/\s+/g, " ").trim();
  }
  /* Own words: data-error="..." on the field. Same value twice: data-pm-match="email". */
  function problem(c) {
    var v = c.validity, own = c.getAttribute("data-error"), other = c.getAttribute("data-pm-match");
    if (v.valid) {
      if (c.hasAttribute("data-pm-email") && c.value && !/@[^@]+[.][^@.]{2,}$/.test(c.value.trim())) return own || "Type your full email, like name@gmail.com";
      other = other && d.getElementById(other);
      if (other && other.value.trim().toLowerCase() !== c.value.trim().toLowerCase()) return own || "The two entries do not match. Check for a typing mistake.";
      return "";
    }
    if (own) return own;
    if (v.valueMissing) return (c.type === "checkbox" ? "Tick: " : c.type === "radio" || c.tagName === "SELECT" ? "Choose an answer: " : c.type === "file" ? "Choose a file: " : "Fill in: ") + labelOf(c);
    if (v.typeMismatch && c.type === "email") return "Enter an email address like name@example.com";
    return labelOf(c) + ": " + c.validationMessage;
  }
  pm.check = function (form, inside) {
    var seen = {}, list = [];
    Array.prototype.forEach.call(form.elements, function (c) {
      if (!c.willValidate || (inside && !inside.contains(c)) || c.closest("[data-pm-skip]") || (c.type === "radio" && seen[c.name])) return;
      if (c.type === "radio") seen[c.name] = 1;
      var text = problem(c);
      if (!text) return;
      if (!c.id) c.id = "pm-" + (c.name || "field") + "-" + list.length;
      list.push({ id: c.id, text: text });
    });
    all("fieldset[data-pm-any]", form).forEach(function (g) {
      var c = g.querySelector("input");
      if ((inside && !inside.contains(g)) || g.closest("[data-pm-skip]") || g.querySelector(":checked")) return;
      if (!c.id) c.id = "pm-any-" + c.name; list.push({ id: c.id, text: g.getAttribute("data-pm-any") });
    });
    return list;
  };
  /* Mended, or typed again: the red message and the hint go at once. */
  ["input", "change"].forEach(function (n) { d.addEventListener(n, function (e) {
    if (n === "change" && !/^(file|radio|checkbox|select-one)$/.test(e.target.type)) return;
    var c = e.target, h = c.form && c.form.pmOn && holder(c), g = h && h.closest("[data-pm-any]");
    var typed = n === "input" && !/^(radio|checkbox|file|select)/.test(c.type), hint = typed && c.form && holder(c).querySelector("[data-pm-hint]");
    if (hint) hint.remove();
    if (h && h.querySelector(".pm-error[data-pm-auto]") && (typed || !problem(c)) && !(g && !g.querySelector(":checked"))) clearField(c);
  }); });
  /* Capture: runs before the app's own submit handler. A form with a problem never reaches it. */
  d.addEventListener("submit", function (e) {
    var f = e.target, b = e.submitter;
    if (!f.matches || !f.matches("form[data-pm-form]")) return;
    if (b && b.getAttribute("aria-busy") === "true") { e.preventDefault(); e.stopImmediatePropagation(); return; }
    if (b && b.formNoValidate) return;
    function stop() { e.preventDefault(); e.stopImmediatePropagation(); }
    var w = f.pmSteps, list = pm.check(f, w && w.now());
    if (list.length) { stop(); pm.errors(f, list); return; }
    pm.clearErrors(f); pm.notice(f);
    var gone = (!w || w.last()) && !f.pmNoFile && files(f).filter(function (c) { return c.pmLost; })[0];
    if (gone) {
      stop(); f.pmNoFile = true;
      pm.notice(f, { id: "file_missing", title: "Your file is missing.", text: "Please add " + gone.pmLost + " again. Or press the button again to send without it." }); return;
    }
    if (all("[data-pm-email]", w ? w.now() : f).some(suggest)) { stop(); return; }
    if (w && !w.last()) { stop(); w.next(); return; }
    if (w && (list = pm.check(f)).length) { stop(); w.find(list[0].id); pm.errors(f, list.slice(0, 1)); }
  }, true);
  /* Bubble: a normal send (not a fetch) keeps the button busy until the next page. */
  window.addEventListener("submit", function (e) {
    var f = e.target, b = e.submitter;
    if (!f.matches || !f.matches("form[data-pm-form]") || e.defaultPrevented) return;
    /* "No internet", or data-pm-keep: ask our server first. If it answers, the form goes out by itself, else it stays with what was typed. */
    if ((navigator.onLine === false || f.hasAttribute("data-pm-keep")) && !f.pmGo && (b && b.getAttribute("formmethod") || f.getAttribute("method")) !== "dialog") {
      e.preventDefault(); if (f.pmAsks) return; f.pmAsks = true; pm.busy(b, true);
      pm.online().then(function (ok) {
        f.pmAsks = false; pm.busy(b, false); if (b) b.disabled = false;
        if (!ok) offline(f); else { f.pmGo = true; if (b) b.click(); else if (f.requestSubmit) f.requestSubmit(); else f.submit(); }
      });
      return;
    }
    f.pmGo = false; pm.busy(b, true);
  });
  window.addEventListener("pageshow", function (e) { if (e.persisted) all('.pm-btn[aria-busy="true"]').forEach(function (b) { pm.busy(b, false); }); });

  /* ---- Connection: pm.online() asks for this file again. A policy that forbids the question counts as online. ---- */
  var me = d.currentScript && d.currentScript.src, forbidden = false;
  d.addEventListener("securitypolicyviolation", function (e) { if (/connect-src|default-src/.test(e.effectiveDirective)) forbidden = true; });
  pm.online = function () {
    if (!me || !window.fetch) return Promise.resolve(navigator.onLine);
    var stop = window.AbortController && new AbortController(), t = setTimeout(function () { if (stop) stop.abort(); }, 15000);
    return fetch(me, { method: "HEAD", cache: "no-store", signal: stop ? stop.signal : undefined })
      .then(function () { return true; }, function () { return new Promise(function (go) { setTimeout(function () { go(forbidden); }, 50); }); })
      .then(function (ok) { clearTimeout(t); return ok; });
  };
  /* Go on to a page: pm.go("/done", button). Offline it says so, waits, and goes by itself: never the browser's own error page. */
  pm.go = function (url, btn) {
    if (btn) { if (btn.getAttribute("aria-busy") === "true") return; pm.busy(btn, true); }
    (function ask() {
      pm.online().then(function (ok) {
        var m = d.querySelector("main");
        if (ok) { location.replace(url); return; }
        m.classList.add("is-offline");
        if (!m.querySelector("[data-pm-notice]")) pm.notice(m, { id: "offline", title: "You are offline.", text: "Please keep this page open. We go on when your internet is back." });
        setTimeout(ask, 3000);
      });
    })();
  };
  /* a[data-pm-go]: the same for a link, like "Try again". */
  d.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a[data-pm-go]");
    if (!a || e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault(); pm.go(a.href, a);
  });
  function offline(f) {
    pm.notice(f, { id: "offline", title: "You are offline.", text: "What you typed is still here. Check your internet, then press the button again." });
  }
  window.addEventListener("offline", function () { all("form[data-pm-keep]").forEach(offline); });
  window.addEventListener("online", function () { all('form [data-pm-notice][data-pm-msg="offline"]').forEach(function (n) { n.remove(); }); });

  /* ---- Keep what was typed: form[data-pm-keep="survey-<something of this person>"]. Never passwords, files, hidden fields. ---- */
  var DAY = 864e5, PRE = "pm-keep:";
  function store(fn) { try { return fn(window.localStorage); } catch (x) { return null; } }
  function fields(f) {
    return Array.prototype.filter.call(f.elements, function (c) {
      return c.name && !/^(password|file|hidden|submit|button|reset|fieldset)$/.test(c.type) && !c.closest("[data-pm-nokeep]");
    });
  }
  pm.forget = function (key) { store(function (s) { s.removeItem(PRE + key); }); };
  function files(f) { return all("input[type=file]", f).filter(function (c) { return c.name && !c.closest("[data-pm-nokeep]"); }); }
  function save(f) {
    var v = {}, names = {};
    files(f).forEach(function (c) { var n = c.files.length ? c.files[0].name : c.pmLost; if (n) names[c.name] = n; });
    fields(f).forEach(function (c) {
      if (c.type === "radio" || c.type === "checkbox") { v[c.name] = v[c.name] || []; if (c.checked) v[c.name].push(c.value); } else v[c.name] = c.value;
    });
    store(function (s) { s.setItem(PRE + f.getAttribute("data-pm-keep"), JSON.stringify({ t: Date.now(), step: f.pmSteps ? f.pmSteps.at() : 0, v: v, files: names })); });
  }
  function restore(f) {
    var got = store(function (s) { return JSON.parse(s.getItem(PRE + f.getAttribute("data-pm-keep"))); });
    if (got) fields(f).forEach(function (c) {
      var v = got.v[c.name];
      if (v == null) return;
      if (c.type === "radio" || c.type === "checkbox") { if (c.checked === (v.indexOf(c.value) > -1)) return; c.checked = !c.checked; }
      else { if (c.value === v) return; c.value = v; }
      c.dispatchEvent(new Event("change", { bubbles: true }));
    });
    /* A browser cannot give a file back: say so where it is missing. */
    if (got) files(f).forEach(function (c) {
      var n = (got.files || {})[c.name], p;
      if (!n || c.files.length) return;
      p = make("p", "pm-suggest", "Please add this file again: " + n); c.pmLost = got.lost = n;
      var at = c.closest("[data-pm-drop]") || c; at.before(p);
      c.addEventListener("change", function () { c.pmLost = ""; p.remove(); });
    });
    f.addEventListener("input", function () { save(f); });
    f.addEventListener("change", function () { save(f); });
    return got;
  }
  /* form[data-pm-sent=URL]: the back button after the end does not show the old form, it opens URL (your "already done" page). */
  function sent(f, again) {
    var n = window.performance && performance.getEntriesByType("navigation")[0];
    if (!f.hasAttribute("data-pm-sent") || !(again || (n && n.type === "back_forward"))) return;
    try { if (sessionStorage.getItem("pm-sent:" + f.getAttribute("data-pm-keep"))) { location.replace(f.getAttribute("data-pm-sent")); return true; } } catch (x) { /* no storage */ }
  }
  window.addEventListener("pageshow", function (e) { all("form[data-pm-sent]").forEach(function (f) { sent(f, e.persisted); }); });
  store(function (s) {
    Object.keys(s).forEach(function (k) { if (!k.indexOf(PRE) && !(Date.now() - (JSON.parse(s.getItem(k)) || {}).t < DAY)) s.removeItem(k); });
  });

  /* ---- Email spelling: input[data-pm-email] asks once "Did you mean name@gmail.com?" ---- */
  var MAIL = ["gmail.com", "yahoo.com", "hotmail.com", "outlook.com", "icloud.com", "aol.com", "live.com", "msn.com", "comcast.net", "ymail.com", "att.net", "me.com", "mail.com", "proton.me", "protonmail.com", "verizon.net", "bellsouth.net", "gmx.com"];
  function far(a, b) {
    var row = [], i, j, was, old;
    for (j = 0; j <= b.length; j++) row[j] = j;
    for (i = 1; i <= a.length; i++) for (was = row[0], row[0] = i, j = 1; j <= b.length; j++) {
      old = row[j]; row[j] = Math.min(old + 1, row[j - 1] + 1, was + (a[i - 1] === b[j - 1] ? 0 : 1)); was = old;
    }
    return row[b.length];
  }
  var SLIP = /\.(con|cmo|ocm|cim|vom|xom|cpm|comm|coom|conm|ccom|(nte|ent|ner))$/i;   /* no such ending: always a slip */
  function better(mail) {
    var at = mail.lastIndexOf("@"), host = mail.slice(at + 1).toLowerCase(), name = host.split(".")[0], hit = "";
    if (at < 1 || !host || MAIL.indexOf(host) > -1) return "";
    MAIL.some(function (m) { return host.length > 5 && m.length > 6 && far(host, m) <= 2 && far(name, m.split(".")[0]) <= 2 && (hit = m); });
    if (!hit && SLIP.test(host)) hit = host.replace(SLIP, function (x, y, net) { return net ? ".net" : ".com"; });
    return hit && mail.slice(0, at + 1) + hit;
  }
  function suggest(c) {
    var h = holder(c), old = h.querySelector("[data-pm-hint]"), good = better(c.value.trim()), slip = SLIP.test(c.value.trim());
    if (old) old.remove();
    if (!good || (!slip && c.pmAsked === c.value)) return false;
    c.pmAsked = c.value;
    var p = make("p", "pm-suggest", slip ? "Check the end of your email. Is it " + good.slice(good.lastIndexOf(".")) + "? Press the right one: " : "Did you mean "), b = p.appendChild(make("button", "", good));
    if (!slip) p.append("? If yours is right, press the button again.");
    p.setAttribute("data-pm-hint", ""); p.setAttribute("data-pm-msg", "email_typo"); p.setAttribute("role", "alert"); b.type = "button"; b.setAttribute("data-pm", "fix_email");
    b.addEventListener("click", function () { c.value = good; p.remove(); c.dispatchEvent(new Event("change", { bubbles: true })); c.focus(); });
    h.appendChild(p); p.scrollIntoView({ block: "center" });
    return true;
  }

  /* ---- One question per screen, made from one normal form: form[data-pm-steps] with [data-pm-step="name"] parts.
     The name is also the step name of the usage tool, so it is fixed text, never an answer.
     A part with data-pm-skip is left out (set it from the app). A part with data-pm-review lists the answers with "Change".
     Back and the browser's back button go one question back and lose nothing. Event "pm:step" tells the app where we are. ---- */
  function steps(f) {
    var home = f.closest("main") || d, back = home.querySelector("[data-pm-back]"), where = home.querySelector("[data-pm-where]"),
      bar = where && where.parentNode.querySelector("progress"), btn = f.querySelector(".pm-actions [type=submit], [type=submit]"),
      send = btn.textContent, word = f.getAttribute("data-pm-steps") || "Question", here = 0, toReview = false;   /* toReview: came from "Change", so Next and Back lead to the check page */
    var parts = all("[data-pm-step]", f);
    history.scrollRestoration = "manual";   /* else the browser scrolls down again after Back */
    function used() { return parts.filter(function (p) { return !p.hasAttribute("data-pm-skip"); }); }
    function review(p) { return p.hasAttribute("data-pm-review"); }
    function check() { return used().findIndex(review); }
    function flag() { return !!(history.state && history.state.pmReview); }
    function show(i, how) {
      var u = used(), n = u.filter(function (p) { return !review(p); }).length, p;
      here = Math.max(0, Math.min(i, u.length - 1)); p = u[here];
      parts.forEach(function (x) { x.hidden = x !== p; });
      pm.clearErrors(f); pm.notice(f);
      if (review(p)) fill(p, u);
      if (where) { where.textContent = review(p) ? "Last page" : toReview ? "Change your answer" : word + " " + (here + 1) + " of " + n; if (bar) { bar.max = u.length; bar.value = toReview ? u.length : here + 1; } }
      btn.textContent = here === u.length - 1 ? send : "Next"; consent(f, here < u.length - 1);
      if (how === "push") history.pushState({ pmStep: here, pmIn: true, pmReview: toReview }, ""); else if (how) history.replaceState(Object.assign({}, history.state, { pmStep: here }), "");
      if (f.hasAttribute("data-pm-keep") && how && how !== "first") save(f);   /* only looking is not an answer */
      if (how !== "first") {
        [p.querySelector("h1, h2") || p.querySelector("legend, label"), p].some(function (h) {   /* Firefox puts no focus on a legend */
          if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); return d.activeElement === h; }
        });
        window.scrollTo(0, 0);
      }
      f.dispatchEvent(new CustomEvent("pm:step", { bubbles: true, detail: { index: here, count: u.length, name: p.getAttribute("data-pm-step") } }));
    }
    function fill(p, u) {
      var list = p.querySelector(".pm-answers") || p.appendChild(make("dl", "pm-answers")); list.textContent = "";
      u.forEach(function (q, i) {
        if (review(q)) return;
        var seen = {};
        all("input, select, textarea", q).forEach(function (c) {
          if (!c.name || seen[c.name] || /^(hidden|submit|button)$/.test(c.type)) return; seen[c.name] = 1;
          var same = all("input, select, textarea", q).filter(function (x) { return x.name === c.name; }), text = same.map(function (x) {
            if (x.type === "radio" || x.type === "checkbox") return x.checked ? (x.labels[0].querySelector("[data-pm-short]") || x.labels[0]).textContent.replace(/\s+/g, " ").trim() : "";
            if (x.type === "file") return Array.prototype.map.call(x.files, function (a) { return a.name; }).join("\n");
            return x.tagName === "SELECT" ? (x.value && x.selectedOptions[0].textContent) : x.value;
          }).filter(Boolean).join("\n");
          var row = list.appendChild(make("div")), lab = /^(radio|checkbox)$/.test(c.type) && c.closest("fieldset") ? c.closest("fieldset").querySelector("legend") : c.labels[0], name = lab ? bare(lab) : labelOf(c);
          row.appendChild(make("dt", "", name)); row.appendChild(make("dd", "", text || (c.pmLost ? "Please add it again: " + c.pmLost : c.type === "file" ? "Not added" : "No answer")));
          var ch = row.appendChild(make("dd")).appendChild(make("button", "pm-btn pm-btn--ghost", "Change")); ch.type = "button"; ch.setAttribute("data-pm", "change");
          ch.appendChild(make("span", "pm-sr-only", ": " + name));
          ch.addEventListener("click", function () { toReview = true; show(i, "push"); });
        });
      });
    }
    f.pmSteps = {
      at: function () { return here; }, now: function () { return used()[here]; }, last: function () { return here >= used().length - 1; },
      next: function () { if (toReview) history.back(); else show(here + 1, "push"); },
      find: function (id) { var c = first(control(f, id)); used().some(function (p, i) { if (!p.contains(c)) return false; show(i, "push"); return true; }); },
      start: function (got) {
        var s = history.state && history.state.pmStep, old = got && got.step;
        toReview = flag(); show(s != null ? s : old || 0, "first");
        if (s != null || !old) return;
        var p = make("p", "pm-muted", "Welcome back. We kept your answers. " + (got.lost ? "Please add your file again. " : "")), b = p.appendChild(make("button", "pm-link", "Start again")); b.type = "button";
        p.setAttribute("data-pm-welcome", ""); b.setAttribute("data-pm-sure", "Yes, delete my answers"); b.setAttribute("data-pm-no", "No, keep them"); b.setAttribute("data-pm", "start_again");
        b.addEventListener("click", function () {
          files(f).forEach(function (c) { c.pmLost = ""; }); all(".pm-suggest", f).forEach(function (x) { x.remove(); });
          pm.forget(f.getAttribute("data-pm-keep")); f.reset(); history.replaceState({}, ""); p.remove(); show(0, "replace"); });
        f.insertBefore(p, f.firstChild); f.addEventListener("pm:step", function () { p.remove(); });
      }
    };
    if (back) back.addEventListener("click", function (e) {
      if (!here && !toReview) return;
      e.preventDefault();
      if (history.state && history.state.pmIn) history.back(); else show(here - 1, "replace");
    });
    window.addEventListener("popstate", function (e) {
      if (!e.state || e.state.pmStep == null) return;
      var i = toReview ? check() : e.state.pmStep;   /* a changed answer can open a question, so the check page may have moved */
      toReview = flag(); show(i, "replace");
    });
  }

  /* A double press is one press: the second one lands on the same spot, where the next question has an answer or the button that sends. */
  var press = null;
  window.addEventListener("click", function (e) {
    if (!e.isTrusted || !e.target.closest) return;   /* a script may press again: "send" after the connection check */
    var b = e.target.closest("button, input"), main = b && b.form && b.form.matches("form[data-pm-form]") && (b.type === "submit" || b.closest(".pm-answers, [data-pm-welcome]"));
    var twice = press && e.timeStamp - press.timeStamp < 600 && Math.abs(e.clientX - press.clientX) < 40 && Math.abs(e.clientY - press.clientY) < 40;
    if (twice && (e.detail || main)) { e.preventDefault(); e.stopImmediatePropagation(); return; }
    if (main) press = e;
  }, true);
  window.addEventListener("input", function () { press = null; }, true);   /* answered in between: a fast typist, not a double press */

  /* ---- data-pm-sure="Yes, start over": the first press only changes the words, the second one does it.
     data-pm-no="No, keep them" adds a button beside it that takes the question back. ---- */
  d.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-pm-sure]");
    if (!b || (b.pmSure && Date.now() - b.pmSure > 700)) return;   /* a double press is one press */
    if (b.pmSure) { e.preventDefault(); e.stopImmediatePropagation(); return; }
    var old = b.textContent, word = b.getAttribute("data-pm-no"), no = word && make("button", b.className, word), t;
    b.pmSure = Date.now(); b.textContent = b.getAttribute("data-pm-sure");
    e.preventDefault(); e.stopImmediatePropagation();
    function calm() { clearTimeout(t); if (no) { if (no === d.activeElement) b.focus({ preventScroll: true }); no.remove(); } b.pmSure = 0; b.textContent = old; }
    if (no) { no.type = "button"; no.setAttribute("data-pm", "keep"); no.addEventListener("click", calm); b.after(" ", no); }
    t = setTimeout(calm, 12000);
  }, true);

  /* ---- Clicks: open and close a <dialog>, copy a text. ---- */
  d.addEventListener("click", function (e) {
    var t = e.target.closest && e.target.closest("[data-pm-open], [data-pm-close], [data-pm-copy], [data-pm-share], [data-pm-ask] button");
    if (!t) return;
    /* The phone's own "send to" list. Without one the link itself works: a mailto: address. */
    if (t.hasAttribute("data-pm-share") && navigator.share) {
      e.preventDefault();
      navigator.share({ title: d.title, url: t.getAttribute("data-pm-share") }).catch(function (x) { if (x.name !== "AbortError") location.href = t.href; });
    }
    /* "Was anything hard?": one fixed name to the usage tool, then thanks. */
    if (t.parentNode.closest("[data-pm-ask]") && t.value) {
      var ask = t.closest("[data-pm-ask]"); if (pm.step) pm.step(t.value);
      ask.textContent = "Thank you."; ask.tabIndex = -1; ask.focus();
    }
    if (t.hasAttribute("data-pm-open")) { var g = d.getElementById(t.getAttribute("data-pm-open")); if (g && !g.open) g.showModal(); }
    if (t.hasAttribute("data-pm-close")) { var o = t.closest("dialog"); if (o) o.close(t.value || ""); }
    if (t.hasAttribute("data-pm-copy")) copy(t);
  });
  function copy(btn) {
    var text = btn.getAttribute("data-pm-copy"), old = btn.textContent;
    function done(ok) {
      if (ok && btn.getAttribute("data-pm-done")) { var say = d.getElementById(btn.getAttribute("data-pm-done")); if (say) say.hidden = false; }
      if (btn.hasAttribute("data-pm-was")) return;
      btn.setAttribute("data-pm-was", ""); if (btn.classList.contains("pm-btn")) btn.style.minWidth = btn.offsetWidth + "px"; btn.textContent = ok ? "Copied" : "Copy it by hand";
      setTimeout(function () { btn.textContent = old; btn.style.minWidth = ""; btn.removeAttribute("data-pm-was"); }, 2500);
    }
    /* A frame (Bullhorn tab) may refuse the clipboard: select the text next to the button instead. */
    function manual() {
      var s = btn.previousElementSibling, r = d.createRange();
      if (s) { r.selectNodeContents(s); getSelection().removeAllRanges(); getSelection().addRange(r); }
      var ok = false; try { ok = !!s && d.execCommand("copy"); } catch (x) { /* not allowed */ }
      done(ok);
    }
    if (navigator.clipboard) navigator.clipboard.writeText(text).then(function () { done(true); }, manual); else manual();
  }

  /* ---- Timer: pm.timer(el, 60, {low: 10, tick: fn, end: fn}) returns {stop, left}. Correct in a background tab too. ---- */
  pm.timer = function (el, seconds, o) {
    o = o || {};
    var end = Date.now() + seconds * 1000, low = o.low == null ? 10 : o.low, said = false, id;
    var live = make("span", "pm-sr-only"); live.setAttribute("aria-live", "assertive");
    el.setAttribute("role", "timer"); el.classList.remove("is-low"); el.after(live);
    function left() { return Math.max(0, Math.ceil((end - Date.now()) / 1000)); }
    function show() {
      var s = left();
      el.textContent = Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
      if (s <= low && !said) { said = true; el.classList.add("is-low"); live.textContent = s + " seconds left"; }
      if (o.tick) o.tick(s);
      if (!s) { stop(); if (o.end) o.end(); }
    }
    function stop() { clearInterval(id); live.remove(); }
    id = setInterval(show, 250); show();
    return { stop: stop, left: left };
  };

  /* ---- pm.scan(root): wires forms, drop boxes and tables. Call it again after adding HTML with a script. ---- */
  pm.scan = function (root) {
    all("form[data-pm-form]", root).forEach(function (f) {
      f.noValidate = true;
      if (f.pmOn) return;
      f.pmOn = true;
      if (sent(f)) return;   /* on the way to "already done": keep nothing */
      var got = f.hasAttribute("data-pm-keep") && restore(f);
      if (f.hasAttribute("data-pm-steps")) { steps(f); f.pmSteps.start(got); }
    });
    consent(root); all("a[data-pm-help]", root).forEach(desk);
    /* Phone: the menu shows the open page, and fades at the side where there is more. */
    all(".pm-nav__links", root).forEach(function (u) {
      var on = u.querySelector("[aria-current]");
      function edge() { var x = Math.abs(u.scrollLeft); u.classList.toggle("is-more-before", x > 4); u.classList.toggle("is-more-after", x + u.clientWidth < u.scrollWidth - 4); }
      function show() {
        if (on) { var a = on.getBoundingClientRect(), b = u.getBoundingClientRect(); u.scrollLeft += a.left - b.left - (b.width - a.width) / 2; }
        edge();
      }
      if (u.pmAt !== on) { u.pmAt = on; show(); }
      if (u.pmMenu) return; u.pmMenu = true; edge();
      u.addEventListener("scroll", edge, { passive: true }); window.addEventListener("resize", edge); window.addEventListener("load", show);
    });
    all("[data-pm-forget]", root).forEach(function (x) {
      var k = x.getAttribute("data-pm-forget"); pm.forget(k);
      try { sessionStorage.setItem("pm-sent:" + k, "1"); } catch (y) { /* no storage */ }
    });
    /* The start page says "Continue" to somebody who is in the middle. */
    all("[data-pm-kept]", root).forEach(function (x) {
      if (store(function (s) { return s.getItem(PRE + x.getAttribute("data-pm-kept")); })) x.textContent = x.getAttribute("data-pm-kept-text");
    });
    all("table.pm-table--stack", root).forEach(function (t) {
      var heads = all("thead th", t).map(function (h) { return h.getAttribute("data-label") || h.querySelector(".pm-sr-only") ? h.getAttribute("data-label") : h.textContent.replace(/[\u2191\u2193\u2195]/g, "").replace(/\s+/g, " ").trim(); });
      all("tbody tr", t).forEach(function (r) {
        Array.prototype.forEach.call(r.cells, function (c, i) {
          if (c.tagName === "TD" && !c.hasAttribute("data-label") && heads[i] && c.colSpan === 1) c.setAttribute("data-label", heads[i]);
        });
      });
    });
    all(".pm-table-wrap, .pm-scroll-x, .pm-typetext", root).forEach(function (w) {
      if (w.hasAttribute("tabindex")) return;
      var cap = w.querySelector("caption");
      w.tabIndex = 0; w.setAttribute("role", "region");
      if (!w.hasAttribute("aria-label") && !w.hasAttribute("aria-labelledby")) w.setAttribute("aria-label", (cap && cap.textContent.trim()) || "Scrollable content");
    });
    all("[data-pm-drop]", root).forEach(function (box) {
      var input = box.querySelector("input[type=file]"), max = +box.getAttribute("data-max-mb");
      if (!input || box.hasAttribute("data-pm-on")) return;
      box.setAttribute("data-pm-on", "");
      var list = make("ul", "pm-files"); list.setAttribute("aria-live", "polite"); box.after(list);
      ["dragenter", "dragover"].forEach(function (n) { box.addEventListener(n, function () { box.classList.add("is-over"); }); });
      ["dragleave", "drop"].forEach(function (n) { box.addEventListener(n, function () { box.classList.remove("is-over"); }); });
      function fresh() {
        list.textContent = ""; var big = "", types = (input.accept || "").toLowerCase().split(/\s*,\s*/).filter(Boolean);
        Array.prototype.forEach.call(input.files, function (f) {
          var mb = f.size / 1048576;
          if (max && mb > max) big = f.name + " is " + mb.toFixed(1) + " MB. The limit is " + max + " MB.";
          var ext = types.filter(function (t) { return t[0] === "."; });
          if (types.length && ext.length === types.length && !ext.some(function (t) { return f.name.toLowerCase().endsWith(t); })) big = f.name + " does not work here. Please choose one of these: " + ext.join(" ").replace(/\./g, "").toUpperCase().replace(/DOCX?( DOCX?)?/, "Word").replace(/ /g, ", ") + ".";
          if (max && mb > max || big) return;
          var li = list.appendChild(make("li", "", "Added: " + f.name + " (" + (mb < 0.1 ? Math.ceil(f.size / 1024) + " KB" : mb.toFixed(1) + " MB") + ") "));
          var no = li.appendChild(make("button", "pm-link", "Remove")); no.type = "button"; no.setAttribute("data-pm", "remove_file"); no.appendChild(make("span", "pm-sr-only", " " + f.name));
          no.addEventListener("click", function () { input.value = ""; input.dispatchEvent(new Event("change", { bubbles: true })); input.focus(); });
        });
        /* A file that does not work is not taken: say so now, not after Next. */
        if (big) { input.value = ""; list.textContent = ""; list.appendChild(make("li", "pm-error", big)).setAttribute("data-pm-msg", "file_refused"); list.scrollIntoView({ block: "center" }); }
      }
      input.addEventListener("change", fresh);
      if (input.files.length) fresh();   /* Firefox keeps the file over a reload */
    });
  };

  /* The question only shows where the usage tool runs, else nobody would read the answer. */
  window.addEventListener("load", function () { if (pm.usage) all("[data-pm-ask]").forEach(function (x) { x.hidden = false; }); });

  if (d.documentElement.hasAttribute("data-pm-frame") && window.self !== window.top) d.documentElement.classList.add("pm-in-frame");
  if (d.readyState === "loading") d.addEventListener("DOMContentLoaded", function () { pm.scan(); }); else pm.scan();
})();
