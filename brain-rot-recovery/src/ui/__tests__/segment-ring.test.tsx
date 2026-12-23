import { render } from '@testing-library/react-native';

import { setupApp } from '@/test-utils/render';
import { lightScheme } from '@/theme/palette.generated';

import { SegmentRing } from '../CategoryArt';

/** Today's ring at 0 of 4: the next exercise shows a thin line of its colour, so the day reads as ready, not empty. */
const argb = (hex: string) => String(0xff000000 + parseInt(hex.slice(1), 16));
// react-native-svg stores a stroke as { type: 0, payload: ARGB }.
const strokes = (json: string) => [...json.matchAll(/"stroke":\{"type":0,"payload":(\d+)\},"strokeWidth":(\d+)/g)].map((m) => `${m[1]}@${m[2]}`);

describe('SegmentRing', () => {
  beforeEach(() => setupApp({ lang: 'en' }));

  it('draws the next exercise as a thin line of its colour over the pending track', async () => {
    const memory = lightScheme.skill.memory;
    const segs = [
      { color: memory, pending: lightScheme.trackStrong, done: false, next: true },
      { color: lightScheme.skill.logic, pending: lightScheme.trackStrong, done: false },
    ];
    const view = await render(<SegmentRing segments={segs} size={124} stroke={13} />);
    const s = strokes(JSON.stringify(view.toJSON()));
    expect(s).toContain(`${argb(lightScheme.trackStrong)}@13`);
    expect(s).toContain(`${argb(memory)}@5`);
    expect(s).not.toContain(`${argb(lightScheme.skill.logic)}@5`);
  });

  it('draws nothing extra when no exercise is next', async () => {
    const segs = [{ color: lightScheme.skill.memory, pending: lightScheme.trackStrong, done: true }];
    const view = await render(<SegmentRing segments={[...segs, ...segs]} size={124} stroke={13} />);
    expect(strokes(JSON.stringify(view.toJSON())).filter((x) => x.endsWith('@5'))).toHaveLength(0);
  });
});
