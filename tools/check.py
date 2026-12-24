#!/usr/bin/env python3
"""Checks this site before a push:  python3 -I tools/check.py [https://hireparamount.github.io]

Every link and picture leads somewhere, every #place exists, both copies of the Windows program are the same file,
and the version is the same on both pages. With an address it also checks that everything answers there.
"""
import concurrent.futures
import hashlib
import html.parser
import pathlib
import re
import sys
import urllib.error
import urllib.parse
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
SIGN_IN = {401, 403}  # a team app that asks for a sign-in answers this
bad = []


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
seen |= set(re.findall(r"https://[\w./-]+", " ".join(p.read_text() for p in ROOT.glob("*.js"))))
for host in {urllib.parse.urlsplit(u).hostname for u in seen}:
    if "paramount" in host and not host.endswith(".hireparamount.com") and f"<strong>{host}</strong>" not in real:
        bad.append(f"real/index.html: our address {host} is missing")

digests = {hashlib.sha256((ROOT / f).read_bytes()).hexdigest() for f in ("app.exe", "executables/Paramount Computer Diagnostics.exe")}
if len(digests) != 1:
    bad.append("app.exe and executables/Paramount Computer Diagnostics.exe are not the same file")
shown = {re.search(r"Version ([\d.]+) &middot; Last updated: ([^&<]+?)(?: &middot;|<)", (ROOT / f).read_text())[0].rstrip("<") for f in ("computerDiagnostic.html", "executableProjects.html")}
if len({s.removesuffix(" &middot;") for s in shown}) != 1:
    bad.append(f"the two pages show another version: {shown}")

if len(sys.argv) > 1:
    outside |= {f"{sys.argv[1]}/{urllib.parse.quote(str(p.relative_to(ROOT)))}" for p in ROOT.rglob("*")
                if p.is_file() and not str(p.relative_to(ROOT)).startswith((".", "_", "tools", "README"))}
with concurrent.futures.ThreadPoolExecutor(12) as pool:
    for url, status in zip(sorted(outside), pool.map(lambda u: answer(u, "HEAD" if u.endswith(".exe") else "GET"), sorted(outside))):
        if status != 200 and status not in SIGN_IN:
            bad.append(f"{url} answers {status}")

print("\n".join(bad) or f"Fine: {len(pages)} pages, {len(outside)} addresses, program {digests.pop()[:12]}")
sys.exit(bool(bad))
