/* Draws the lists of tools from apps.js into every place with data-list. Runs while the page loads, so nothing jumps. */
(function () {
  "use strict";
  var d = document, apps = window.pmApps || [];

  /* make("a", {href: "/"}, "text", otherElement...) */
  function make(tag, attributes) {
    var e = d.createElement(tag);
    Object.keys(attributes || {}).forEach(function (k) { if (attributes[k] !== undefined) e.setAttribute(k, attributes[k]); });
    Array.prototype.slice.call(arguments, 2).forEach(function (c) { if (c) e.append(c); });
    return e;
  }
  function outside(url) { return /^https:/.test(url); }
  function away(url, attributes) { attributes.href = url; if (outside(url)) { attributes.target = "_blank"; attributes.rel = "noopener"; } return attributes; }
  function hint(text) { return make("span", { "class": "pm-sr-only" }, text); }
  /* A web address as a name may break at its dots. */
  function name(a, into) { a.name.split(/(?=\.)/).forEach(function (part, i) { if (i) into.append(d.createElement("wbr")); into.append(part); }); return into; }

  var pageOf = {};
  function version(a, attributes) {
    function says(v, day) { return "Version " + v + " \u00b7 Last updated: " + day; }
    var p = make("p", attributes, a.version ? says(a.version, a.date) : "Looking up the version");
    if (!a.versionFrom) return p;
    pageOf[a.versionFrom] = pageOf[a.versionFrom] || fetch(a.versionFrom).then(function (r) { return r.text(); });
    pageOf[a.versionFrom].then(function (html) {
      var m = html.match(/Version ([\d.]+) (?:&middot;|\u00b7) Last updated: ([^&<\u00b7]+)/);
      p.textContent = says(m[1], m[2].trim());
    }).catch(function () { p.textContent = "Version: see the computer check page"; });
    return p;
  }

  var draw = {
    /* Links page: copy or open. */
    links: function (a) {
      var text = make("div", { "class": "app-row__text" }, name(a, make("h3", { "class": "app-row__title", id: a.id })), make("p", {}, a.what + (a.how ? " " + a.how : ""))), buttons = make("div", { "class": "pm-cluster" });
      if (a.how) {
        text.append(make("p", {}, "Are you applying for a job? ", make("a", { href: "/stuck/#no-link", "data-pm": "no_link" }, "I cannot find my link")));
        buttons.append(make("a", away(a.link, { "class": "pm-btn pm-btn--secondary", "data-pm": a.pm, "aria-describedby": a.id }), "Sign in for the link", hint(" in a new tab")));
      } else {
        buttons.append(make("button", { "class": "pm-btn pm-btn--secondary", type: "button", "data-pm-copy": a.link, "data-pm": "copy_" + a.pm, "aria-describedby": a.id }, "Copy link"),
          make("a", away(a.link, { "class": "pm-btn pm-btn--ghost", "data-pm": "open_" + a.pm, "aria-describedby": a.id }), "Open", hint(" in a new tab")));
      }
      return make("li", { "class": "app-row", "data-words": a.words }, text, buttons);
    },
    /* Apps page: the whole row is one link. */
    team: function (a) { return item(a, a.link, a["for"] === "programs" ? "go_downloads" : a.pm); },
    /* Apps page, only for the search box: leads to the row on the links page. */
    find: function (a) { return item(a, "/assessmentPortal.html#" + a.id, "go_links_for_candidates"); },
    /* Status page: health.js asks the address and fills the badge. A tool that needs an explanation (how) leads to its row on Links. */
    status: function (a) {
      var title = make("h3", { "class": "app-row__title" });
      if (a.link) title.append(name(a, make("a", { href: a.how ? "/assessmentPortal.html#" + a.id : a.link, target: "_blank", rel: "noopener", "aria-describedby": "new-tab" }))); else name(a, title);
      var text = make("div", { "class": "app-row__text" }, title, make("p", {}, a.what));
      if (a.file) text.append(version(a));
      if (a.old) text.append(make("p", {}, "If it does not open: ", make("a", { href: a.old, target: "_blank", rel: "noopener", "aria-describedby": "new-tab" }, "the old address"), "."));
      return make("li", { "class": "app-row app-row--short", "data-check": a.check, "data-method": /\.exe$/.test(a.check) ? "HEAD" : undefined, "data-words": a.words }, text, make("span", { "class": "pm-badge", "data-state": "" }, "Not checked"));
    },
    downloads: function (a) {
      return make("article", { "class": "pm-card" },
        make("div", { "class": "pm-card__header" }, make("h2", { "class": "pm-card__title", id: a.id }, a.name), make("span", { "class": "pm-badge" + (a.badge === "For candidates" ? " pm-badge--info" : "") }, a.badge)),
        make("p", {}, a.more), version(a, { "class": "pm-small pm-muted" }),
        make("div", { "class": "pm-card__footer" },
          make("a", { "class": "pm-btn pm-btn--secondary", href: a.file, download: a.file.split("/").pop(), "data-pm": "download_" + a.pm, "aria-describedby": a.id }, "Download"),
          make("button", { "class": "pm-btn pm-btn--ghost", type: "button", "data-pm-copy": a.copy, "data-pm": "copy_" + a.pm, "aria-describedby": a.id }, /\.exe$/.test(a.copy) ? "Copy the file link" : "Copy the page link")));
    }
  };
  function item(a, link, pm) {
    var inside = [make("strong", {}, a.name), link && outside(link) && hint(" (opens in a new tab)"), make("span", {}, a.what)];
    return make("li", { "class": "app-item", "data-words": a.words }, make.apply(null, (link ? ["a", away(link, { "class": "app-go", "data-pm": pm })] : ["div", { "class": "app-go" }]).concat(inside)));
  }
  var fits = {
    links: function (a, group) { return a["for"] === "candidates" && a.group === group; },
    team: function (a, group) { return a["for"] !== "candidates" && a.group === group; },
    find: function (a) { return a["for"] === "candidates" && a.group; },
    status: function (a, group) { return a["for"] === group && a.check; },
    downloads: function (a) { return a["for"] === "programs"; }
  };
  var box = { links: ["ul", "app-rows"], team: ["ul", "app-items"], find: ["ul", "app-items"], status: ["ul", "app-rows"], downloads: ["div", "pm-grid pm-grid--wide"] };

  d.querySelectorAll("[data-list]").forEach(function (place) {
    var kind = place.getAttribute("data-list"), group = place.getAttribute("data-group");
    var mine = apps.filter(function (a) { return fits[kind](a, group); });
    if (!mine.length) return place.replaceChildren(make("p", {}, "The list did not load. Please load the page again."));
    var list = make(box[kind][0], { "class": box[kind][1] });
    mine.forEach(function (a) { list.append(draw[kind](a)); });
    place.replaceWith(list);
  });
})();
