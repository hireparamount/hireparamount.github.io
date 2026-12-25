# Paramount's public pages

Plain web pages for candidates and for the Paramount team, published by GitHub Pages at https://hireparamount.github.io.
This repo is public: no internal system, person or secret goes in here, and of a client nothing but the name of its hub. That also goes for commit messages.

| Page | For whom |
|---|---|
| `computerDiagnostic.html` | Candidates. Shows the start for their device: Windows gets the download, a Mac or Chromebook the browser check, a phone the link for the computer. Help, versions and privacy are one press away |
| `check/`, `check.html` | The short address to type by hand, goes to the page above |
| `real/`, `stuck/`, `fit/`, `call/` | Candidates: "Is this really Paramount?", help when something does not work, "Can I work from home with what I have?", how to join the call. Other tools and messages link to them |
| `privacyPolicy.html` | Everyone: what our tools collect. Other tools link to `#usage` |
| `messages.html` | Recruiters: ready texts and emails to copy. The words are in `messages.js` |
| `index.html`, `assessmentPortal.html`, `teamApps.html`, `executableProjects.html`, `health.html` | The team: links to copy, web apps, downloads, and every tool with its status. Their lists come from `apps.js` |
| `tablePrivacy.html` | An old address that sends people on |

| File | What it is |
|---|---|
| `apps.js` | **The one list of our tools.** Its head says what each word means |
| `list.js` | Draws that list into the four pages |
| `app.exe`, `executables/` | The signed Windows programs. `app.exe` is the same file as `Paramount Computer Diagnostics.exe` |
| `pm/` | The shared look, version 1.2.4. A copy: never edit it here |
| `app.css`, `site.js`, `help.js`, `fit.js`, `messages.js`, `health.js`, `find.js` | The little that only these pages need |
| `THIRD-PARTY-NOTICES.txt`, `tools/notices*` | Licences of the free software inside the programs, and the script that writes the file |

## Look at it and check it

```
python3 -m http.server 8941 --bind 127.0.0.1                        # then open http://127.0.0.1:8941
python3 -I tools/check.py                                           # links, places, the list of tools, same program twice
python3 -I tools/check.py https://hireparamount.github.io           # the same, and every file answers live
```

Look at 360, 390 and 1280 px, and go through the page with the Tab key.

## A tool is new, gone or has another address

1. Change its entry in `apps.js`. The pages need nothing else. A tool that is switched off loses its entry: Azure still answers for it.
2. `python3 -I tools/check.py --write` puts the plain list, for browsers without JavaScript, into the pages. The check fails until you did.
3. For candidates also: a ready message in `messages.js`, and a new address on `real/` (see Traps).

## Publish, and go back

A push to `main` is live after about two minutes, so work on a branch and open a pull request.
Back: `git revert -m 1 <merge commit>` and push. Browsers keep a page for 10 minutes.

## A new version of the Windows program

1. Copy the signed file over `app.exe` and `executables/Paramount Computer Diagnostics.exe`. Both, and the same file.
2. In `computerDiagnostic.html`: version, date and size in the line under "About the Windows app", a new block on top under "What is new", and
   the privacy policy if the program reads something new. The download and status pages read version and date from that line.
   Job Scraper: its version and date are in `apps.js`.
3. Write the licences again. The folder is the `site-packages` of the build:
   `python3 -I tools/notices.py diagnostics --version X.Y --packages FOLDER`. It stops when a part has no licence text,
   and lists our own files, which you then name with `--own`.
   Texts that no package brings along are in `tools/notices/`: raise their version there too.
4. Run the check, publish, then download the file from the live page and compare its SHA-256.

## Usage data

The pages with the `usage.js` line in the head tell our own server which buttons are pressed and where people get stuck, never who it was
(`privacyPolicy.html#usage`). That file is an unchanged copy of the usage server's `pm.js` 1.1.0. It
lives here so that no other server can change these pages: copy a new version by hand. The names are in `data-pm` (buttons) and
`data-pm-step` (steps), and the server keeps only names on its own list: a new name needs a line there too.
A name never says which problem somebody has or what a person picked: every fold-out on a help page is `open_topic`. The pages work the
same when that server is away.

## Traps

- **A new web address for candidates belongs on `real/`**, or people take it for a fake. `tools/check.py` fails when a page or a ready message here uses an address with our name that is missing. It cannot see what only our apps or mails use. Every address that ends in .hireparamount.com is covered.
- `app.css` and `site.js` are loaded with a number (`?v=5`). Changed one? Raise the number in the pages that need the change, browsers keep the old file for 10 minutes.
- See the page as another device: `site.js` reads the browser's name, so change the user agent in the browser's tools. `tools/check.py` does not look at this.
- **No bare link to the video interviews** (`videointerview.hireparamount.com` alone): it knows no interview, and candidates get stuck there. Each interview has its own link with `/candidate/` in it.
- **Never move or rename a file.** Emails, the program itself and other websites link to the pages, to `app.exe`, `executables/`, `images/`,
  `favicon.*` and `twilio/`, and to the places `#privacy`, `#help` and `#usage`.
- The words "Paramount Computer Diagnostics.exe" must stay on `computerDiagnostic.html`: the uptime check looks for them.
- The pages forbid inline scripts and styles, and scripts from other sites (the `Content-Security-Policy` line). A new script goes into a file.
- The program's Help button opens `computerDiagnostic.html#help`. The titles there are the program's own messages: keep them the same.
- The label "Recruiter code" is in emails to candidates. Don't rename it.
- The status page can only see that another site answers, not what it answers: the browser does not allow more.
