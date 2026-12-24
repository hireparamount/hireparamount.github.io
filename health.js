/* Status page: asks every tool in the list for an answer. Reads nothing back from another site, the browser does not allow it. */
(function () {
  "use strict";
  var button = document.getElementById("check-all"), summary = document.getElementById("summary");
  var rows = Array.prototype.slice.call(document.querySelectorAll("[data-check]"));

  function show(row, text, kind) {
    var badge = row.querySelector("[data-state]");
    badge.textContent = text;
    badge.className = "pm-badge" + (kind ? " pm-badge--" + kind : "");
  }

  async function ask(row) {
    var url = row.getAttribute("data-check"), own = url.charAt(0) === "/";
    var stop = new AbortController(), timer = setTimeout(function () { stop.abort(); }, 40000);
    try {
      var answer = await fetch(url, { method: row.getAttribute("data-method") || "GET", mode: own ? "same-origin" : "no-cors", cache: "no-store", credentials: "omit", signal: stop.signal });
      return !own || answer.ok;
    } catch (error) {
      return false;
    } finally {
      clearTimeout(timer);
    }
  }

  /* Three tries with a pause: a sleeping tool or a short break in the Wi-Fi is not "down". */
  async function check(row) {
    show(row, "Checking");
    var ok = await ask(row);
    for (var n = 0; n < 2 && !ok; n++) {
      show(row, "Trying again", "warning");
      await new Promise(function (go) { setTimeout(go, 4000); });
      ok = await ask(row);
    }
    show(row, ok ? "Answers" : "No answer", ok ? "success" : "danger");
    return ok;
  }

  async function checkAll() {
    window.pm.busy(button, true);
    summary.textContent = "Checking " + rows.length + " tools...";
    var good = await Promise.all(rows.map(check));
    var bad = rows.filter(function (row, i) { return !good[i]; }).map(function (row) { return row.querySelector("h3").textContent; });
    summary.textContent = !bad.length ? "All " + rows.length + " tools in this list answer." : bad.length === rows.length ? "Nothing answers. Is your own internet on?" : "No answer from: " + bad.join(", ") + ". The others answer.";
    window.pm.busy(button, false);
  }

  button.addEventListener("click", function () { if (button.getAttribute("aria-busy") !== "true") checkAll(); });
  checkAll();
})();
