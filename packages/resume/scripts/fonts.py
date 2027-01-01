# one plain file for each weight, which a pdf can carry, with the letters of latin,
# greek and cyrillic. from the open fonts at github.com/google/fonts.
# python3 -m pip install fonttools; python3 packages/resume/scripts/fonts.py
from io import BytesIO
from pathlib import Path
from urllib.request import urlopen

from fontTools.subset import Options, Subsetter
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

FROM = "https://raw.githubusercontent.com/google/fonts/main/ofl/"
OUT = Path(__file__).parents[3] / "apps/web/public/fonts/resume"
LETTERS = [
    *range(0x20, 0x7F), *range(0xA0, 0x180), 0x192, *range(0x218, 0x21C), *range(0x2C6, 0x2DE),
    *range(0x300, 0x30D), 0x323, 0x327, 0x328, *range(0x37E, 0x3CF), *range(0x400, 0x460), 0x490, 0x491,
    *range(0x1E80, 0x1E86), 0x1E9E, *range(0x1EA0, 0x1EFA), *range(0x2010, 0x2027), 0x2030, 0x2039,
    0x203A, 0x2044, 0x20AC, 0x20B9, 0x2116, 0x2122, 0x2190, 0x2192, 0x2212, 0x2260, 0x2264, 0x2265,
]
# name: file, weights, and where the other axes stand
CUTS = {
    "garamond": ("ebgaramond/EBGaramond%5Bwght%5D.ttf", [400, 600], {}),
    "newsreader": ("newsreader/Newsreader%5Bopsz,wght%5D.ttf", [400, 600], {"opsz": 11}),
    "fraunces": ("fraunces/Fraunces%5BSOFT,WONK,opsz,wght%5D.ttf", [400], {"opsz": 60, "SOFT": 0, "WONK": 0}),
    "fraunces-italic": (
        "fraunces/Fraunces-Italic%5BSOFT,WONK,opsz,wght%5D.ttf", [400], {"opsz": 30, "SOFT": 0, "WONK": 0}
    ),
    "lora": ("lora/Lora%5Bwght%5D.ttf", [400, 600], {}),
    "inter": ("inter/Inter%5Bopsz,wght%5D.ttf", [400, 600], {"opsz": 14}),
    "geist": ("geist/Geist%5Bwght%5D.ttf", [400, 600], {}),
    "manrope": ("manrope/Manrope%5Bwght%5D.ttf", [400, 700], {}),
    "dm-sans": ("dmsans/DMSans%5Bopsz,wght%5D.ttf", [400, 600], {"opsz": 11}),
    "work-sans": ("worksans/WorkSans%5Bwght%5D.ttf", [400, 600], {}),
    "archivo": ("archivo/Archivo%5Bwdth,wght%5D.ttf", [800], {"wdth": 100}),
    "plex-mono": ("ibmplexmono/IBMPlexMono-Regular.ttf", [400], {}),
}

keep = Options(layout_features=["kern", "mark", "mkmk", "ccmp", "locl"], hinting=False, name_IDs=[1, 2, 4, 6, 13, 14])
for name, (path, weights, axes) in CUTS.items():
    data = urlopen(FROM + path).read()
    for weight in weights:
        font = TTFont(BytesIO(data))
        if "fvar" in font:
            font = instantiateVariableFont(font, {**axes, "wght": weight})
        cut = Subsetter(keep)
        cut.populate(unicodes=LETTERS)
        cut.subset(font)
        font.save(OUT / f"{name}-{weight}.ttf")
