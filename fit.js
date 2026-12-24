/* "Can I work from home with what I have?": one question at a time. The answers stay in this page, nothing is sent or stored. */
(function () {
  "use strict";
  var d = document, id = function (x) { return d.getElementById(x); };
  var all = Array.prototype.slice.call(d.querySelectorAll("[data-question]")), needs = [], now = 0, since = 0;

  function show(n, focus) {
    /* Back, Forward or a reload can ask for a page whose questions have no answer any more. */
    for (var i = 0; i < n; i++) if (needs[i] === undefined) { n = i; break; }
    now = n; since = focus ? Date.now() : 0;
    var end = n === all.length;
    all.forEach(function (q, i) { q.hidden = i !== n; });
    id("intro").hidden = n > 0;
    id("back").hidden = n === 0;
    id("where").hidden = end;
    id("where").firstChild.textContent = "Question " + (n + 1) + " of " + all.length;
    id("where").lastChild.value = n + 1;
    id("result").hidden = id("actions").hidden = !end;
    if (end) result();
    if (focus) { var h = end ? id("result-title") : all[n].querySelector("h2"); h.tabIndex = -1; h.focus({ preventScroll: true }); scrollTo(0, 0); }
  }
  /* An answer that starts with "?" is something the person does not know. */
  function pick(unsure) { return needs.filter(function (x, i) { return x && (x.charAt(0) === "?") === unsure && needs.indexOf(x) === i; }).map(function (x) { return x.replace("?", ""); }); }
  function fill(where, list) {
    id(where).replaceChildren.apply(id(where), list.map(function (x) { var li = d.createElement("li"); li.textContent = x.charAt(0).toUpperCase() + x.slice(1); return li; }));
    id(where).hidden = id(where === "missing" ? "result-text" : "unsure-text").hidden = !list.length;
  }
  function result() {
    var list = pick(false), open = pick(true), none = !list.length && !open.length;
    fill("missing", list); fill("unsure", open);
    id("result-title").textContent = none ? "Good. You have what most jobs need." : list.length ? "Some things are missing." : "Almost. Something to find out first.";
    id("result-text").textContent = none ? "Next: open our computer check on that computer. It takes about 2 minutes." : "Most jobs from home also need:";
    if (none) id("result-text").hidden = false;
    id("winver").hidden = open.indexOf("the Windows version") < 0;
    id("wait").hidden = none;
    id("check").hidden = id("good").hidden = !none; id("copy-list").hidden = none;
    id("copied").replaceChildren();
  }
  /* The second half of a double click must not press what just appeared under the pointer. */
  id("main").addEventListener("click", function (e) {
    if (Date.now() - since < 500) { e.preventDefault(); e.stopPropagation(); }
  }, true);
  all.forEach(function (q, i) {
    q.addEventListener("click", function (e) {
      var b = e.target.closest("[data-need]");
      if (!b) return;
      q.querySelectorAll("[data-need]").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
      needs[i] = b.getAttribute("data-need");
      history.pushState({ n: i + 1 }, "");
      show(i + 1, true);
    });
  });
  id("back").addEventListener("click", function () { history.back(); });
  addEventListener("popstate", function (e) { show(e.state && e.state.n || 0, true); });
  id("again").addEventListener("click", function () {
    needs = []; d.querySelectorAll("[aria-pressed]").forEach(function (b) { b.setAttribute("aria-pressed", "false"); });
    history.pushState({ n: 0 }, ""); show(0, true);
  });
  function copy() {
    var list = pick(false), open = pick(true), says = d.createElement("p"), shown = d.createElement("p");
    var text = "Hi, I looked at what I have for a job from home. " + (list.length || open.length
      ? (list.length ? "I do not have:\n- " + list.join("\n- ") + "\n" : "") + (open.length ? "I am not sure about:\n- " + open.join("\n- ") + "\n" : "") + (list.length ? "Is that a problem for the job?" : "I have the other things.")
      : "I have a Windows 11 computer, an internet cable, a USB headset, a webcam, a quiet room and a second screen.");
    shown.className = "app-message pm-pre"; shown.textContent = text;
    function done(ok) {
      says.textContent = ok ? "Copied. Paste it into a text or email to your recruiter." : "Copying did not work. Press and hold the text below to copy it.";
      id("copied").replaceChildren(says, shown); id("copied").scrollIntoView({ block: "center" });
    }
    if (navigator.clipboard) navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(false); }); else done(false);
  }
  id("copy-list").addEventListener("click", copy);
  id("copy-good").addEventListener("click", copy);
  history.replaceState({ n: 0 }, "");
  show(0);
})();
