#!/usr/bin/env python3
"""Checks this site before a push:  python3 -I tools/check.py [--write] [https://hireparamount.github.io]

Every link and picture leads somewhere, every #place exists, both copies of the Windows program are the same file,
and apps.js is complete. --write puts the plain lists for browsers without JavaScript into the pages.
With an address it also checks that everything answers there.
"""
import concurrent.futures
import hashlib
import html
import html.parser
import json
import pathlib
import re
import sys
import urllib.error
import urllib.parse
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
SIGN_IN = {401, 403}  # a team app that asks for a sign-in answers this
bad = []

# ---- apps.js: the one list ----
WORDS = {"for", "id", "name", "group", "what", "how", "words", "link", "check", "pm", "old", "more", "badge", "file", "copy", "version", "date", "versionFrom"}
OLD_HOSTS = {"paramount-resume-formatter-app.azurewebsites.net", "paramount-bullhorn-reporter-app.azurewebsites.net"}  # no more of these
apps = json.loads((ROOT / "apps.js").read_text().split("window.pmApps =")[1].strip().rstrip(";"))
SHOWS = {  # the same choice as in list.js
    "links": lambda a, g: a["for"] == "candidates" and a.get("group") == g,
    "team": lambda a, g: a["for"] != "candidates" and a.get("group") == g,
    "find": lambda a, g: a["for"] == "candidates" and "group" in a,
    "status": lambda a, g: a["for"] == g and "check" in a,
    "downloads": lambda a, g: a["for"] == "programs",
}
PLACE = re.compile(r'(<div data-list="(\w+)"(?: data-group="([^"]+)")?>)<noscript>(.*?)</noscript>', re.S)
IDS = {"assessmentPortal.html": "candidates", "executableProjects.html": "programs"}  # list.js gives these rows their id


def plain(match):
    def row(a):
        name = html.escape(a["name"])
        link = a["file"] if match[2] == "downloads" else a.get("link")
        return "<li>" + (f'<a href="{html.escape(link)}">{name}</a>' if link else name) + f": {html.escape(a['what'], quote=False)}</li>"
    return f"{match[1]}<noscript><ul>" + "".join(row(a) for a in apps if SHOWS[match[2]](a, match[3])) + "</ul></noscript>"


drawn = set()
for path in ROOT.glob("*.html"):
    text = path.read_text(encoding="utf-8")
    new = PLACE.sub(plain, text)
    drawn |= {(a["id"], m[2]) for m in PLACE.finditer(text) for a in apps if SHOWS[m[2]](a, m[3])}
    if new != text and "--write" in sys.argv:
        path.write_text(new, encoding="utf-8")
    elif new != text:
        bad.append(f"{path.name}: its plain list is old, run: python3 -I tools/check.py --write")
bad += [f"apps.js: {i} is there twice" for i in {a["id"] for a in apps if [b["id"] for b in apps].count(a["id"]) > 1}]
for a in apps:
    bad += [f"apps.js: {a['id']} has a word nobody reads: {w}" for w in a.keys() - WORDS]
    if not {"for", "name", "what"} <= a.keys() or a["for"] not in ("candidates", "team", "programs"):
        bad.append(f"apps.js: {a['id']} needs for, name and what")
    if "group" in a and (a["id"], "links" if a["for"] == "candidates" else "team") not in drawn:
        bad.append(f"apps.js: no page has the heading \"{a['group']}\" of {a['id']}")
    if not any(i == a["id"] for i, _ in drawn):
        bad.append(f"apps.js: {a['id']} is on no page, give it a group or a check")
    if a["for"] == "programs" and not ("versionFrom" in a or {"version", "date"} <= a.keys()):
        bad.append(f"apps.js: {a['id']} needs its version and date")
    for word in ("link", "check", "old", "copy"):
        host = urllib.parse.urlsplit(a.get(word, "")).hostname
        if host and not host.endswith(".hireparamount.com") and host != "hireparamount.github.io" and host not in OLD_HOSTS:
            bad.append(f"apps.js: {a['id']} names {host}, only our own addresses may stand here")


