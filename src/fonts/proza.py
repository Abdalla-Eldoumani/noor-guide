"""Builds the Proza Libre files in this folder from the originals.

Three things are added and no letter is changed.

- The font draws the straight quote as a closing one, so a quote that opens a
  word now takes the opening shape. The text on the page stays as it was typed.
- The Qur'an translations write Muhammad and siyam with a dotted h and s, which
  the font doesn't have. They're its own letters with its own full stop, a little
  smaller, set under them.
- The blessing on the Prophet, U+FDFA, comes from Noto Naskh Arabic, drawn large
  enough to read in a line of English.

    pip install fonttools brotli
    python proza.py <folder with the originals>

The originals are ProzaLibre-Regular, -SemiBold and -Italic.ttf and
NotoNaskhArabic[wght].ttf, from github.com/google/fonts, under ofl/prozalibre and
ofl/notonaskharabic.
"""
import sys
from pathlib import Path

from fontTools.feaLib.builder import addOpenTypeFeaturesFromString
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.subset import Options, Subsetter
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

DOTTED = {0x1E24: "H", 0x1E25: "h", 0x1E62: "S", 0x1E63: "s"}

BLESSING = 0xFDFA

# A quote after one of these closes, or it's an apostrophe.
CLOSES_AFTER = ".,;:!?)]}%\u00bb\u2019\u201d\u2026'\""

# Latin letters with their accents, and punctuation. The hints are for screens
# from twenty years ago and a third of the file.
KEEP = [*range(0x20, 0x7F), *range(0xA0, 0x180), *range(0x2010, 0x2027), 0x2039, 0x203A, 0x20AC, 0x2122, BLESSING, *DOTTED]

here, originals = Path(__file__).parent, Path(sys.argv[1])


def copy(glyphs, name, where, pen):
    flat = DecomposingRecordingPen(glyphs)
    glyphs[name].draw(flat)
    flat.replay(TransformPen(pen, where))


def box(glyphs, name):
    pen = BoundsPen(glyphs)
    glyphs[name].draw(pen)
    return pen.bounds


def add(font, code, glyph, metrics):
    name = f"uni{code:04X}"
    font["glyf"][name] = glyph
    font["hmtx"][name] = metrics
    for table in font["cmap"].tables:
        if table.isUnicode():
            table.cmap[code] = name


def add_dotted(font, slanted):
    glyphs, cmap = font.getGlyphSet(), font.getBestCmap()
    dot = cmap[ord(".")]
    dot_left, _, dot_right, _ = box(glyphs, dot)
    drop = -0.24 * font["head"].unitsPerEm
    made = {}
    for code, letter in DOTTED.items():
        base = cmap[ord(letter)]
        left, _, right, _ = box(glyphs, base)
        # Under a slanted letter the dot sits a little to the left.
        lean = drop * 0.17 if slanted else 0
        middle = (left + right) / 2 - 0.43 * (dot_left + dot_right) + lean
        pen = TTGlyphPen(None)
        copy(glyphs, base, (1, 0, 0, 1, 0, 0), pen)
        copy(glyphs, dot, (0.86, 0, 0, 0.86, middle, drop), pen)
        made[code] = (pen.glyph(), font["hmtx"][base])
    for code, (glyph, metrics) in made.items():
        add(font, code, glyph, metrics)


def add_blessing(font, naskh):
    glyphs, name = naskh.getGlyphSet(), naskh.getBestCmap()[BLESSING]
    em = font["head"].unitsPerEm
    scale = 1.32 * em / naskh["head"].unitsPerEm
    left, bottom, right, top = box(glyphs, name)
    side = 0.05 * em
    pen = TTGlyphPen(None)
    where = (scale, 0, 0, scale, side - scale * left, 0.31 * em - scale * (bottom + top) / 2)
    copy(glyphs, name, where, pen)
    add(font, BLESSING, pen.glyph(), (round(scale * (right - left) + 2 * side), round(side)))


def add_opening_quotes(font):
    cmap = font.getBestCmap()
    joined = sorted({name for code, name in cmap.items() if chr(code).isalnum() or chr(code) in CLOSES_AFTER})
    addOpenTypeFeaturesFromString(
        font,
        f"""
        @joined = [{" ".join(joined)}];
        feature calt {{
          ignore sub @joined quotesingle';
          sub quotesingle' by quoteleft;
          ignore sub @joined quotedbl';
          sub quotedbl' by quotedblleft;
        }} calt;
        """,
    )


for style, weight in (("Regular", 580), ("SemiBold", 700), ("Italic", 580)):
    naskh = instantiateVariableFont(TTFont(originals / "NotoNaskhArabic[wght].ttf"), {"wght": weight})
    # Without the hour it was built, the same originals always give the same files.
    font = TTFont(originals / f"ProzaLibre-{style}.ttf", recalcTimestamp=False)
    add_dotted(font, style == "Italic")
    add_blessing(font, naskh)
    add_opening_quotes(font)
    subsetter = Subsetter(Options(hinting=False, layout_features=["*"], legacy_kern=True, name_IDs=["*"]))
    subsetter.populate(unicodes=KEEP)
    subsetter.subset(font)
    # The share picture is drawn by something that can't read woff2.
    for flavor in ("woff2", "woff") if style == "SemiBold" else ("woff2",):
        font.flavor = flavor
        font.save(here / f"proza-{style.lower()}.{flavor}")
