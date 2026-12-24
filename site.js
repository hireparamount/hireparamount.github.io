/* Computer Diagnostic page: shows the right advice when the visitor is not on Windows. Sends and stores nothing. */
(function () {
  "use strict";
  var ua = navigator.userAgent || "", hints = navigator.userAgentData || {};

  function device() {
    /* An iPad calls itself a Mac, but a Mac has no touch screen. */
    if (hints.mobile || /Android|iPhone|iPad|iPod|Mobile/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return "mobile";
    if (hints.platform === "Windows" || /Windows/.test(ua)) return "windows";
    if (/CrOS/.test(ua)) return "chromebook";
    if (/Macintosh/.test(ua)) return "mac";
    return "other";
  }

  var note = document.querySelector('[data-device="' + device() + '"]');
  if (note) {
    note.hidden = false;
    document.getElementById("download-app").classList.add("pm-btn--secondary");
  }

})();
