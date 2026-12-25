/* The search box on the links page and the team page: shows the rows that fit the typed words. Nothing is sent or stored. */
(function () {
  "use strict";
  var d = document, field = d.getElementById("find-text"), found = d.getElementById("found"), none = d.getElementById("none");
  var rows = Array.prototype.slice.call(d.querySelectorAll(".app-row, .app-item"));
  var groups = Array.prototype.slice.call(d.querySelectorAll("main section")).filter(function (g) { return g.querySelector(".app-row, .app-item"); });
  var SMALL = " a an and the i is it my me to for of in on do does how where what can link send ";
  /* Lower case, no accents, no plural: "resumés" finds "resume". */
  function plain(s) { return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim(); }
  function stem(w) { return w.length > 3 ? w.replace(/s$/, "") : w; }
  var texts = rows.map(function (r) {
    var name = r.querySelector("h3, strong"), text = r.querySelector("p, .app-go > span:last-child");
    return plain(name.textContent + " " + (text ? text.textContent : "") + " " + (r.getAttribute("data-words") || "") + " " + r.closest("section").querySelector("h2").textContent).split(" ").filter(function (w) { return w !== "called"; }); /* or "calls" finds "also called" */
  });
  function starts(w, word) { return word.indexOf(w) === 0; }
  /* One letter wrong, missing, too many, or two letters swapped. */
  function typo(w, word) {
    if (w.length < 4 || word.length < 4 || (w[0] !== word[0] && w[0] !== word[1])) return false; /* "scan" is not "candidate" */
    var i = 0; while (i < w.length && w[i] === word[i]) i++;
    var a = w.slice(i), b = word.slice(i);
    return starts(a.slice(1), b.slice(1)) || starts(a, b.slice(1)) || starts(a.slice(1), b) || (a[0] === b[1] && a[1] === b[0] && starts(a.slice(2), b.slice(2)));
  }
  function has(i, w, same) { return texts[i].some(function (word) { return same(w, word); }); }
  function look() {
    var words = plain(field.value).split(" ").filter(function (w) { return w && SMALL.indexOf(" " + w + " ") < 0; }).map(stem);
    function either(w, word) { return starts(w, word) || typo(w, word); }
    /* Every word as typed, then with a typing mistake, then at least one of the words. */
    var ways = [
      function (r, i) { return words.every(function (w) { return has(i, w, starts); }); },
      function (r, i) { return words.every(function (w) { return has(i, w, either); }); },
      function (r, i) { return words.some(function (w) { return has(i, w, either); }); }
    ];
    var hits = [];
    ways.forEach(function (way) { if (!hits.length) hits = rows.filter(way); });
    if (!words.length) hits = rows.filter(function (r) { return !r.closest("[data-extra]"); });
    rows.forEach(function (r) { r.hidden = hits.indexOf(r) < 0; });
    groups.forEach(function (g) { g.hidden = !g.querySelector(".app-row:not([hidden]), .app-item:not([hidden])"); });
    none.hidden = hits.length > 0;
    found.textContent = !words.length ? "" : hits.length ? hits.length + (hits.length === 1 ? " result" : " results") : "Nothing found. Try another word.";
  }
  field.addEventListener("input", look);
  look();
  addEventListener("pageshow", look); /* the browser puts the old word back after "Back" */
})();
