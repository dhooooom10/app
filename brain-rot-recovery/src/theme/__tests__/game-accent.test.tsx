import { render } from '@testing-library/react-native';
import { Text } from 'react-native';

import { setupApp } from '@/test-utils/render';
import { AccentSkillContext, palettes, useTheme } from '@/theme';

function Probe() {
  const { c } = useTheme();
  return <Text testID="probe">{[c.primary, c.primarySoft, c.onPrimary].join(' ')}</Text>;
}

describe('accent inside a game', () => {
  beforeEach(() => setupApp({ lang: 'en' }));

  it('keeps the app primary outside a game', async () => {
    const view = await render(<Probe />);
    const p = palettes.light;
    expect(view.getByTestId('probe').props.children).toBe([p.primary, p.primarySoft, p.onPrimary].join(' '));
  });

  it('gives primary the category button pair inside a game, so no game draws in the main button colour', async () => {
    const view = await render(
      <AccentSkillContext.Provider value="memory">
        <Probe />
      </AccentSkillContext.Provider>,
    );
    const p = palettes.light;
    expect(view.getByTestId('probe').props.children).toBe([p.skillAction.memory, p.skillSoft.memory, p.onSkillAction].join(' '));
  });
});
