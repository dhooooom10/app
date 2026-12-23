"""Writes src/ui/advance.generated.ts: text widths (in em) of the app font, IBM Plex Sans Arabic, per weight.

Used to check, before drawing, whether a word fits its column at the current text size (src/ui/fit.ts). Three tables:
- ADVANCE: the advance width of each character (for an Arabic letter, its isolated form).
- ARABIC_FORMS: each joining Arabic letter's isolated, initial, medial and final widths, so src/ui/fit.ts can pick the
  form a letter takes from its neighbours, as the text engine does.
- SHAPED: the exact width of every Arabic word in the app's titles, labels and options (Arabic copy of four words or
  fewer, the Today headlines and the game names), shaped by HarfBuzz, the engine Chrome and Android use. Contextual
  alternates and kerning (for example «ري») make a shaped word up to 9% wider than its letters' forms add up to, so
  fitted titles use these widths, and other Arabic words take a margin in src/ui/fit.ts.

Run: pip install fonttools uharfbuzz && python3 scripts/advance-widths.py
Run it again whenever Arabic titles, labels or game names change; src/ui/__tests__/arabic-widths.test.ts fails until then.
"""

import glob
import re
from pathlib import Path

import uharfbuzz as hb
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parent.parent
WEIGHTS = {
    'regular': 'IBMPlexSansArabic_400Regular.ttf',
    'medium': 'IBMPlexSansArabic_500Medium.ttf',
    'semibold': 'IBMPlexSansArabic_600SemiBold.ttf',
    'bold': 'IBMPlexSansArabic_700Bold.ttf',
}
# Printable ASCII, typographic punctuation used in the copy, and the Arabic letters, digits and punctuation.
CHARS = [chr(c) for c in range(0x20, 0x7F)]
CHARS += list('\u00A0\u00B7\u2013\u2018\u2019\u201C\u201D\u2026\u2011\u00D7\u00AB\u00BB')
CHARS += [chr(c) for c in range(0x0621, 0x064B)] + [chr(c) for c in range(0x0660, 0x066A)]
CHARS += list('\u060C\u061B\u061F\u066A\u0671\u067E\u0686\u06A4\u06AF\u06CC')
# Not in the font: drawn by a fallback font at about the width of the hyphen it stands for.
STAND_IN = {'\u2011': '-'}
# Arabic joining (Unicode ArabicShaping.txt). Right-joining letters connect only to the letter before them.
ARABIC_RIGHT = '\u0622\u0623\u0624\u0625\u0627\u0629\u062F\u0630\u0631\u0632\u0648\u0671'
ARABIC_DUAL = ''.join(chr(c) for c in range(0x0626, 0x064B) if chr(c) not in ARABIC_RIGHT and c != 0x0640) + '\u067E\u0686\u06A4\u06AF\u06CC'
FORMS = ('isol', 'init', 'medi', 'fina')
# Weights of the fitted text: titles and headlines are bold; headings, tiles and options semibold.
SHAPED_WEIGHTS = ('semibold', 'bold')
ARABIC = re.compile('[\u0600-\u06FF]')


def feature_maps(font):
    """For each of init, medi, fina and isol: the glyph each glyph becomes under that feature."""
    maps = {tag: {} for tag in FORMS}
    gsub = font['GSUB'].table if 'GSUB' in font else None
    if not gsub:
        return maps
    for rec in gsub.FeatureList.FeatureRecord:
        if rec.FeatureTag not in maps:
            continue
        for li in rec.Feature.LookupListIndex:
            lookup = gsub.LookupList.Lookup[li]
            for sub in lookup.SubTable:
                if lookup.LookupType == 7:
                    sub = sub.ExtSubTable
                mapping = getattr(sub, 'mapping', None)
                if mapping:
                    maps[rec.FeatureTag].update(mapping)
    return maps


def widths(path):
    font = TTFont(path)
    upm = font['head'].unitsPerEm
    cmap = font.getBestCmap()
    hmtx = font['hmtx']
    maps = feature_maps(font)
    em = lambda glyph: round(hmtx[glyph][0] / upm, 3)
    advance, forms = {}, {}
    for ch in CHARS:
        glyph = cmap.get(ord(STAND_IN.get(ch, ch)))
        if glyph is None:
            continue
        joining = ch in ARABIC_DUAL or ch in ARABIC_RIGHT
        advance[ch] = em(maps['isol'].get(glyph, glyph)) if joining else em(glyph)
        if joining:
            forms[ch] = [em(maps[tag].get(glyph, glyph)) for tag in FORMS]
    return advance, forms


