import { screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { lightScheme } from '@/theme/palette.generated';
import { renderUI, setupApp } from '@/test-utils/render';

import { OptionCard } from '../OptionCard';

/** An unselected choice still needs an outline that reads at 3:1 (WCAG 1.4.11), not the hairline border colour. */
describe('OptionCard radio', () => {
  beforeEach(() => setupApp({ lang: 'en' }));

  it('outlines an unselected radio with trackStrong', async () => {
    await renderUI(<OptionCard title="Adult" selected={false} onPress={jest.fn()} testID="opt" />);
    const style = StyleSheet.flatten(screen.getByTestId('opt-radio').props.style);
    expect(style.borderColor).toBe(lightScheme.trackStrong);
    expect(style.borderColor).not.toBe(lightScheme.border);
  });
});
