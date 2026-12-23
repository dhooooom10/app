import { render, screen } from '@testing-library/react-native';

import { useApp } from '@/state/store';
import { setupApp } from '@/test-utils/render';

import { keepLastWordsTogether, Text } from '../Text';

/** Round 12 (P3): headlines ended on one word alone at 360 px («خطوة / صغيرة اليوم.», "Every session builds the / habit."). */
const NBSP = '\u00A0';

/** The text a node draws, through nested components (the headline string is rendered by a small inner component). */
type Node = { children: (Node | string)[] };
const textOf = (node: Node): string => node.children.map((ch) => (typeof ch === 'string' ? ch : textOf(ch))).join('');

describe('headline line breaks', () => {
  it('keeps the last two words of a headline together', () => {
    expect(keepLastWordsTogether('Every session builds the habit.')).toBe(`Every session builds the${NBSP}habit.`);
    expect(keepLastWordsTogether('خطوة صغيرة اليوم.')).toBe(`خطوة صغيرة${NBSP}اليوم.`);
  });

  it('leaves short titles and long last words free to break', () => {
    expect(keepLastWordsTogether('Daily training')).toBe('Daily training');
    expect(keepLastWordsTogether('Rest')).toBe('Rest');
    expect(keepLastWordsTogether('Keep going with extraordinarily-long-words')).toBe('Keep going with extraordinarily-long-words');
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
    expect(textOf(screen.getByTestId('title'))).toBe(`A small step${NBSP}today.`);
    expect(textOf(screen.getByTestId('body'))).toBe('A small step today.');
  });

  /** Round 13 (P1): at large text a joined pair wider than the column broke inside a word ("wherev / er"). */
  it('lets the words break freely at large text sizes', async () => {
    setupApp({ lang: 'en' });
    useApp.setState((s) => ({ settings: { ...s.settings, textScale: 1.3 } }));
    await render(
      <Text variant="title" testID="title">
        Begin wherever feels easy.
      </Text>,
    );
    expect(textOf(screen.getByTestId('title'))).toBe('Begin wherever feels easy.');
  });
});
