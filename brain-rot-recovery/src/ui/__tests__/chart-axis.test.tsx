import { fireEvent, screen } from '@testing-library/react-native';

import { renderUI, setupApp } from '@/test-utils/render';

import { BarChart } from '../Charts';

const DAYS = ['أربعاء', 'خميس', 'جمعة', 'سبت', 'أحد', 'اثنين', 'ثلاثاء'];
const layout = (width: number) => ({ nativeEvent: { layout: { x: 0, y: 0, width, height: 20 } } });

/** Axis labels are thinned out only when the widest one really does not fit a column. */
describe('chart axis', () => {
  beforeEach(() => setupApp({ lang: 'ar' }));

  async function chart(widest: number) {
    await renderUI(<BarChart title="دقائق التدريب" data={DAYS.map((label, i) => ({ label, value: i }))} />);
    // Seven columns in 296 px with 4 px gaps leave about 39 px each.
    await fireEvent(screen.getByTestId('axis-row'), 'layout', layout(296));
    await fireEvent(screen.getByTestId('axis-measure', { includeHiddenElements: true }), 'layout', layout(widest));
  }

  it('shows every Arabic weekday when the measured labels fit, although their letter count suggests otherwise', async () => {
    await chart(32);
    expect(screen.queryAllByTestId('axis-thin')).toHaveLength(0);
    for (const d of DAYS) expect(screen.getByText(d)).toBeTruthy();
  });

  it('reads the summary with the list separator of the language', async () => {
    await chart(32);
    expect(screen.getByRole('image').props.accessibilityLabel).toContain('أربعاء 0، خميس 1');
    setupApp({ lang: 'en' });
    await renderUI(<BarChart title="Minutes" data={['Mon', 'Tue'].map((label, i) => ({ label, value: i + 2, spoken: `${i + 2} minutes` }))} />);
    expect(screen.getByRole('image').props.accessibilityLabel).toBe('Minutes: Mon 2 minutes, Tue 3 minutes');
  });

  it('shows every other label when the widest one does not fit', async () => {
    await chart(60);
    expect(screen.queryAllByTestId('axis-thin')).toHaveLength(7);
    expect(screen.getByText('ثلاثاء')).toBeTruthy();
    expect(screen.queryByText('اثنين')).toBeNull();
  });
});
