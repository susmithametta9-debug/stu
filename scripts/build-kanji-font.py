"""
BUILD THE KANJI FONT
====================
The app uses a handful of Japanese characters (page marks like 今日, the 学
seal). The full Shippori Mincho font is 8 MB; this script makes a copy with
ONLY the characters the code actually uses (a few KB), so the app stays
small and works offline.

It scans client/src for Japanese characters automatically, so after adding
new kanji anywhere, just run it again:

    pip install fonttools brotli
    python scripts/build-kanji-font.py path/to/ShipporiMincho-Medium.ttf

Get ShipporiMincho-Medium.ttf from Google Fonts (SIL Open Font License):
https://github.com/google/fonts/tree/main/ofl/shipporimincho
"""
import pathlib
import re
import sys

from fontTools import subset

ROOT = pathlib.Path(__file__).resolve().parent.parent
SOURCE_DIR = ROOT / "client" / "src"
OUTPUT = ROOT / "client" / "src" / "assets" / "fonts" / "shippori-mincho-kanji.woff2"

# Hiragana, katakana, CJK punctuation and kanji.
JAPANESE = re.compile(r"[\u3000-\u303f\u3040-\u30ff\u4e00-\u9fff]")
# Comments are skipped: only text the app actually shows needs the font.
COMMENTS = re.compile(r"/\*.*?\*/|//[^\n]*", re.DOTALL)


def used_characters() -> str:
    found = set()
    for file in SOURCE_DIR.rglob("*"):
        if file.suffix in {".ts", ".tsx", ".css"}:
            code = COMMENTS.sub("", file.read_text(encoding="utf-8"))
            found.update(JAPANESE.findall(code))
    return "".join(sorted(found))


def main():
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    characters = used_characters()
    options = subset.Options()
    options.flavor = "woff2"
    options.layout_features = ["*"]
    font = subset.load_font(sys.argv[1], options)
    subsetter = subset.Subsetter(options)
    subsetter.populate(text=characters)
    subsetter.subset(font)
    subset.save_font(font, str(OUTPUT), options)
    print(f"{len(characters)} characters: {characters}")
    print(f"Wrote {OUTPUT.relative_to(ROOT)} ({OUTPUT.stat().st_size / 1024:.1f} KB)")


if __name__ == "__main__":
    main()
