/* Messages to candidates: puts the words together and copies them. Sends nothing, keeps only the recruiter's own name in this browser.
   A new step is one more entry in STEPS. */
(function () {
  "use strict";
  var d = document, id = function (x) { return d.getElementById(x); };
  var SITE = "https://hireparamount.github.io/", TESTS = "https://assessment.hireparamount.com/";
  var EMAIL = "Use the email you applied with.", COMPUTER = "Open this on a computer, not on your phone:", DONE = "Keep going until the page says that you are done.";
  var STEPS = [
    { name: "Computer check", what: "a 2-minute computer check", where: "Open this on your Windows computer, not on your phone:", link: SITE + "check", how: ["Download the app and open it. " + EMAIL, "Keep the app open until you see \"Sent\"."], have: "the result of your computer check" },
    { name: "Speed test", what: "a 1-minute internet speed test", where: "Open this on your computer at home, not on your phone:", link: "https://speedtest.hireparamount.com/", email: true, how: [EMAIL + " You do not need a password.", DONE], have: "the result of your speed test" },
    { name: "Computer skills test", what: "a computer skills test with 25 questions", where: COMPUTER, link: TESTS + "computerAssessment/", email: true, how: [EMAIL, DONE], have: "the result of your computer skills test" },
    { name: "Typing test", what: "a typing test", where: COMPUTER, link: TESTS + "typingAssessment/", email: true, how: [EMAIL, DONE], have: "the result of your typing test" },
    { name: "Insurance quiz", what: "a quiz about health insurance words", where: COMPUTER, link: TESTS + "comprehensionAssessment/", email: true, how: [EMAIL, DONE], have: "the result of your insurance quiz" },
    { name: "Sales quiz", what: "a quiz about sales and customer service", where: COMPUTER, link: TESTS + "salesAssessment/", email: true, how: [EMAIL, DONE], have: "the result of your sales quiz" },
    { name: "Candidate profile", what: "a few questions about you and the work you want", where: "You can do it on your phone:", link: "https://survey.hireparamount.com/", email: true, how: [EMAIL, DONE], have: "your answers", many: true },
    { name: "Licensed agent questions", what: "a few questions about your insurance license", where: "Please open this page:", link: "https://apply.hireparamount.com/", how: ["Answer the questions. " + DONE], have: "your answers", many: true },
    { name: "Video interview", what: "a video interview that you record when it suits you", where: "Find a quiet place. You need a camera and a microphone:", link: "", ask: "Each interview has its own link. Sign in to the video interview tool with your work account (or its own password), press View Details (or View) at the interview, then Copy at \"Candidate Link\".", bare: /^(?!.*(\/candidate\/[\w-]+|\/candidate_login\?(.*&)?instance_id=[\w-]+)).*videointerview\.hireparamount\.com/i, email: true, how: [EMAIL, "Keep the page open until it says that you are done."], have: "your video interview" },
    { name: "Solix hub", what: "a short survey, two quizzes, an internet check and a video interview", where: "You find all steps here:", link: "https://solix.hireparamount.com/", email: true, subject: "your steps", how: [EMAIL + " You do not need a password.", "You can stop and come back with the same link."], have: "the results of your steps", many: true },
    { name: "License hub", what: "3 tests, about 45 minutes in all", where: "Please use the computer you will work with:", link: TESTS + "hub_licenseAssessment/", email: "Use the email you gave us.", subject: "your tests", how: ["Use the email you gave us. You do not need a password.", "You can stop after any test and come back with the same link."], have: "the results of your tests", many: true },
    { name: "Call with your recruiter", what: "a call with me", where: "Please pick a time:", link: "", ask: "Your own booking link from Calendly.", how: ["After you book, you get an email with the link to join.", "This page shows how to join: " + SITE + "call"], have: "" }
  ];
  var result = false;
  STEPS.forEach(function (s, i) { var o = d.createElement("option"); o.value = i; o.textContent = s.name; id("step").append(o); });
  /* The step stands in the address, so that a reload does not show the text of another step. */
  function slug(i) { return STEPS[i].name.toLowerCase().replace(/ /g, "-"); }
  function fromAddress() {
    var at = location.hash.slice(1), i = STEPS.findIndex(function (s, n) { return at === slug(n) || at === slug(n) + "-done"; });
    if (i >= 0) { id("step").value = i; choose(/-done$/.test(at)); }
  }
  function toAddress() { history.replaceState(null, "", "#" + slug(+id("step").value) + (result ? "-done" : "")); }
  function choose(done) {
    result = done;
    d.querySelectorAll(".pm-chip").forEach(function (x) { x.setAttribute("aria-pressed", String((x.value === "result") === done)); });
  }
  try { id("me").value = localStorage.getItem("recruiter-name") || ""; } catch (x) { /* storage is off */ }

  /* Shows a message and marks the [gaps] that are still open. */
  function put(where, text) {
    id(where).replaceChildren.apply(id(where), text.split(/(\[[^\]]+\])/).filter(Boolean).map(function (part) {
      if (part.charAt(0) !== "[") return part;
      var gap = d.createElement("mark"); gap.textContent = part; return gap;
    }));
  }
  function build() {
    var s = STEPS[+id("step").value], call = !s.have, typed = function (x, gap) { return id(x).value.trim() || gap; };
    id("link-field").hidden = !s.ask || result; id("link-help").textContent = s.ask || ""; id("get-link").hidden = !s.bare;
    /* Only the address with /candidate/ knows the interview. With every other page of that tool a candidate gets stuck. */
    var bare = !!s.bare && s.bare.test(id("link").value.trim());
    id("link-error").hidden = !bare; id("link").setAttribute("aria-invalid", String(bare));
    d.querySelector('[value="result"]').textContent = call ? "Your call is booked" : "We have your result";
    var hi = "Hi " + typed("who", "[first name]") + ",", me = typed("me", "[your name]"), job = typed("job", "[job]").replace(/ job$/i, "");
    var link = s.link || (bare ? "[link]" : typed("link", "[link]")), it = s.many ? "them" : "it", end = "\n\nQuestions? Just answer this email.\n\n" + me + "\nParamount Staffing";
    var text, mail, subject;
    if (!result) {
      text = hi + " this is " + me + " from Paramount Staffing about the " + job + " job. Next step: " + s.what + ". " + s.where + " " + link + (s.email ? " " + (s.email === true ? EMAIL : s.email) : "") + " Check that it is us: " + SITE + "real Questions? Just reply.";
      subject = "Next step for the " + job + " job: " + (call ? "our call" : s.subject || (s.many ? "your answers" : s.name.toLowerCase()));
      mail = hi + "\n\nThis is " + me + " from Paramount Staffing. I am writing about the " + job + " job.\n\nThe next step is " + s.what + ".\n\n1. " + s.where + "\n" + link +
        s.how.map(function (x, i) { return "\n\n" + (i + 2) + ". " + x; }).join("") + "\n\nStuck? This page helps: " + SITE + "stuck\nIs this really from us? Check here: " + SITE + "real" + end;
    } else if (call) {
      text = hi + " this is " + me + " from Paramount Staffing. Your call with me is booked, thank you. The link to join is in the email that confirms it. How to join: " + SITE + "call Another time? Just reply.";
      subject = "Our call about the " + job + " job";
      mail = hi + "\n\nYour call with me about the " + job + " job is booked. Thank you.\n\nThe link to join is in the email that confirms your call.\nThis page shows how to join: " + SITE + "call\n\nDo you need another time? Just tell me." + end;
    } else {
      text = hi + " this is " + me + " from Paramount Staffing. We have " + s.have + ", thank you. You do not need to send " + it + " again. Next, we look at " + it + " together with your application. Questions? Just reply.";
      subject = "We have " + s.have;
      mail = hi + "\n\nThank you. We have " + s.have + ". You do not need to send " + it + " again.\n\nWhat happens next: we look at " + it + " together with your application for the " + job + " job." + end;
    }
    put("text", text); put("subject", subject); put("mail", mail);
    /* A letter outside the old phone alphabet makes every text hold less. */
    var plain = /^[\n -_a-z{|}~@£$¥èéùìòÇØøÅåÆæßÉÄÖÑÜäöñüà¡¿§]*$/.test(text), one = plain ? 160 : 70;
    var parts = text.length <= one ? 1 : Math.ceil(text.length / (plain ? 153 : 67));
    id("parts").textContent = text.length + " letters. It goes out as " + parts + (parts === 1 ? " text." : " texts.");
  }
  ["step", "who", "job", "me", "link"].forEach(function (x) { id(x).addEventListener("input", build); });
  id("step").addEventListener("change", function () { id("link").value = ""; toAddress(); build(); });
  id("me").addEventListener("change", function () { try { localStorage.setItem("recruiter-name", id("me").value.trim()); } catch (x) { /* storage is off */ } });
  d.querySelectorAll(".pm-chip").forEach(function (b) {
    b.addEventListener("click", function () {
      choose(b.value === "result"); toAddress();
      build();
    });
  });
  d.querySelectorAll("[data-from]").forEach(function (b) {
    var was = b.textContent, wait;
    b.addEventListener("click", function () {
      var from = id(b.getAttribute("data-from")), gaps = from.querySelectorAll("mark").length;
      function say(t) { b.textContent = id("said").textContent = t; clearTimeout(wait); wait = setTimeout(function () { b.textContent = was; }, 3500); }
      function failed() { say("Select the text and press Ctrl+C"); }
      if (!navigator.clipboard) return failed();
      navigator.clipboard.writeText(from.textContent).then(function () { say(gaps ? "Copied. The words in [ ] are missing." : "Copied"); }, failed);
    });
  });
  fromAddress();
  build();
  addEventListener("pageshow", function () { fromAddress(); build(); }); /* the browser puts the old choices back after "Back" */
})();
