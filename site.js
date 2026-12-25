/* Computer Diagnostic page: shows the start that fits the device. Loaded in the head, so nothing jumps. Stores nothing. */
(function () {
  "use strict";
  var d = document, root = d.documentElement, ua = navigator.userAgent || "", hints = navigator.userAgentData || {};

  function device() {
    /* An iPad calls itself a Mac, but a Mac has no touch screen. */
    if (hints.mobile || /Android|iPhone|iPad|iPod|Mobile/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return "mobile";
    if (hints.platform === "Windows" || /Windows/.test(ua)) return "windows";
    if (/CrOS/.test(ua)) return "chromebook";
    /* A phone that asks for the "desktop site" says Linux. */
    if (/Linux/.test(ua) && matchMedia("(pointer: coarse)").matches) return "mobile";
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
    if (!one("#start-windows")) return; /* an older copy of the page */

    if (is === "mac" || is === "chromebook") one("#which-computer").textContent = is === "mac" ? "This is a Mac." : "This is a Chromebook.";
    if (is !== "windows") one('section[data-for="' + start + '"]').setAttribute("data-pm-step", "on_" + is);

    var names = { mac: "This is a Mac. Open this page on the Windows computer and press Download for Windows.", chromebook: "This is a Chromebook. Open this page on the Windows computer and press Download for Windows." };
    if (names[is]) one("#not-here").textContent = names[is];
    if (is !== "windows") one("#download-app").classList.add("pm-btn--secondary");
    one("#back").href = "#start-" + start;

    /* A link to a place in a closed fold-out opens it. A link to the Windows part shows it, the browser's Back button goes back. */
    function openPlace() {
      var place = location.hash.length > 1 && d.getElementById(location.hash.slice(1));
      if (!place) return root.setAttribute("data-start", start);
      if (place.closest("[data-for]")) root.setAttribute("data-start", place.closest('[data-for="windows"]') ? "windows" : start);
      var fold = place.closest("details");
      if (fold) { fold.open = true; place = fold; }
      place.scrollIntoView();
      if (place.tagName === "H1") { place.tabIndex = -1; place.focus({ preventScroll: true }); scrollTo(0, 0); }
    }
    addEventListener("hashchange", openPlace);
    d.addEventListener("click", function (e) {
      var a = e.target.closest && e.target.closest('a[href^="#"]');
      if (a && a.getAttribute("href") === location.hash) openPlace();
    });
    openPlace();

    /* A phone sends the link with its own share window. Without one the button opens the mail app. */
    one("#send-link").addEventListener("click", function (e) {
      if (!navigator.share) return;
      e.preventDefault();
      navigator.share({ title: "Paramount computer check", text: "Open this on your computer", url: "https://hireparamount.github.io/check" }).catch(function (x) { if (x.name !== "AbortError") location.href = one("#send-link").href; });
    });
    d.querySelectorAll("[data-copy]").forEach(function (b) {
      var says = (b.closest("p") || b).nextElementSibling;
      function failed() { says.textContent = "Copying did not work. Please type the address below."; }
      b.addEventListener("click", function () {
        if (!navigator.clipboard) return failed();
        navigator.clipboard.writeText(b.getAttribute("data-copy")).then(function () { says.textContent = b.getAttribute("data-done"); }, failed);
      });
    });

    one("#download-app").addEventListener("click", function () {
      one("#download-started").innerHTML = '<div class="app-note" data-pm-msg="' + (navigator.onLine === false ? "offline" : "download_started") + '">' + (navigator.onLine === false
        ? "<p><strong>You are offline.</strong> Connect to the internet, then press the button again.</p>"
        : '<p><strong>Your download should start now.</strong> With slow internet it can take a few minutes. Then do step 1.</p><p>Nothing in your Downloads folder? Press the button again.</p><p><a href="#blocked" data-pm="see_blocked">The browser blocks it</a></p>') + "</div>";
      if (window.pm && window.pm.step) window.pm.step("download");
    });
  });
})();
