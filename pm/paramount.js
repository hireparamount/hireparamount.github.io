/* Paramount design system v1.1.0 (2026-12-24)
 * Optional helpers for paramount.css. A copy: do not edit it in an app.
 *   <script src="paramount.js" defer></script>     no inline script needed, sends nothing, stores nothing
 * In the HTML:  form[data-pm-form]  [data-pm-open=ID]  [data-pm-close]  [data-pm-copy=TEXT]  [data-pm-drop]  html[data-pm-frame]
 * From a script: pm.toast  pm.errors  pm.clearErrors  pm.busy  pm.timer  pm.scan
 */
(function () {
  "use strict";
  var d = document, pm = (window.pm = window.pm || {});
  pm.version = "1.1.0";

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
    if (on) btn.setAttribute("aria-busy", "true"); else btn.removeAttribute("aria-busy");
  };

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
  /* pm.errors(form, [{id: "email", text: "Enter your email address"}, {text: "Not tied to one field"}]) */
  pm.errors = function (form, list) {
    pm.clearErrors(form);
    if (!list.length) return;
    var box = form.querySelector(".pm-errors");
    if (!box) { box = make("div", "pm-errors"); form.insertBefore(box, form.firstChild); }
    box.hidden = false; box.tabIndex = -1; box.setAttribute("role", "alert");
    box.textContent = "";
    box.appendChild(make("h2", "pm-errors__title", list.length > 1 ? "Please fix " + list.length + " things" : "Please fix this"));
    var ul = box.appendChild(make("ul"));
    list.forEach(function (e, i) {
      var li = ul.appendChild(make("li")), c = e.id && first(control(form, e.id));
      if (!c) { li.textContent = e.text; return; }
      if (!c.id) c.id = "pm-f" + i + "-" + (c.name || "x");
      var a = li.appendChild(make("a", "", e.text));
      a.href = "#" + c.id;
      a.addEventListener("click", function (ev) { ev.preventDefault(); c.focus(); c.scrollIntoView({ block: "center" }); });
      var h = holder(c), group = c.type === "radio" || h.matches(".pm-fieldset"), msg = make("p", "pm-error", e.text);
      msg.id = c.id + "-error"; msg.setAttribute("data-pm-auto", "");
      if (group) {
        h.classList.add("is-invalid"); describe(h, msg.id, true);
        var lg = h.querySelector("legend"); h.insertBefore(msg, lg ? lg.nextSibling : h.firstChild);
      } else {
        c.setAttribute("aria-invalid", "true"); describe(c, msg.id, true);
        var at = c; while (at.parentNode !== h) at = at.parentNode;
        h.insertBefore(msg, at);
      }
    });
    box.focus();
    box.scrollIntoView({ block: "nearest" });
  };

  function labelOf(c) {
    var h = c.type === "radio" && c.closest("fieldset");
    var l = h ? h.querySelector("legend") : c.labels && c.labels[0];
    if (!l) return c.getAttribute("aria-label") || c.name;
    l = l.cloneNode(true);
    all(".pm-optional, .pm-required, input, select, textarea", l).forEach(function (x) { x.remove(); });
    return l.textContent.replace(/\s+/g, " ").replace(/[\s:*?]+$/, "").trim();
  }
  /* Own words: data-error="..." on the field. Same value twice: data-pm-match="email". */
  function problem(c) {
    var v = c.validity, own = c.getAttribute("data-error"), other = c.getAttribute("data-pm-match");
    if (v.valid) {
      other = other && d.getElementById(other);
      if (other && other.value.trim().toLowerCase() !== c.value.trim().toLowerCase()) return own || "The two entries do not match. Check for a typing mistake.";
      return "";
    }
    if (own) return own;
    if (v.valueMissing) return (c.type === "checkbox" ? "Tick: " : c.type === "radio" || c.tagName === "SELECT" ? "Choose an answer: " : c.type === "file" ? "Choose a file: " : "Fill in: ") + labelOf(c);
    if (v.typeMismatch && c.type === "email") return "Enter an email address like name@example.com";
    return labelOf(c) + ": " + c.validationMessage;
  }
  pm.check = function (form) {
    var seen = {}, list = [];
    Array.prototype.forEach.call(form.elements, function (c) {
      if (!c.willValidate || (c.type === "radio" && seen[c.name])) return;
      if (c.type === "radio") seen[c.name] = 1;
      var text = problem(c);
      if (!text) return;
      if (!c.id) c.id = "pm-" + (c.name || "field") + "-" + list.length;
      list.push({ id: c.id, text: text });
    });
    return list;
  };
  /* Capture: runs before the app's own submit handler. A form with a problem never reaches it. */
  d.addEventListener("submit", function (e) {
    var f = e.target, b = e.submitter;
    if (!f.matches || !f.matches("form[data-pm-form]")) return;
    if (b && b.getAttribute("aria-busy") === "true") { e.preventDefault(); e.stopImmediatePropagation(); return; }
    if (b && b.formNoValidate) return;
    var list = pm.check(f);
    if (list.length) { e.preventDefault(); e.stopImmediatePropagation(); pm.errors(f, list); } else pm.clearErrors(f);
  }, true);
  /* Bubble: a normal send (not a fetch) keeps the button busy until the next page. */
  window.addEventListener("submit", function (e) {
    if (e.target.matches && e.target.matches("form[data-pm-form]") && !e.defaultPrevented) pm.busy(e.submitter, true);
  });
  window.addEventListener("pageshow", function (e) { if (e.persisted) all('.pm-btn[aria-busy="true"]').forEach(function (b) { pm.busy(b, false); }); });

  /* ---- Clicks: open and close a <dialog>, copy a text. ---- */
  d.addEventListener("click", function (e) {
    var t = e.target.closest && e.target.closest("[data-pm-open], [data-pm-close], [data-pm-copy]");
    if (!t) return;
    if (t.hasAttribute("data-pm-open")) { var g = d.getElementById(t.getAttribute("data-pm-open")); if (g && !g.open) g.showModal(); }
    if (t.hasAttribute("data-pm-close")) { var o = t.closest("dialog"); if (o) o.close(t.value || ""); }
    if (t.hasAttribute("data-pm-copy")) copy(t);
  });
  function copy(btn) {
    var text = btn.getAttribute("data-pm-copy"), old = btn.textContent;
    function done(ok) {
      if (btn.hasAttribute("data-pm-was")) return;
      btn.setAttribute("data-pm-was", ""); btn.textContent = ok ? "Copied" : "Press Ctrl+C";
      setTimeout(function () { btn.textContent = old; btn.removeAttribute("data-pm-was"); }, 1800);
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
    all("form[data-pm-form]", root).forEach(function (f) { f.noValidate = true; });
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
      input.addEventListener("change", function () {
        list.textContent = ""; var big = "";
        Array.prototype.forEach.call(input.files, function (f) {
          var mb = f.size / 1048576;
          if (max && mb > max) big = f.name + " is " + mb.toFixed(1) + " MB. The limit is " + max + " MB.";
          list.appendChild(make("li", "", f.name + " (" + (mb < 0.1 ? Math.ceil(f.size / 1024) + " KB" : mb.toFixed(1) + " MB") + ")"));
        });
        input.setCustomValidity(big);
        if (big) list.appendChild(make("li", "pm-error", big));
      });
    });
  };

  if (d.documentElement.hasAttribute("data-pm-frame") && window.self !== window.top) d.documentElement.classList.add("pm-in-frame");
  if (d.readyState === "loading") d.addEventListener("DOMContentLoaded", function () { pm.scan(); }); else pm.scan();
})();