def fitted_arabic_words():
    """Arabic words of the app's titles, labels and options: copy of four words or fewer, headlines and game names."""
    literals = lambda p: re.findall(r"'((?:[^'\\\n]|\\.)*)'", (ROOT / p).read_text(encoding='utf-8'))
    texts = [t for t in literals('src/i18n/ar.ts') if len(t.split()) <= 4]
    texts += literals('src/content/messages.ts')
    for path in glob.glob(str(ROOT / 'src' / 'games' / '*' / 'strings.ts')):
        texts += re.findall(r"name: '([^']+)'", Path(path).read_text(encoding='utf-8'))
    return sorted({w for t in texts for w in re.split(r'[\s\u00A0]+', t) if ARABIC.search(w)})


def shaped(path, words):
    face = hb.Face(hb.Blob.from_file_path(str(path)))
    font = hb.Font(face)
    out = {}
    for word in words:
        buf = hb.Buffer()
        buf.add_str(word)
        buf.guess_segment_properties()
        hb.shape(font, buf, {})
        out[word] = round(sum(p.x_advance for p in buf.glyph_positions) / face.upem, 3)
    return out


def main():
    fonts = {w: ROOT / 'assets' / 'fonts' / f for w, f in WEIGHTS.items()}
    tables = {w: widths(p) for w, p in fonts.items()}
    chars = [ch for ch in CHARS if all(ch in t[0] for t in tables.values())]
    arabic = [ch for ch in chars if ch in tables['regular'][1]]
    words = fitted_arabic_words()
    shapes = {w: shaped(fonts[w], words) for w in SHAPED_WEIGHTS}
    lines = [
        '// Generated by scripts/advance-widths.py from assets/fonts (IBM Plex Sans Arabic). Do not edit by hand.',
        '// Widths in em. ADVANCE: each character (Arabic letters in their isolated form). ARABIC_FORMS: isolated, initial,',
        '// medial and final widths of each joining letter. SHAPED: Arabic words of titles and labels, shaped by HarfBuzz.',
        '',
        f'export const ADVANCE_CHARS = {js_string("".join(chars))};',
        '',
        'export const ADVANCE = {',
    ]
    for w, (advance, _) in tables.items():
        lines.append(f'  {w}: [{",".join(f"{advance[ch]:g}" for ch in chars)}],')
    lines += ['} as const;', '', f'export const ARABIC_RIGHT_JOINING = {js_string(ARABIC_RIGHT)};', '']
    lines += [f'export const ARABIC_FORM_CHARS = {js_string("".join(arabic))};', '', '/** Per letter: isolated, initial, medial, final. */']
    lines.append('export const ARABIC_FORMS = {')
    for w, (_, forms) in tables.items():
        lines.append(f'  {w}: [{",".join(f"{v:g}" for ch in arabic for v in forms[ch])}],')
    lines += ['} as const;', '', f'export const SHAPED_WEIGHTS = [{", ".join(repr(w) for w in SHAPED_WEIGHTS)}] as const;', '']
    lines.append('/** Per word: its shaped width in each of SHAPED_WEIGHTS. */')
    lines.append('export const SHAPED: Record<string, readonly number[]> = {')
    for word in words:
        lines.append(f"  '{word}': [{', '.join(f'{shapes[w][word]:g}' for w in SHAPED_WEIGHTS)}],")
    lines += ['};', '']
    (ROOT / 'src' / 'ui' / 'advance.generated.ts').write_text('\n'.join(lines), encoding='utf-8')
    print(f'{len(chars)} characters, {len(arabic)} joining letters x {len(tables)} weights; {len(words)} shaped words x {len(SHAPED_WEIGHTS)} weights')


def js_string(s):
    out = []
    for ch in s:
        if ch in "\\'":
            out.append('\\' + ch)
        elif ord(ch) > 0x7E or ord(ch) < 0x20:
            out.append(f'\\u{ord(ch):04X}')
        else:
            out.append(ch)
    return "'" + ''.join(out) + "'"


if __name__ == '__main__':
    main()
