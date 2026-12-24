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
  function missing() { return needs.filter(function (x, i) { return x && needs.indexOf(x) === i; }); }
  function result() {
    var list = missing(), none = !list.length;
    id("result-title").textContent = none ? "Good. You have what most jobs need." : "Some things are missing.";
    id("result-text").textContent = none ? "Next: open our computer check on that computer. It takes about 2 minutes." : "Most jobs from home also need:";
    id("missing").replaceChildren.apply(id("missing"), list.map(function (x) { var li = d.createElement("li"); li.textContent = x.charAt(0).toUpperCase() + x.slice(1); return li; }));
    id("missing").hidden = id("wait").hidden = none;
    id("check").hidden = id("good").hidden = !none; id("copy-list").hidden = none;
    id("copied").replaceChildren();
  }
  all.forEach(function (q, i) {
    q.addEventListener("click", function (e) {
      var b = e.target.closest("[data-need]");
      if (!b || Date.now() - since < 500) return; /* the second half of a double click */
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
    var list = missing(), says = d.createElement("p"), shown = d.createElement("p");
    var text = "Hi, I looked at what I have for a job from home. " + (list.length ? "I do not have:\n- " + list.join("\n- ") + "\nIs that a problem for the job?"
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
