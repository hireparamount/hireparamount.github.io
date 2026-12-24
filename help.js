/* Help pages for candidates: real/, stuck/, call/. Nothing is sent or stored. */
(function () {
  "use strict";
  var d = document, ua = navigator.userAgent || "", hints = navigator.userAgentData || {};
  var phone = hints.mobile || /Android|iPhone|iPad|iPod|Mobile/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);

  /* A link to a place in a closed fold-out opens it. */
  function openPlace() {
    var place = location.hash.length > 1 && d.getElementById(location.hash.slice(1)), fold = place && place.closest("details");
    if (fold) { fold.open = true; fold.scrollIntoView(); }
  }
  addEventListener("hashchange", openPlace);

  /* The call page opens the steps for this device and closes the other ones. */
  var other = d.getElementById(phone ? "computer" : "phone");
  if (other) {
    other.closest("details").open = false;
    if (phone) other.closest("details").before(d.getElementById("phone").closest("details"));
  }
  openPlace();

  /* "Stuck?" writes a message with what happened, the time and the device. */
  var button = d.getElementById("copy-message"), box = d.getElementById("message");
  if (!button) return;
  button.hidden = d.getElementById("still").hidden = false;
  function device() {
    var what = phone ? (/iPhone/.test(ua) ? "iPhone" : /Android/.test(ua) ? "Android phone or tablet" : "phone or tablet")
      : /Windows/.test(ua) ? "Windows computer" : /CrOS/.test(ua) ? "Chromebook" : /Macintosh/.test(ua) ? "Mac" : "computer";
    var app = /Edg/.test(ua) ? "Edge" : /Firefox/.test(ua) ? "Firefox" : /Chrome|CriOS/.test(ua) ? "Chrome" : /Safari/.test(ua) ? "Safari" : "";
    return what + (app ? ", " + app : "");
  }
  /* Another topic: the old message is not true any more. A topic that was read and closed again still counts. */
  var last = null;
  d.querySelectorAll("#topics summary").forEach(function (s) { s.addEventListener("click", function () { last = s.querySelector("h2"); box.replaceChildren(); }); });
  button.addEventListener("click", function () {
    var open = d.querySelector("#topics details[open] h2") || last, topic = open ? open.textContent : "Something else";
    var when = new Date().toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
    var text = "Hi, I am stuck and need your help.\nWhat happened: " + (topic === "Something else" ? "" : topic) + (/find my link/.test(topic) ? ". Please send it to me again." : "") + "\nWhich step or test: \nWhen: " + when + "\nI am writing from: " + device() + (/another email/.test(topic) ? "\nI used this email: \nI applied with this email: " : "\nMy email: ") + "\nMy name: ";
    var says = d.createElement("p"), shown = d.createElement("p");
    shown.className = "app-message pm-pre"; shown.textContent = text;
    function show(ok) {
      says.textContent = ok ? "Copied. Paste it into a text or email to your recruiter. Then fill in the empty lines." : "Copying did not work. Press and hold the text below to copy it.";
      box.replaceChildren(says, shown);
      box.scrollIntoView({ block: "center" });
    }
    if (navigator.clipboard) navigator.clipboard.writeText(text).then(function () { show(true); }, function () { show(false); }); else show(false);
  });
})();
