import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import { StyleSheet } from 'react-native';

import { useApp } from '@/state/store';
import { lightScheme } from '@/theme/palette.generated';
import { setupApp, tick } from '@/test-utils/render';

/** The profile name is the app's only text field: it needs a visible edge, a focus state and a saved confirmation. */
jest.setTimeout(30_000);

describe('profile name field', () => {
  it('shows a 3:1 edge, a teal edge while typing, and "Saved" after editing ends', async () => {
    setupApp({ lang: 'en' });
    await renderRouter('./src/app', { initialUrl: '/profile' });
    await tick(300);
    const field = () => screen.getByTestId('profile-name');
    const border = () => StyleSheet.flatten(field().props.style).borderColor;

    expect(border()).toBe(lightScheme.trackStrong);
    await fireEvent(field(), 'focus');
    expect(border()).toBe(lightScheme.primary);

    await fireEvent.changeText(field(), '  Sam  ');
    expect(screen.queryByTestId('profile-name-saved')).toBeNull();
    await fireEvent(field(), 'endEditing');
    await fireEvent(field(), 'blur');
    expect(useApp.getState().profile.displayName).toBe('Sam');
    expect(screen.getByTestId('profile-name-saved')).toHaveTextContent('Saved');
    expect(border()).toBe(lightScheme.trackStrong);

    // The note goes away on its own.
    await tick(2100);
    expect(screen.queryByTestId('profile-name-saved')).toBeNull();
  });

  it('says nothing when the name did not change', async () => {
    setupApp({ lang: 'en' });
    await renderRouter('./src/app', { initialUrl: '/profile' });
    await tick(300);
    await fireEvent(screen.getByTestId('profile-name'), 'focus');
    await fireEvent(screen.getByTestId('profile-name'), 'blur');
    expect(screen.queryByTestId('profile-name-saved')).toBeNull();
  });
});
