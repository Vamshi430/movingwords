#!/usr/bin/env python3
"""Cut the website's Indian-script fonts down to the letters the pages use.

The home page shows a sample sentence in twelve languages and the names of all
23 languages Sarvam transcribes. Full Noto fonts for those scripts weigh over a
megabyte together, so each one is cut to the characters found in the site files
and to the weights the page uses (500 to 700). Re-run this after changing any
Indian-script text on the site.

Needs fonttools and brotli (pip install fonttools brotli). Download the source
fonts from https://github.com/google/fonts (folders under ofl/) into one folder:

    python3 tools/subset-site-fonts.py /path/to/noto-ttfs
"""
import sys
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

ROOT = Path(__file__).resolve().parent.parent
SITE_FILES = ['site/index.html', 'site/docs.html', 'site/styles.html', 'site/404.html', 'site/site.js']
OUT = ROOT / 'site' / 'fonts'

# (source file, output file, Unicode ranges the font is used for)
FONTS = [
    ('NotoSansDevanagari[wdth,wght].ttf', 'noto-sans-devanagari.woff2', [(0x0900, 0x097F), (0x1CD0, 0x1CFF), (0xA8E0, 0xA8FF)]),
    ('NotoSansBengali[wdth,wght].ttf', 'noto-sans-bengali.woff2', [(0x0980, 0x09FF)]),
    ('NotoSansGurmukhi[wdth,wght].ttf', 'noto-sans-gurmukhi.woff2', [(0x0A00, 0x0A7F)]),
    ('NotoSansGujarati[wdth,wght].ttf', 'noto-sans-gujarati.woff2', [(0x0A80, 0x0AFF)]),
    ('NotoSansOriya[wdth,wght].ttf', 'noto-sans-oriya.woff2', [(0x0B00, 0x0B7F)]),
    ('NotoSansTamil[wdth,wght].ttf', 'noto-sans-tamil.woff2', [(0x0B80, 0x0BFF)]),
    ('NotoSansTelugu[wdth,wght].ttf', 'noto-sans-telugu.woff2', [(0x0C00, 0x0C7F)]),
    ('NotoSansKannada[wdth,wght].ttf', 'noto-sans-kannada.woff2', [(0x0C80, 0x0CFF)]),
    ('NotoSansMalayalam[wdth,wght].ttf', 'noto-sans-malayalam.woff2', [(0x0D00, 0x0D7F)]),
    ('NotoSansOlChiki[wght].ttf', 'noto-sans-ol-chiki.woff2', [(0x1C50, 0x1C7F)]),
    ('NotoSansMeeteiMayek[wght].ttf', 'noto-sans-meetei-mayek.woff2', [(0xAAE0, 0xAAFF), (0xABC0, 0xABFF)]),
    ('NotoNaskhArabic[wght].ttf', 'noto-naskh-arabic.woff2', [(0x0600, 0x06FF), (0x0750, 0x077F)]),
    ('NotoNastaliqUrdu[wght].ttf', 'noto-nastaliq-urdu.woff2', [(0x0600, 0x06FF), (0x0750, 0x077F)]),
]
# Joiners, the dotted circle, dandas and the Arabic full stop travel with every script.
SHARED = {0x200C, 0x200D, 0x25CC, 0x0964, 0x0965, 0x06D4, 0x0020}


def site_characters():
    text = ''.join((ROOT / name).read_text(encoding='utf-8') for name in SITE_FILES)
    return {ord(char) for char in text if ord(char) > 0x7F}


def build(source_dir, characters):
    for source, output, ranges in FONTS:
        wanted = {c for c in characters if any(lo <= c <= hi for lo, hi in ranges)}
        if not wanted:
            print(f'skip {output}: no characters on the site')
            continue
        font = TTFont(source_dir / source, lazy=False)
        options = subset.Options()
        options.layout_features = ['*']
        options.name_IDs = ['*']
        options.notdef_outline = True
        subsetter = subset.Subsetter(options)
        subsetter.populate(unicodes=wanted | SHARED)
        subsetter.subset(font)
        axes = {axis.axisTag: axis for axis in font['fvar'].axes}
        limits = {'wght': (max(500, axes['wght'].minValue), min(700, axes['wght'].maxValue))}
        if 'wdth' in axes:
            limits['wdth'] = 100
        font = instancer.instantiateVariableFont(font, limits)
        path = OUT / output
        font.flavor = 'woff2'
        font.save(path)
        print(f'{output}: {len(wanted)} characters, {path.stat().st_size / 1024:.1f} KB')


if __name__ == '__main__':
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    build(Path(sys.argv[1]), site_characters())
