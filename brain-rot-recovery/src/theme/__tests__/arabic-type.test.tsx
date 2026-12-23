import { render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { setupApp } from '@/test-utils/render';
import { Text } from '@/ui';

/** Arabic chart labels are weekday names, not digits: they get the Arabic caption size (14), English keeps 13. */
describe('chart label size', () => {
  it.each([
    ['ar', 14],
    ['en', 13],
  ] as const)('%s: axis labels are %i px', async (lang, size) => {
    setupApp({ lang });
    await render(
      <Text variant="axis" testID="axis">
        x
      </Text>,
    );
    expect(StyleSheet.flatten(screen.getByTestId('axis').props.style).fontSize).toBe(size);
  });
});
