import { render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { HEADLINES, headlineFor } from '@/content/messages';
import { GameShell } from '@/games/GameShell';
import { registeredGames } from '@/games/registry';
import type { TextScale } from '@/state/models';
import { updateSettings } from '@/state/store';
import { renderUI, setupApp } from '@/test-utils/render';
import { contentWidth, Text } from '@/ui';
import { emWidth, FIT_SAFETY, joinLastWordsIfFits, sizeForColumn, unbreakable } from '@/ui/fit';

/**
 * Round 14 (P1): titles broke inside a word at large text ("Your minute / s.", «باسترا / حة», "Shape / Classificatio /
 * n"). A title is now fitted to its column at the size it is drawn: no unbreakable piece (a word, or two words joined
 * so the title does not end on one word alone) may be wider than the column.
 */
jest.setTimeout(60_000);

const { Dimensions } = jest.requireActual<typeof import('react-native')>('react-native');

/** Zooms people use: the app's sizes (1, 1.15, 1.3) on their own, and with the system size up to 2x. */
const ZOOMS: [fontScale: number, textScale: TextScale][] = [
  [1, 1],
  [1, 1.15],
  [1.2, 1],
  [1, 1.3],
  [1.35, 1],
  [1.2, 1.15],
  [1.5, 1],
  [2, 1],
  [2, 1.3],
];
const WIDTHS = [360, 390, 430];

/** The Today headline's column, as the Today screen lays it out (ring beside the text below 1.4x, above it from 1.4x). */
function todayColumn(width: number, zoom: number) {
  return zoom >= 1.4 ? contentWidth(width) : contentWidth(width) - (width < 380 ? 108 : 124) - 24;
}
/** The game intro title's column (hero padding inside the screen; glyph beside it below 1.15x, above it from 1.15x). */
function introColumn(width: number, zoom: number) {
  const inner = contentWidth(width) - 32;
  return zoom >= 1.15 - 1e-6 ? inner : inner - 84;
}

async function drawn(text: string, lang: 'en' | 'ar', width: number, fontScale: number, textScale: TextScale, column: number) {
  const before = Dimensions.get('window');
  Dimensions.set({ window: { ...before, width, fontScale }, screen: { ...before, width, fontScale } });
  try {
    setupApp({ lang });
    if (textScale !== 1) updateSettings({ textScale });
    const view = await render(
      <Text variant="title" column={column} testID="t">
        {text}
      </Text>,
    );
    const node = screen.getByTestId('t');
    const out = { shown: String(node.props.children), px: (StyleSheet.flatten(node.props.style).fontSize as number) * Math.min(fontScale, 2) };
    await view.unmount();
    return out;
  } finally {
    Dimensions.set({ window: before, screen: before });
  }
}

/** Every piece the line cannot break inside fits the column at the drawn size. */
function expectWhole(shown: string, px: number, column: number, label: string) {
  for (const piece of unbreakable(shown)) {
    const w = emWidth(piece, 'bold') * px * FIT_SAFETY;
    if (w > column) throw new Error(`${label}: "${piece}" is ${Math.round(w)} px in a ${column} px column`);
  }
}

describe('titles fitted to their column', () => {
  const lines = (lang: 'en' | 'ar') => Object.values(HEADLINES).flatMap((h) => h[lang]);

  it('serves Today headlines with plain spaces (the title decides what it can join)', () => {
    for (const state of Object.keys(HEADLINES) as (keyof typeof HEADLINES)[]) {
      for (const lang of ['en', 'ar'] as const) {
        for (let d = 1; d <= 28; d++) expect(headlineFor(`2026-02-${String(d).padStart(2, '0')}`, state, lang)).not.toMatch(/\u00A0/);
      }
    }
  });

  /** What the title draws: the size on screen (theme size x system size), shrunk to fit, then the join if it fits. */
  function fitted(text: string, fs: number, ts: TextScale, col: number) {
    const px = Math.round(26 * ts) * Math.min(fs, 2);
    const size = sizeForColumn(text, px, col, 'bold');
    return { shown: joinLastWordsIfFits(text, size, col, 'bold'), px: size };
  }

  it('never breaks a Today headline inside a word, at any width and text size', () => {
    for (const lang of ['en', 'ar'] as const) {
      for (const line of lines(lang)) {
        for (const width of WIDTHS) {
          for (const [fs, ts] of ZOOMS) {
            const col = todayColumn(width, Math.min(fs, 2) * ts);
            const { shown, px } = fitted(line, fs, ts, col);
            expectWhole(shown, px, col, `${lang} ${width}px ${fs}x${ts}`);
          }
        }
      }
    }
  });

  it('never breaks a game name inside a word on its intro, at any width and text size', () => {
    for (const game of registeredGames()) {
      for (const lang of ['en', 'ar'] as const) {
        const name = (game.strings as Record<'en' | 'ar', { name: string }>)[lang].name;
        for (const width of [360, 430]) {
          for (const [fs, ts] of ZOOMS) {
            const col = introColumn(width, Math.min(fs, 2) * ts);
            const { shown, px } = fitted(name, fs, ts, col);
            expectWhole(shown, px, col, `${game.id} ${lang} ${width}px ${fs}x${ts}`);
          }
        }
      }
    }
  });

  it('draws what the fitting rule says (the title component follows it)', async () => {
    for (const [text, lang, width, fs, ts, col] of [
      ['Your pace. Your minutes.', 'en', 360, 1, 1.3, todayColumn(360, 1.3)],
      ['انتهيت لليوم. استمتع باستراحة.', 'ar', 360, 1, 1.15, todayColumn(360, 1.15)],
      ['Shape Classification', 'en', 360, 2, 1, introColumn(360, 2)],
      ['No Rush Challenge', 'en', 360, 1, 1.15, introColumn(360, 1.15)],
      ['Every session builds the habit.', 'en', 390, 1.35, 1, contentWidth(390)],
    ] as const) {
      const got = await drawn(text, lang, width, fs, ts, col);
      expect(got).toEqual(fitted(text, fs, ts, col));
    }
  });

  it('still keeps the last two words together when they fit', async () => {
    const { shown } = await drawn('Every session builds the habit.', 'en', 360, 1, 1, contentWidth(360));
    expect(shown).toBe('Every session builds the\u00A0habit.');
    const ar = await drawn('خطوة صغيرة اليوم.', 'ar', 360, 1, 1, contentWidth(360));
    expect(ar.shown).toBe('خطوة صغيرة\u00A0اليوم.');
  });

  it('keeps the words apart when the pair would not fit (the round-14 case)', async () => {
    // "Your minutes." at 1.3x in the 196 px column beside the ring at 360 px.
    const { shown, px } = await drawn('Your pace. Your minutes.', 'en', 360, 1, 1.3, 196);
    expect(shown).toBe('Your pace. Your minutes.');
    expect(px).toBe(34); // 26 × 1.3: no word needs a smaller size
  });

  it('shrinks a title only as far as its longest word needs', async () => {
    // "Classification" at 2x in the full-width intro hero at 360 px.
    const col = introColumn(360, 2);
    const { px } = await drawn('Shape Classification', 'en', 360, 2, 1, col);
    expect(px).toBeLessThan(52);
    expect(px).toBe(sizeForColumn('Shape Classification', 52, col, 'bold'));
    expect(px).toBeGreaterThan(40);
  });

  it('does not join short titles or two-word names', () => {
    expect(joinLastWordsIfFits('Daily training', 26, 328, 'bold')).toBe('Daily training');
    expect(joinLastWordsIfFits('Rest', 26, 328, 'bold')).toBe('Rest');
  });

  it('applies to titles only, not to body text', async () => {
    setupApp({ lang: 'en' });
    await render(
      <>
        <Text variant="title" testID="title">
          A small step today.
        </Text>
        <Text testID="body">A small step today.</Text>
      </>,
    );
    expect(screen.getByTestId('title').props.children).toBe('A small step\u00A0today.');
    expect(screen.getByTestId('body').props.children).toBe('A small step today.');
  });
});

describe('game intro hero at large text', () => {
  async function intro(fontScale: number, textScale: TextScale) {
    const before = Dimensions.get('window');
    Dimensions.set({ window: { ...before, width: 360, fontScale }, screen: { ...before, width: 360, fontScale } });
    setupApp({ lang: 'en' });
    if (textScale !== 1) updateSettings({ textScale });
    const view = await renderUI(<GameShell gameId="shape-sort" level={2} context="free" onComplete={jest.fn()} onExit={jest.fn()} />);
    const glyph = StyleSheet.flatten(screen.getByTestId('game-intro-glyph').props.style);
    const title = screen.getByTestId('game-intro-title');
    const out = { glyph, title: { text: String(title.props.children), style: StyleSheet.flatten(title.props.style) } };
    await view.unmount();
    Dimensions.set({ window: before, screen: before });
    return out;
  }

  it('keeps the glyph beside the title at normal text', async () => {
    const { glyph, title } = await intro(1, 1);
    expect(glyph.position).toBe('absolute');
    expect(title.style.marginEnd).toBe(84);
  });

  it("moves the glyph above the title from the app's Large size, so the name has the full width", async () => {
    for (const [fs, ts] of [
      [1, 1.15],
      [1, 1.3],
      [2, 1],
    ] as const) {
      const { glyph, title } = await intro(fs, ts);
      expect(glyph.position).toBeUndefined();
      expect(title.style.marginEnd).toBe(0);
      expectWhole(title.text, (title.style.fontSize as number) * Math.min(fs, 2), introColumn(360, fs * ts), `shape-sort ${fs}x${ts}`);
    }
  });
});
