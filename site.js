/* Computer Diagnostic page: shows the start that fits the device. Loaded in the head, so nothing jumps. Stores nothing. */
(function () {
  "use strict";
  var d = document, root = d.documentElement, ua = navigator.userAgent || "", hints = navigator.userAgentData || {};

  function device() {
    /* An iPad calls itself a Mac, but a Mac has no touch screen. */
    if (hints.mobile || /Android|iPhone|iPad|iPod|Mobile/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return "mobile";
    if (hints.platform === "Windows" || /Windows/.test(ua)) return "windows";
    if (/CrOS/.test(ua)) return "chromebook";
    if (/Macintosh/.test(ua)) return "mac";
    return "other";
  }
  var is = device(), start = { mobile: "mobile", windows: "windows" }[is] || "computer";
  root.setAttribute("data-start", start);
  root.setAttribute("data-device", is);
  /* The browser check needs what only Chrome, Edge and their relatives have. */
  root.setAttribute("data-browser-check", navigator.userAgentData && navigator.userAgentData.getHighEntropyValues ? "ok" : "other");
  root.setAttribute("data-browser", /Edg\//.test(ua) ? "edge" : /Chrome\//.test(ua) ? "chrome" : "other");

  d.addEventListener("DOMContentLoaded", function () {
    var one = function (s) { return d.querySelector(s); };

    if (is === "mac" || is === "chromebook") one("#which-computer").textContent = is === "mac" ? "This is a Mac." : "This is a Chromebook.";
    if (is !== "windows") one('section[data-for="' + start + '"]').setAttribute("data-pm-step", "on_" + is);

    var names = { mac: "This is a Mac.", chromebook: "This is a Chromebook.", mobile: "This is a phone or tablet." };
    if (names[is]) one("#not-here").textContent = names[is];
    one("#back").href = "#start-" + start;

    /* A link to a place in a closed fold-out opens it. A link to the Windows part shows it, the browser's Back button goes back. */
    function openPlace() {
      var place = location.hash.length > 1 && d.getElementById(location.hash.slice(1));
      if (!place) return root.setAttribute("data-start", start);
      var part = place.closest("[data-for]");
      if (part) root.setAttribute("data-start", part.getAttribute("data-for"));
      if (place.tagName === "DETAILS") place.open = true;
      place.scrollIntoView();
      if (place.tagName === "H1") { place.tabIndex = -1; place.focus({ preventScroll: true }); scrollTo(0, 0); }
    }
    addEventListener("hashchange", openPlace);
    d.addEventListener("click", function (e) {
      var a = e.target.closest && e.target.closest('a[href^="#"]');
      if (a && a.getAttribute("href") === location.hash) openPlace();
    });
    openPlace();

    /* A phone can send the link with its own share window. Everything else copies it. */
    var send = one("#send-link");
    if (navigator.share) send.textContent = "Send the link to myself";
    d.querySelectorAll("[data-copy]").forEach(function (b) {
      var url = b.getAttribute("data-copy"), says = b.nextElementSibling;
      function copy() {
        function failed() { says.textContent = "Copying did not work. Please type the address below."; }
        if (!navigator.clipboard) return failed();
        navigator.clipboard.writeText(url).then(function () { says.textContent = b.getAttribute("data-done"); }, failed);
      }
      b.addEventListener("click", function () {
        if (b !== send || !navigator.share) return copy();
        navigator.share({ title: "Paramount computer check", text: "Open this on my computer", url: url }).catch(function (e) { if (e.name !== "AbortError") copy(); });
      });
    });

    one("#download-app").addEventListener("click", function () {
      one("#download-started").innerHTML = '<div class="app-note">' + (navigator.onLine === false
        ? "<p><strong>You are offline.</strong> Connect to the internet, then press the button again.</p>"
        : '<p><strong>Your download should start now.</strong> With slow internet it can take a few minutes. Then do step 1.</p><p>Nothing in your Downloads folder? Press the button again.</p><p><a href="#blocked" data-pm="see_blocked">The browser blocks it</a></p>') + "</div>";
      if (window.pm && window.pm.step) window.pm.step("download");
    });
  });
})();
