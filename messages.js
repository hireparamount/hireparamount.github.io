/* Messages to candidates: puts the words together, copies them. Sends and stores nothing. A new step is one more entry in STEPS. */
(function () {
  "use strict";
  var d = document, id = function (x) { return d.getElementById(x); };
  var SITE = "https://hireparamount.github.io/", OLD = "https://hireparamount.eastus.cloudapp.azure.com/";
  var LAST = "Go on until the last page says that we have your result.";
  var STEPS = [
    { name: "Computer check", what: "a free computer check, about 2 minutes", where: "Open this on your Windows computer, not on your phone:", link: SITE + "check", last: "Press \"Send results\" and wait until you see \"Results sent\".", have: "the result of your computer check" },
    { name: "Speed test", what: "an internet speed test, about 2 minutes", where: "Open this at home on the computer you will work on, not on your phone:", link: "https://speedtest.hireparamount.com/", last: LAST, have: "the result of your speed test" },
    { name: "Computer skills test", what: "a computer skills test with 25 questions", where: "Open this on a computer, not on your phone:", link: OLD + "computerAssessment/", last: LAST, have: "the result of your computer skills test" },
    { name: "Typing test", what: "a typing test", where: "Open this on a computer, not on your phone:", link: OLD + "typingAssessment/", last: LAST, have: "the result of your typing test" },
    { name: "Your profile", what: "a few questions about you and the work you want", where: "You can do it on your phone:", link: "https://survey.hireparamount.com/", last: "Answer all questions and send them with the last button.", have: "your answers" },
    { name: "Video interview", what: "a video interview that you record when it suits you", where: "Find a quiet place. You need a camera and a microphone:", link: "[your interview link]", last: "Do not close the page before it says that we have your answers.", have: "your video interview" },
    { name: "Call with your recruiter", what: "a call with me", where: "Please pick a time that suits you:", link: "[your booking link]", last: "You get an email with the link. This page shows how to join: " + SITE + "call", have: "" }
  ];
  STEPS.forEach(function (s, i) { var o = d.createElement("option"); o.value = i; o.textContent = s.name; id("step").append(o); });

  function build() {
    var s = STEPS[+id("step").value], result = d.querySelector('[value="result"]').getAttribute("aria-pressed") === "true";
    var hi = id("who").value.trim() ? "Hi " + id("who").value.trim() + "," : "Hi [first name],";
    var me = id("me").value.trim() || "[your name]", job = id("job").value.trim() || "[job]";
    var real = SITE + "real", text, mail, subject;
    if (!result) {
      text = hi + " this is " + me + " from Paramount Staffing about the " + job + " job. Next step: " + s.what + ". " + s.where + " " + s.link + " Is this real? " + real + " Questions? Just reply.";
      subject = "Next step for the " + job + " job: " + s.name.toLowerCase().replace("your profile", "your answers").replace("call with your recruiter", "our call");
      mail = hi + "\n\nThis is " + me + " from Paramount Staffing. I am writing about the " + job + " job.\n\nThe next step is " + s.what + ".\n\n1. " + s.where + "\n" + s.link +
        "\n\n2. " + s.last + "\n\nStuck? This page helps: " + SITE + "stuck\nIs this really from us? Check here: " + real + "\n\nQuestions? Just answer this email.\n\n" + me + "\nParamount Staffing";
    } else if (!s.have) {
      text = hi + " this is " + me + " from Paramount Staffing. Your call with me is booked, thank you. This is how you join: " + SITE + "call Do you need another time? Just reply.";
      subject = "Our call about the " + job + " job";
      mail = hi + "\n\nYour call with me about the " + job + " job is booked. Thank you.\n\nThe link to join is in the email that confirms your call.\nThis page shows how to join: " + SITE + "call\n\nDo you need another time? Just answer this email.\n\n" + me + "\nParamount Staffing";
    } else {
      text = hi + " this is " + me + " from Paramount Staffing. We have " + s.have + ", thank you. You do not need to do it again. Next, I look at it together with your application. Questions? Just reply.";
      subject = "We have " + s.have;
      mail = hi + "\n\nThank you. We have " + s.have + ". You do not need to do it again.\n\nWhat happens next: I look at it together with your application for the " + job + " job.\n\nDid I send you other links? Please do those too.\n\nQuestions? Just answer this email.\n\n" + me + "\nParamount Staffing";
    }
    id("text").textContent = text; id("subject").textContent = subject; id("mail").textContent = mail;
    var parts = text.length <= 160 ? 1 : Math.ceil(text.length / 153);
    id("parts").textContent = text.length + " letters. A phone company counts that as " + parts + (parts === 1 ? " text." : " texts.");
  }
  ["step", "who", "job", "me"].forEach(function (x) { id(x).addEventListener("input", build); });
  d.querySelectorAll(".pm-chip").forEach(function (b) {
    b.addEventListener("click", function () { d.querySelectorAll(".pm-chip").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); }); build(); });
  });
  d.querySelectorAll("[data-from]").forEach(function (b) {
    var was = b.textContent;
    b.addEventListener("click", function () {
      function say(t) { b.textContent = t; setTimeout(function () { b.textContent = was; }, 1800); }
      if (!navigator.clipboard) return say("Select the text and press Ctrl+C");
      navigator.clipboard.writeText(id(b.getAttribute("data-from")).textContent).then(function () { say("Copied"); }, function () { say("Select the text and press Ctrl+C"); });
    });
  });
  build();
})();
