import { render, screen } from '@testing-library/react-native';

import { updateSettings } from '@/state/store';
import { setupApp } from '@/test-utils/render';

import { Button } from '../Button';

describe('Button with reduce motion', () => {
  it('keeps a disabled button visibly dimmed', async () => {
    setupApp({ lang: 'en' });
    updateSettings({ reduceMotion: true });
    await render(<Button label="Start" onPress={() => {}} disabled testID="b" />);
    const flat = [screen.getByTestId('b').props.style].flat(Infinity).filter(Boolean);
    const opacities = flat.map((s: { opacity?: number }) => s.opacity).filter((o: number | undefined) => o !== undefined);
    // The last opacity wins; it must still be the dimmed one.
    expect(opacities[opacities.length - 1]).toBeCloseTo(0.45);
  });
});
