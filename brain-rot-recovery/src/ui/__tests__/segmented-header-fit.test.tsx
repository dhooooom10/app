import { fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { setupApp } from '@/test-utils/render';
import { Header, Segmented } from '@/ui';
import { emWidth, FIT_SAFETY, unbreakable } from '@/ui/fit';

/**
 * Round 15 (P2-1): from about 1.8x system text, words still broke inside where the fit helper was not used: segmented
 * options ("Syste / m", "Senior / s", «مراهقون») and header titles ("Achievement / s" at 2x on 360 px).
 */
const { Dimensions } = jest.requireActual<typeof import('react-native')>('react-native');

async function at<T>(fontScale: number, lang: 'en' | 'ar', fn: () => Promise<T>): Promise<T> {
  const before = Dimensions.get('window');
  Dimensions.set({ window: { ...before, width: 360, fontScale }, screen: { ...before, width: 360, fontScale } });
  try {
    setupApp({ lang });
    return await fn();
  } finally {
    Dimensions.set({ window: before, screen: before });
  }
}
const px = (node: { props: Record<string, unknown> }, fontScale: number) =>
  (StyleSheet.flatten(node.props.style as never) as { fontSize: number }).fontSize * fontScale;
const widest = (text: string, weight: 'semibold') => Math.max(...unbreakable(text).map((w) => emWidth(w, weight)));

const OPTIONS = {
  en: ['Light', 'Dark', 'System'],
  ar: ['مراهقون', 'بالغون', 'كبار السن'],
};

describe('segmented options and header titles at large text', () => {
  for (const lang of ['en', 'ar'] as const)
    for (const fontScale of [1.786, 2])
      it(`segmented options keep every word whole (${lang}, ${fontScale}x, 360 px)`, async () => {
        await at(fontScale, lang, async () => {
          const view = await render(
            <Segmented testID="seg" options={OPTIONS[lang].map((label) => ({ value: label, label }))} value={OPTIONS[lang][0]} onChange={() => {}} />,
          );
          // A Settings card: screen column 328 px minus the card's 16 px padding on each side.
          await fireEvent(screen.getByTestId('seg'), 'layout', { nativeEvent: { layout: { width: 296, height: 60 } } });
          const cell = (296 - 2 * 3 - 3 * 2) / 3 - 2 * 6 - 2 * 1.5;
          const sizes = new Set<number>();
          for (const label of OPTIONS[lang]) {
            const node = screen.getByText(label);
            sizes.add(px(node, fontScale));
            expect(widest(label, 'semibold') * px(node, fontScale) * FIT_SAFETY).toBeLessThanOrEqual(cell);
          }
          expect(sizes.size).toBe(1);
          await view.unmount();
        });
      });

  it('segmented options are untouched at the normal size', async () => {
    await at(1, 'en', async () => {
      const view = await render(<Segmented testID="seg" options={OPTIONS.en.map((label) => ({ value: label, label }))} value="Light" onChange={() => {}} />);
      await fireEvent(screen.getByTestId('seg'), 'layout', { nativeEvent: { layout: { width: 296, height: 48 } } });
      expect(px(screen.getByText('System'), 1)).toBe(15);
      await view.unmount();
    });
  });

  for (const fontScale of [1.786, 2])
    it(`header title "Achievements" keeps its word whole (${fontScale}x, 360 px)`, async () => {
      await at(fontScale, 'en', async () => {
        const view = await render(<Header title="Achievements" />);
        const node = screen.getByTestId('header-title');
        expect(String(node.props.children)).toBe('Achievements');
        expect(emWidth('Achievements', 'semibold') * px(node, fontScale) * FIT_SAFETY).toBeLessThanOrEqual(360 - 2 * 8 - 2 * 48);
        await view.unmount();
      });
    });
});
