import { memo } from 'react';
import { View } from 'react-native';

import { useTheme } from '@/theme';

import { Shape } from '../kit';
import type { Figure } from './engine';

/** Dice-like positions (fractions of the panel) for 1..5 marks; all are mirror-symmetric. */
const POSITIONS: Record<number, [number, number][]> = {
  1: [[0.5, 0.5]],
  2: [
    [0.28, 0.5],
    [0.72, 0.5],
  ],
  3: [
    [0.5, 0.27],
    [0.27, 0.73],
    [0.73, 0.73],
  ],
  4: [
    [0.28, 0.28],
    [0.72, 0.28],
    [0.28, 0.72],
    [0.72, 0.72],
  ],
  5: [
    [0.25, 0.25],
    [0.75, 0.25],
    [0.5, 0.5],
    [0.25, 0.75],
    [0.75, 0.75],
  ],
};
const MARK = { 1: 0.62, 2: 0.4, 3: 0.38, 4: 0.38, 5: 0.32 } as Record<number, number>;
const SIZE_FACTOR = [0.55, 0.78, 1];

function FigurePanelBase({ figure, size }: { figure: Figure; size: number }) {
  const { c } = useTheme();
  const m = Math.round(size * MARK[figure.count] * SIZE_FACTOR[figure.size]);
  return (
    <View style={{ width: size, height: size }}>
      {POSITIONS[figure.count].map(([x, y], i) => (
        <View key={i} style={{ position: 'absolute', left: x * size - m / 2, top: y * size - m / 2 }}>
          <Shape kind={figure.kind} color={c.figure[figure.color]} size={m} rotation={figure.rotation} scale={0.9} />
        </View>
      ))}
    </View>
  );
}

export const FigurePanel = memo(FigurePanelBase);
