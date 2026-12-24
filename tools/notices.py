#!/usr/bin/env python3
"""Write THIRD-PARTY-NOTICES.txt for one of the two Windows programs. Needs uv, runs nothing from the program.

  python3 -I tools/notices.py diagnostics --version 1.11 --packages FOLDER [--packages FOLDER] [--own NAME,NAME]

It lists what is really inside the published .exe, finds each part's package in FOLDER (the site-packages
of the build, or a folder of the same wheels), and copies the licence texts. Texts that no package brings along
are in tools/notices/. The other program's part of the file stays as it is. A part without a licence stops it.
--own names our own files in the program: it stops and lists them when they are missing.
"""
import argparse
import pathlib
import re
import subprocess
import sys
import zipfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
PROGRAMS = {"diagnostics": "Paramount Computer Diagnostics", "job-scraper": "Paramount Job Scraper"}
ALWAYS = {"pyinstaller", "pyinstaller-hooks-contrib"}  # their starter files are in every program they build
LICENCE = re.compile(r"(^|/)(licen[cs]e|copying|notice|authors)[^/]*$|/licenses/.+", re.I)
LINE = "=" * 80


def names_inside(exe):
    """Top names of all modules and files in the program."""
    out = subprocess.run(["uvx", "-q", "--from", "pyinstaller==6.21.0", "pyi-archive_viewer", "-l", "-r", str(exe)],
                         capture_output=True, text=True, check=True).stdout
    found = re.findall(r"'((?:[^'\\]|\\.)+)'\s*$", out, re.M)
    return {re.split(r"[./]", n.replace("\\\\", "/"))[0] for n in found if ".dist-info" not in n}


def packages(folder):
    """(name, version, top names, {licence file: text}) of every package in a site-packages folder or a folder of wheels."""
    for wheel in sorted(folder.glob("*.whl")):
        with zipfile.ZipFile(wheel) as z:
            names = [n for n in z.namelist() if not n.endswith("/")]
            yield describe(names, lambda n, z=z: z.read(n))
    for info in sorted(folder.glob("*.dist-info")):
        listed = [r.rsplit(",", 2)[0].replace("\\", "/") for r in (info / "RECORD").read_text(encoding="utf-8").splitlines()]
        names = [n for n in listed if (folder / n).is_file()]
        yield describe(names, lambda n: (folder / n).read_bytes())


def describe(names, read):
    info = next(n.split("/")[0] for n in names if re.fullmatch(r"[^/]+\.dist-info/METADATA", n))
    meta = read(info + "/METADATA").decode("utf-8", "replace")
    # pywin32 keeps its modules in folders that Python adds to its path.
    short = [re.sub(r"^(win32/lib|win32|pythonwin)/", "", n) for n in names]
    top = {re.split(r"[./]", n)[0] for n in names + short if not n.startswith((info, ".."))}
    texts = {n: read(n).decode("utf-8", "replace").strip() for n in names if LICENCE.search(n) and ".dist-info/" in n}
    return re.search(r"^Name: (.+)$", meta, re.M)[1].strip(), re.search(r"^Version: (.+)$", meta, re.M)[1].strip(), top, texts


def main():
    ask = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ask.add_argument("program", choices=PROGRAMS)
    ask.add_argument("--version", required=True)
    ask.add_argument("--packages", action="append", required=True, type=pathlib.Path)
    ask.add_argument("--own", default="")
    a = ask.parse_args()
    title = PROGRAMS[a.program]
    top = names_inside(ROOT / "executables" / (title + ".exe"))

    parts, known, missing = [], set(a.own.split(",")), []
    extra = {f.stem: f.read_text(encoding="utf-8").strip() for d in ("all", a.program) for f in sorted((ROOT / "tools/notices" / d).glob("*.txt"))}
    for folder in a.packages:
        for name, version, tops, texts in packages(folder):
            if not (tops & top) and name.lower() not in ALWAYS:
                continue
            known |= tops
            label = f"{name} {version}"
            if texts:
                parts.append((label, "\n\n".join(dict.fromkeys(texts.values()))))
            elif label not in extra:
                missing.append(label)
    unknown = sorted(n for n in top - known - set(sys.stdlib_module_names)
                     if not re.match(r"_?(pyi|PYZ|compression|base_library|\(PYZ|tcl|tk|_tcl|_tk|python3|VCRUNTIME|api-ms|ucrtbase|lib(ssl|crypto|ffi)|zlib1|sqlite3|_distutils_hack)", n))
    if missing or unknown:
        sys.exit(f"No licence text for: {missing}\nIn the program, but in no package: {unknown}")
    parts += extra.items()
    parts.sort(key=lambda p: p[0].lower())

    text = [LINE, f"PROGRAM: {title} {a.version}", LINE, "", "Contains:", *(f"  {n}" for n, _ in parts),
            "  Microsoft Visual C++ runtime, passed on under Microsoft's terms for redistributable files", ""]
    for name, body in parts:
        text += ["-" * 80, name, "-" * 80, "", *(l.rstrip() for l in body.splitlines()), ""]
    block = "\n".join(text)

    target = ROOT / "THIRD-PARTY-NOTICES.txt"
    old = target.read_text(encoding="utf-8") if target.exists() else ""
    blocks = {m[1]: m[0] for m in re.finditer(rf"^{LINE}\nPROGRAM: (.+?) [\d.]+\n{LINE}\n.*?(?=^{LINE}\nPROGRAM: |\Z)", old, re.M | re.S)}
    blocks[title] = block
    head = ("THIRD-PARTY NOTICES\n\nOur two programs for Windows contain free software made by other people. Their licences ask us to\n"
            "pass on these notices. The programs themselves belong to Paramount Staffing, LLC.\n\n")
    target.write_text(head + "\n".join(blocks[t].rstrip() + "\n" for t in PROGRAMS.values() if t in blocks), encoding="utf-8", newline="\n")
    print(f"{title} {a.version}: {len(parts)} parts")
    for name, _ in parts:
        print("  " + name)


if __name__ == "__main__":
    main()
