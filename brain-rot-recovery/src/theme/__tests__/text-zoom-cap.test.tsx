import { render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { updateSettings } from '@/state/store';
import type { TextScale } from '@/state/models';
import { setupApp } from '@/test-utils/render';
import { appliedTextScale, MAX_TEXT_ZOOM, useTextZoom } from '@/theme';
import { Text } from '@/ui';

/**
 * Round 15 (P3-3): in-app Extra large on top of system 2× drew text at 2.6×, where words broke and titles were cut.
 * In-app size × system size now stops at 2× (WCAG's 200%); below that the in-app sizes work as before.
 */
const { Dimensions } = jest.requireActual<typeof import('react-native')>('react-native');

function Zoom() {
  return <Text testID="zoom">{String(useTextZoom())}</Text>;
}

async function at(fontScale: number, textScale: TextScale) {
  const before = Dimensions.get('window');
  Dimensions.set({ window: { ...before, fontScale }, screen: { ...before, fontScale } });
  try {
    setupApp({ lang: 'en' });
    updateSettings({ textScale });
    const view = await render(
      <>
        <Text testID="body">x</Text>
        <Zoom />
      </>,
    );
    const out = {
      body: StyleSheet.flatten(screen.getByTestId('body').props.style).fontSize as number,
      zoom: Number(screen.getByTestId('zoom').props.children),
    };
    await view.unmount();
    return out;
  } finally {
    Dimensions.set({ window: before, screen: before });
  }
}

describe('combined text size', () => {
  it('keeps the in-app size whole while the total stays within 2x', () => {
    expect(appliedTextScale(1.3, 1)).toBe(1.3);
    expect(appliedTextScale(1.3, 1.5)).toBe(1.3);
    expect(appliedTextScale(1.15, 1.7)).toBe(1.15);
  });

  it('lowers the in-app size so the total is never above 2x', () => {
    for (const fs of [1, 1.12, 1.35, 1.5, 1.786, 2, 2.6, 3.1])
      for (const ts of [1, 1.15, 1.3]) expect(appliedTextScale(ts, fs) * Math.min(fs, 2)).toBeLessThanOrEqual(MAX_TEXT_ZOOM + 1e-9);
    expect(appliedTextScale(1.3, 2)).toBe(1);
  });

  it('draws text and reports the zoom with the cap', async () => {
    const normal = await at(1, 1);
    expect(await at(1, 1.3)).toEqual({ body: Math.round(normal.body * 1.3), zoom: 1.3 });
    // System 2x: Extra large adds nothing, and the zoom the layouts use is 2, not 2.6.
    expect(await at(2, 1.3)).toEqual({ body: normal.body, zoom: 2 });
    expect((await at(1.786, 1.3)).zoom).toBeCloseTo(2, 5);
  });
});