class Page(html.parser.HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.ids, self.links = [], set()
        self.feed(path.read_text(encoding="utf-8"))

    def handle_starttag(self, tag, attrs):
        for key, value in attrs:
            if key == "id":
                self.ids.append(value)
            elif key in ("href", "src", "data-pm-copy", "data-check") and value:
                self.links.add(value)
            elif tag == "meta" and key == "content" and "url=" in (value or ""):
                self.links.add(value.split("url=")[1])


def answer(url, method="GET"):
    request = urllib.request.Request(url, method=method, headers={"User-Agent": "Mozilla/5.0 (link check)"})
    try:
        with urllib.request.urlopen(request, timeout=90) as reply:
            return reply.status
    except urllib.error.HTTPError as error:
        return error.code
    except OSError as error:
        return str(error)


pages = {str(p.relative_to(ROOT)): Page(p) for p in [*ROOT.glob("*.html"), *ROOT.glob("*/index.html")]}
for name, who in IDS.items():
    pages[name].ids += [a["id"] for a in apps if a["for"] == who]
pages["assessmentPortal.html"].links |= {a["link"] for a in apps if a["for"] == "candidates"}
pages["health.html"].links |= {a[w] for a in apps for w in ("link", "check", "old", "copy", "versionFrom") if w in a}
outside = set()
for name, page in pages.items():
    bad += [f"{name}: id {i} is there twice" for i in {i for i in page.ids if page.ids.count(i) > 1}]
    for link in page.links:
        url = urllib.parse.urlsplit(link.replace("https://hireparamount.github.io", ""))
        if url.scheme in ("http", "https"):
            outside.add(link)
            if url.hostname == "videointerview.hireparamount.com" and url.path in ("", "/", "/candidate_login", "/candidate", "/candidate/"):
                bad.append(f"{name}: the bare video interview address leads nowhere, link an interview or the team sign-in")
        elif url.scheme not in ("mailto", "tel"):
            path = urllib.parse.unquote(url.path).lstrip("/") or ("index.html" if url.path else name)
            path += "index.html" if path.endswith("/") else ""
            if not (ROOT / path).is_file():
                bad.append(f"{name}: {link} does not exist")
            elif url.fragment and url.fragment not in pages[path].ids:
                bad.append(f"{name}: {link} has no such place")

# "Is this really Paramount?" must know every address of ours that these pages and the ready messages use.
real = (ROOT / "real/index.html").read_text()
TEAM = ("teamApps.html", "health.html")  # apps a candidate never gets a link to
seen = {u for name, page in pages.items() if name not in TEAM for u in page.links if u.startswith("https://")}
seen |= set(re.findall(r"https://[\w./-]+", " ".join(p.read_text() for p in ROOT.glob("*.js") if p.name != "apps.js")))
for host in {urllib.parse.urlsplit(u).hostname for u in seen}:
    if "paramount" in host and not host.endswith(".hireparamount.com") and f"<strong>{host}</strong>" not in real:
        bad.append(f"real/index.html: our address {host} is missing")

digests = {hashlib.sha256((ROOT / f).read_bytes()).hexdigest() for f in ("app.exe", "executables/Paramount Computer Diagnostics.exe")}
if len(digests) != 1:
    bad.append("app.exe and executables/Paramount Computer Diagnostics.exe are not the same file")
for a in apps:
    if "versionFrom" in a and not re.search(r"Version [\d.]+ &middot; Last updated: [^&<]+", (ROOT / a["versionFrom"].lstrip("/")).read_text()):
        bad.append(f"{a['versionFrom']}: the line \"Version X &middot; Last updated: Y\" is gone, the status and download pages read it")

site = next((a for a in sys.argv[1:] if a.startswith("https://")), "")
if site:
    outside |= {f"{site}/{urllib.parse.quote(str(p.relative_to(ROOT)))}" for p in ROOT.rglob("*")
                if p.is_file() and not str(p.relative_to(ROOT)).startswith((".", "_", "tools", "README"))}
with concurrent.futures.ThreadPoolExecutor(12) as pool:
    for url, status in zip(sorted(outside), pool.map(lambda u: answer(u, "HEAD" if u.endswith(".exe") else "GET"), sorted(outside))):
        if status != 200 and status not in SIGN_IN:
            bad.append(f"{url} answers {status}")

print("\n".join(bad) or f"Fine: {len(pages)} pages, {len(apps)} tools, {len(outside)} addresses, program {digests.pop()[:12]}")
sys.exit(bool(bad))
