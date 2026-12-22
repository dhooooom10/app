import { fireEvent, screen } from '@testing-library/react-native';

import { renderUI, setupApp } from '@/test-utils/render';

import { Screen } from '../Screen';
import { Text } from '../Text';

const layout = (height: number) => ({ nativeEvent: { layout: { x: 0, y: 0, width: 360, height } } });

/** The fade above a sticky footer hints that more is below, so it only shows while there is more below. */
describe('Screen footer fade', () => {
  beforeEach(() => setupApp({ lang: 'en' }));

  async function page() {
    await renderUI(
      <Screen testID="scr" footer={<Text>Continue</Text>}>
        <Text>Body</Text>
      </Screen>,
    );
    return screen.getByTestId('scr-scroll');
  }

  it('hides the fade when the content fits above the footer', async () => {
    const scroll = await page();
    await fireEvent(scroll, 'layout', layout(500));
    // 48 px of the content height is the bottom padding.
    await fireEvent(scroll, 'contentSizeChange', 360, 520);
    expect(screen.queryByTestId('scroll-fade')).toBeNull();
  });

  it('shows the fade while content continues below, and hides it at the end', async () => {
    const scroll = await page();
    await fireEvent(scroll, 'layout', layout(500));
    await fireEvent(scroll, 'contentSizeChange', 360, 1000);
    expect(screen.getByTestId('scroll-fade')).toBeTruthy();
    await fireEvent.scroll(scroll, { nativeEvent: { contentOffset: { x: 0, y: 460 } } });
    expect(screen.queryByTestId('scroll-fade')).toBeNull();
    await fireEvent.scroll(scroll, { nativeEvent: { contentOffset: { x: 0, y: 100 } } });
    expect(screen.getByTestId('scroll-fade')).toBeTruthy();
  });
});
