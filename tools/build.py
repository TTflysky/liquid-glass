"""Build the portable studio and skill from an explicit set of project files."""

import argparse
import base64
import hashlib
from pathlib import Path
import zipfile

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "assets"
OUTPUT = ROOT / "build" / "release"
SITE = ROOT / "docs" / "index.html"
STYLES = ("liquid-glass.css", "demo.css")
SCRIPTS = (
    "press-light.js",
    "environment-light.js",
    "recipe.js",
    "library.js",
    "window-link.js",
    "sync.js",
    "plans.js",
    "demo.js",
)
ICONS = ("glass-96.png", "glass-512.png", "liquid-glass.ico")
DOWNLOADS = ("liquid-glass.css", "press-light.js", "environment-light.js")
SKILL_FILES = (
    "LICENSE",
    "SKILL.md",
    "agents/openai.yaml",
    "scripts/read-plan.cjs",
    "scripts/store.cjs",
    "scripts/studio.cjs",
    "scripts/start.cmd",
    "scripts/shortcut.ps1",
    "scripts/StudioLauncher.cs",
    *("assets/" + f for f in ICONS),
    "references/material-and-checks.md",
    "assets/demo.html",
    *("assets/" + f for f in STYLES + SCRIPTS),
)


def content(file):
    return file.read_text(encoding="utf-8").replace("\r\n", "\n")


def replace_once(text, fragment, replacement):
    if text.count(fragment) != 1:
        raise ValueError(f"Expected a unique template marker: {fragment}")
    return text.replace(fragment, replacement, 1)


def bundle():
    html = content(ASSETS / "demo.html")
    icon = base64.b64encode((ASSETS / "glass-96.png").read_bytes()).decode("ascii")
    html = html.replace('"glass-96.png"', '"data:image/png;base64,' + icon + '"')
    for name in STYLES:
        css = content(ASSETS / name)
        if "</style" in css.lower():
            raise ValueError(f"Unsafe closing style in {name}")
        html = replace_once(
            html,
            f'<link rel="stylesheet" href="{name}">',
            f'<style id="src-{name}">{css}</style>',
        )
    scripts = []
    for name in SCRIPTS:
        js = content(ASSETS / name)
        if "</script" in js.lower():
            raise ValueError(f"Unsafe closing script in {name}")
        html = replace_once(html, f'  <script defer src="{name}"></script>\n', "")
        scripts.append(f'<script id="src-{name}">{js}</script>')
    for name in DOWNLOADS:
        html = replace_once(
            html,
            f'download href="{name}"',
            f'download="{name}" data-local="{name}" href="#"',
        )
    scripts.append("""<script>
for (const link of document.querySelectorAll('[data-local]')) {
  const source=document.getElementById('src-'+link.dataset.local).textContent;
  link.href=URL.createObjectURL(new Blob([source],{type:'text/plain;charset=utf-8'}));
}
</script>""")
    html = replace_once(html, "</body>", "\n".join(scripts) + "\n</body>")
    return html.encode("utf-8")


def archive(name, entries):
    target = OUTPUT / name
    with zipfile.ZipFile(target, "w") as z:
        for path, data in sorted(entries.items()):
            entry = zipfile.ZipInfo(path, date_time=(2026, 1, 1, 0, 0, 0))
            entry.create_system = 3
            entry.external_attr = 0o100644 << 16
            z.writestr(entry, data, compress_type=zipfile.ZIP_DEFLATED, compresslevel=9)
    with zipfile.ZipFile(target) as z:
        if (
            z.testzip()
            or set(z.namelist()) != set(entries)
            or any(z.read(p) != data for p, data in entries.items())
        ):
            raise ValueError(f"Archive verification failed: {name}")
    return target


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--site", action="store_true", help="Also refresh docs/index.html from assets."
    )
    parser.add_argument(
        "--check", action="store_true", help="Fail if docs/index.html is stale."
    )
    args = parser.parse_args()
    OUTPUT.mkdir(parents=True, exist_ok=True)
    html = bundle()
    if args.site:
        SITE.write_bytes(html)
    if args.check and (not SITE.exists() or SITE.read_bytes() != html):
        raise SystemExit("Regenerate docs/index.html with python tools/build.py --site")
    portable = OUTPUT / "liquid-glass.html"
    portable.write_bytes(html)
    packed = archive(
        "liquid-glass-studio.zip",
        {portable.name: html, "LICENSE.txt": content(ROOT / "LICENSE").encode("utf-8")},
    )
    skill = archive(
        "liquid-glass-skill.zip",
        {
            "liquid-glass/" + path: (
                (ROOT / path).read_bytes()
                if path.endswith((".png", ".ico"))
                else content(ROOT / path).encode("utf-8")
            )
            for path in SKILL_FILES
        },
    )
    sums = "".join(
        hashlib.sha256(file.read_bytes()).hexdigest() + "  " + file.name + "\n"
        for file in (portable, packed, skill)
    )
    (OUTPUT / "SHA256SUMS.txt").write_bytes(sums.encode("ascii"))
    print(sums, end="")


if __name__ == "__main__":
    main()
