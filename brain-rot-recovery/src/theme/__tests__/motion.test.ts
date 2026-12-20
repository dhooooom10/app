import { duration, springs } from '../motion';

describe('motion tokens', () => {
  it('follows the product timing scale', () => {
    expect(duration.fast).toBe(150);
    expect(duration.normal).toBe(250);
    expect(duration.appear).toBeGreaterThanOrEqual(400);
    expect(duration.appearSlow).toBeLessThanOrEqual(600);
    expect(duration.breatheIn).toBeGreaterThanOrEqual(4000);
    expect(duration.breatheOut).toBeLessThanOrEqual(6000);
  });

  it('uses springs that settle without visible overshoot', () => {
    for (const s of Object.values(springs)) {
      const ratio = s.damping / (2 * Math.sqrt(s.stiffness * s.mass));
      expect(ratio).toBeGreaterThanOrEqual(0.8);
    }
  });
});
