/* The search box on the links page and the team page: shows only the rows that hold every typed word. Nothing is sent or stored. */
(function () {
  "use strict";
  var d = document, field = d.getElementById("find-text"), found = d.getElementById("found");
  var rows = Array.prototype.slice.call(d.querySelectorAll(".app-row, .app-item"));
  var groups = Array.prototype.slice.call(d.querySelectorAll("main section"));
  /* Lower case, no accents, no plural: "resumés" finds "resume". */
  function plain(s) { return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim(); }
  function stem(w) { return w.length > 3 ? w.replace(/s$/, "") : w; }
  var texts = rows.map(function (r) {
    var name = r.querySelector("h3, strong"), text = r.querySelector("p, .app-go > span:last-child");
    return " " + plain(name.textContent + " " + (text ? text.textContent : "") + " " + (r.getAttribute("data-words") || "") + " " + r.closest("section").querySelector("h2").textContent);
  });
  function look() {
    var words = plain(field.value).split(" ").filter(Boolean).map(stem), n = 0;
    rows.forEach(function (r, i) {
      var fits = words.every(function (w) { return texts[i].indexOf(" " + w) >= 0; });
      r.hidden = !fits; n += fits;
    });
    groups.forEach(function (g) { g.hidden = !g.querySelector(".app-row:not([hidden]), .app-item:not([hidden])"); });
    found.textContent = !words.length ? "" : n ? n + (n === 1 ? " result" : " results") : "Nothing found. Try another word, or empty the box to see everything.";
  }
  field.addEventListener("input", look);
  look();
  addEventListener("pageshow", look); /* the browser puts the old word back after "Back" */
})();
