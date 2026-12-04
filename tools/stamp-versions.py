#!/usr/bin/env python3
"""Keeps the cache-busting ?v=... on local scripts in step with their contents.

Browsers (and GitHub Pages) cache scripts, so a changed file needs a new URL. Instead of editing version numbers by hand, run

    python3 tools/stamp-versions.py          # rewrite every ?v=<hash> in the HTML pages
    python3 tools/stamp-versions.py --check  # exit 1 if any are out of date (used by the test workflow)

The version is the first 10 characters of the SHA-1 of the file. quote-export.js loads quote-template.xlsx with its own ?v=,
which is stamped from the template file first so the script's hash includes it.
"""
import hashlib
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
PAGES = ["index.html", "unit-selection.html", "login.html"]


def digest(path):
    return hashlib.sha1((ROOT / path).read_bytes()).hexdigest()[:10]


def stamped(text, pattern, replacement):
    return re.sub(pattern, replacement, text)


def main():
    check = "--check" in sys.argv
    outdated = []

    def process(path, rewrite):
        file = ROOT / path
        before = file.read_text(encoding="utf-8")
        after = rewrite(before)
        if after != before:
            outdated.append(path)
            if not check:
                file.write_text(after, encoding="utf-8")

    template_version = digest("quote-template.xlsx")
    process("quote-export.js", lambda text: stamped(
        text, r'(searchParams\.set\("v", ")[^"]*(")', lambda m: f"{m.group(1)}{template_version}{m.group(2)}"))

    def stamp_page(text):
        def script(match):
            name = match.group(2)
            if not (ROOT / name).is_file():
                raise SystemExit(f"{name} is referenced by a page but does not exist")
            return f'{match.group(1)}{name}?v={digest(name)}"'
        # Scripts loaded on demand are named in data-* attributes (e.g. the PC/PF/PH rating files) and stamped the same way.
        text = re.sub(r'(data-[a-z-]+=")([A-Za-z0-9._-]+\.js)(?:\?v=[^"]*)?"', script, text)
        text = re.sub(r'(<script src=")([A-Za-z0-9._-]+\.js)(?:\?v=[^"]*)?"', script, text)
        return re.sub(r'(<link rel="stylesheet" href=")([A-Za-z0-9._-]+\.css)(?:\?v=[^"]*)?"', script, text)

    for page in PAGES:
        process(page, stamp_page)

    if check and outdated:
        print("Out of date (run python3 tools/stamp-versions.py): " + ", ".join(outdated))
        sys.exit(1)
    print("Updated: " + ", ".join(outdated) if outdated else "All version stamps are current.")


main()
