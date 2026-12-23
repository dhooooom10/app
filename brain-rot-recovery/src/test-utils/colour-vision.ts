/**
 * Colour-vision helpers for tests: simulate protanopia, deuteranopia and tritanopia (Machado, Oliveira and Fernandes
 * 2009, full severity) on linear sRGB, then compare colours in CIELAB (CIE76 distance).
 */
type RGB = [number, number, number];

const toLinear = (hex: string): RGB =>
  [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  }) as RGB;

export const SIMULATIONS: Record<string, number[][] | null> = {
  normal: null,
  protanopia: [
    [0.152286, 1.052583, -0.204868],
    [0.114503, 0.786281, 0.099216],
    [-0.003882, -0.048116, 1.051998],
  ],
  deuteranopia: [
    [0.367322, 0.860646, -0.227968],
    [0.280085, 0.672501, 0.047413],
    [-0.01182, 0.04294, 0.968881],
  ],
  tritanopia: [
    [1.255528, -0.076749, -0.178779],
    [-0.078411, 0.930809, 0.147602],
    [0.004733, 0.691367, 0.3039],
  ],
};

const simulate = (c: RGB, m: number[][] | null): RGB =>
  m ? (m.map((row) => Math.min(1, Math.max(0, row[0] * c[0] + row[1] * c[1] + row[2] * c[2]))) as RGB) : c;

function lab([r, g, b]: RGB): RGB {
  const x = (0.4124564 * r + 0.3575761 * g + 0.1804375 * b) / 0.95047;
  const y = 0.2126729 * r + 0.7151522 * g + 0.072175 * b;
  const z = (0.0193339 * r + 0.119192 * g + 0.9503041 * b) / 1.08883;
  const f = (t: number) => (t > 216 / 24389 ? Math.cbrt(t) : ((24389 / 27) * t) / 116 + 16 / 116);
  return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))];
}

/** CIELAB distance between two hex colours, as seen with the given simulation (null: normal vision). */
export const colourDistance = (a: string, b: string, m: number[][] | null = null) => {
  const [p, q] = [lab(simulate(toLinear(a), m)), lab(simulate(toLinear(b), m))];
  return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
};

/** The smallest CIELAB distance between any two of the colours, under one simulation. */
export function closestPair(colours: Record<string, string>, m: number[][] | null) {
  const keys = Object.keys(colours);
  let worst = { d: Infinity, pair: '' };
  for (let i = 0; i < keys.length; i++)
    for (let j = i + 1; j < keys.length; j++) {
      const d = colourDistance(colours[keys[i]], colours[keys[j]], m);
      if (d < worst.d) worst = { d, pair: `${keys[i]}/${keys[j]}` };
    }
  return worst;
}
