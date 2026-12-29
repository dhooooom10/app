import { memo } from 'react';
import Svg, { Circle, G, Line, Polygon, Rect, Text as SvgText } from 'react-native-svg';

import { fixedColors, useTheme } from '@/theme';

import { useGameAccent } from '../kit/accent';

import type { Grid } from './engine';

interface Props {
  grid: Grid;
  cell: number;
  /** The removed block, drawn hatched with a "?" until `reveal`. */
  hole?: { row: number; col: number; k: number } | null;
  reveal?: boolean;
}

/**
 * Coloured grid drawn in physical coordinates (never mirrored in RTL), so the
 * pieces always match the grid. Colours 3 and 4 carry a white mark so the
 * puzzle does not depend on colour alone.
 */
function GridViewBase({ grid, cell, hole, reveal }: Props) {
  const { c } = useTheme();
  const accent = useGameAccent();
  const palette = [c.game.blue, c.game.orange, c.game.gray, c.game.pink];
  const n = grid.length;
  const size = n * cell;
  const pad = Math.max(1.5, cell * 0.06);
  const inHole = (r: number, col: number) =>
    !!hole && r >= hole.row && r < hole.row + hole.k && col >= hole.col && col < hole.col + hole.k;

  const cells = grid.flatMap((row, r) =>
    row.map((v, col) => {
      if (inHole(r, col) && !reveal) return null;
      const x = col * cell;
      const y = r * cell;
      const cx = x + cell / 2;
      const cy = y + cell / 2;
      const m = cell * 0.17;
      return (
        <G key={`${r}-${col}`}>
          <Rect x={x + pad} y={y + pad} width={cell - 2 * pad} height={cell - 2 * pad} rx={cell * 0.12} fill={palette[v]} />
          {v === 2 ? <Circle cx={cx} cy={cy} r={m} fill={fixedColors.white} /> : null}
          {v === 3 ? <Polygon points={`${cx},${cy - m * 1.3} ${cx + m * 1.3},${cy} ${cx},${cy + m * 1.3} ${cx - m * 1.3},${cy}`} fill={fixedColors.white} /> : null}
        </G>
      );
    }),
  );

  let holeArt = null;
  if (hole) {
    const x0 = hole.col * cell + pad;
    const y0 = hole.row * cell + pad;
    const s = hole.k * cell - 2 * pad;
    const step = cell * 0.35;
    const hatch = [];
    if (!reveal) {
      // Diagonal hatching clipped to the square by computing each segment's ends.
      for (let o = step; o < 2 * s; o += step) {
        hatch.push(
          <Line
            key={o}
            x1={x0 + Math.min(o, s)}
            y1={y0 + Math.max(0, o - s)}
            x2={x0 + Math.max(0, o - s)}
            y2={y0 + Math.min(o, s)}
            stroke={c.border}
            strokeWidth={1.5}
          />,
        );
      }
    }
    holeArt = (
      <G>
        {!reveal ? <Rect x={x0} y={y0} width={s} height={s} rx={cell * 0.12} fill={c.surfaceAlt} /> : null}
        {hatch}
        <Rect x={x0} y={y0} width={s} height={s} rx={cell * 0.12} fill="none" stroke={accent.color} strokeWidth={2.5} strokeDasharray={reveal ? undefined : '6 4'} />
        {!reveal ? (
          <SvgText x={x0 + s / 2} y={y0 + s / 2 + cell * 0.32} fontSize={cell * 0.9} fontWeight="bold" fill={accent.color} textAnchor="middle">
            ?
          </SvgText>
        ) : null}
      </G>
    );
  }

  return (
    <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      {cells}
      {holeArt}
    </Svg>
  );
}

export const GridView = memo(GridViewBase);
