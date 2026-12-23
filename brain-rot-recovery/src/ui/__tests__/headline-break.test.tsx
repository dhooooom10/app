import { render, screen } from '@testing-library/react-native';

import { setupApp } from '@/test-utils/render';

import { keepLastWordsTogether, Text } from '../Text';

/** Round 12 (P3): headlines ended on one word alone at 360 px («خطوة / صغيرة اليوم.», "Every session builds the / habit."). */
const NBSP = '\u00A0';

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
    expect(screen.getByTestId('title').props.children).toBe(`A small step${NBSP}today.`);
    expect(screen.getByTestId('body').props.children).toBe('A small step today.');
  });
});
