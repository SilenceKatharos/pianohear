"""Turns the letters used by the drawings into outlines, once and for all: images in a README cannot load fonts.

    python3 glyphs.py Jost.ttf GFSDidot-Regular.ttf > glyphs.json

Both fonts are under the SIL Open Font License: https://github.com/google/fonts (ofl/jost, ofl/gfsdidot).
"""
import json
import string
import sys

from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

LABELS = string.ascii_letters + string.digits + ' .,#()[]+-/:%\'éèêàç'
WORDMARK = ''.join(sorted(set('pianohear')))


def outlines(font, characters):
    """Outlines for a font size of 100, y pointing down."""
    scale = 100 / font['head'].unitsPerEm
    glyphs, names = font.getGlyphSet(), font.getBestCmap()
    result = {}
    for character in characters:
        glyph = glyphs[names[ord(character)]]
        pen = SVGPathPen(glyphs, ntos=lambda value: f'{value:.1f}'.rstrip('0').rstrip('.'))
        glyph.draw(TransformPen(pen, (scale, 0, 0, -scale, 0, 0)))
        result[character] = [round(glyph.width * scale, 1), pen.getCommands()]
    return result


label_font = instancer.instantiateVariableFont(TTFont(sys.argv[1]), {'wght': 500})
json.dump({'label': outlines(label_font, LABELS), 'wordmark': outlines(TTFont(sys.argv[2]), WORDMARK)},
          sys.stdout, indent=0)
