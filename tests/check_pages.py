"""Fail CI if an entry-point dependency is missing from the deployed artifact.

Walks local static import/export declarations and literal dynamic imports,
including inline HTML module scripts. External CDN imports are not fetched.
Run after staging: python3 tests/check_pages.py _site
"""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit, unquote
import re
import sys

# Covers the application's ES module declarations (including multiline imports,
# re-exports, side-effect imports and literal dynamic import()).
IMPORT = re.compile(r"""(?:\bfrom\s*|\bimport\s*(?:\(\s*)?)(['"])(\.{1,2}/[^'"\n]+)\1""")

class EntryModules(HTMLParser):
    def __init__(self):
        super().__init__()
        self.urls = []
        self.inline = []
        self.in_module = False

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "script" and a.get("type") == "module":
            if a.get("src"):
                self.urls.append(a["src"])
            else:
                self.in_module = True

    def handle_endtag(self, tag):
        if tag == "script":
            self.in_module = False

    def handle_data(self, data):
        if self.in_module:
            self.inline.append(data)

def validate(root):
    root = Path(root).resolve()
    index = root / "index.html"
    parser = EntryModules()
    parser.feed(index.read_text(encoding="utf8"))
    checked = set()
    errors = set()

    def walk(parent, spec):
        url = urlsplit(spec)
        if url.scheme or url.netloc:
            return
        target = (parent.parent / unquote(url.path)).resolve()
        if not target.is_relative_to(root):
            errors.add(f"{parent.relative_to(root)} -> invalid path {spec}")
            return
        if not target.is_file():
            errors.add(f"{parent.relative_to(root)} -> missing {target.relative_to(root)}")
            return
        if target in checked:
            return
        checked.add(target)
        for _, child in IMPORT.findall(target.read_text(encoding="utf8")):
            walk(target, child)

    for spec in parser.urls:
        walk(index, spec)
    for script in parser.inline:
        for _, spec in IMPORT.findall(script):
            walk(index, spec)
    if not checked:
        errors.add("No local entry modules found in index.html")
    return checked, errors

if __name__ == "__main__":
    checked, errors = validate(sys.argv[1])
    if errors:
        print("\n".join(sorted(errors)), file=sys.stderr)
        sys.exit(1)
    print(f"OK: {len(checked)} local JavaScript modules available in Pages artifact.")
