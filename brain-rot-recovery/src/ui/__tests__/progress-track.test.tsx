import { screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { lightScheme } from '@/theme/palette.generated';
import { renderUI, setupApp } from '@/test-utils/render';

import { ProgressBar } from '../Progress';

/** An empty bar still reads as a bar: its track uses the `track` token, not the near-invisible surfaceAlt. */
describe('ProgressBar track', () => {
  beforeEach(() => setupApp({ lang: 'en' }));

  it('draws the empty part in the track colour unless a screen gives its own', async () => {
    await renderUI(<ProgressBar value={0} testID="bar" />);
    expect(StyleSheet.flatten(screen.getByTestId('bar').props.style).backgroundColor).toBe(lightScheme.track);
  });

  it('keeps a screen-specific track', async () => {
    await renderUI(<ProgressBar value={0.5} track={lightScheme.wellnessSoft} testID="bar" />);
    expect(StyleSheet.flatten(screen.getByTestId('bar').props.style).backgroundColor).toBe(lightScheme.wellnessSoft);
  });
});
