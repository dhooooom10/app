import { memo } from 'react';
import Svg, { Circle, G, Path, Polygon, Rect } from 'react-native-svg';

export const SHAPES = ['circle', 'square', 'triangle', 'diamond', 'star', 'hexagon', 'cross', 'heart', 'pentagon', 'moon'] as const;
export type ShapeKind = (typeof SHAPES)[number] | 'ring' | 'arrow';

interface Props {
  kind: ShapeKind;
  color: string;
  size: number;
  /** Degrees, clockwise. For `ring` it is the direction of the gap; for `arrow` the pointing direction (0 = up). */
  rotation?: number;
  /** Outline instead of fill. */
  outline?: boolean;
  /** Relative size inside its box (0..1). */
  scale?: number;
  strokeWidth?: number;
}

const STAR =
  '50,6 61,38 95,38 67,58 78,92 50,71 22,92 33,58 5,38 39,38';
const HEX = '50,5 89,27 89,73 50,95 11,73 11,27';
const PENT = '50,6 94,38 77,92 23,92 6,38';

function ShapeBase({ kind, color, size, rotation = 0, outline = false, scale = 0.84, strokeWidth = 7 }: Props) {
  const fill = outline ? 'none' : color;
  const stroke = outline ? color : 'none';
  const s = scale;
  const t = `translate(50 50) rotate(${rotation}) scale(${s}) translate(-50 -50)`;
  let body: React.ReactNode;
  switch (kind) {
    case 'circle':
      body = <Circle cx={50} cy={50} r={44} fill={fill} stroke={stroke} strokeWidth={strokeWidth} />;
      break;
    case 'square':
      body = <Rect x={8} y={8} width={84} height={84} rx={10} fill={fill} stroke={stroke} strokeWidth={strokeWidth} />;
      break;
    case 'triangle':
      body = <Polygon points="50,6 95,90 5,90" fill={fill} stroke={stroke} strokeWidth={strokeWidth} strokeLinejoin="round" />;
      break;
    case 'diamond':
      body = <Polygon points="50,4 94,50 50,96 6,50" fill={fill} stroke={stroke} strokeWidth={strokeWidth} strokeLinejoin="round" />;
      break;
    case 'star':
      body = <Polygon points={STAR} fill={fill} stroke={stroke} strokeWidth={strokeWidth} strokeLinejoin="round" />;
      break;
    case 'hexagon':
      body = <Polygon points={HEX} fill={fill} stroke={stroke} strokeWidth={strokeWidth} strokeLinejoin="round" />;
      break;
    case 'pentagon':
      body = <Polygon points={PENT} fill={fill} stroke={stroke} strokeWidth={strokeWidth} strokeLinejoin="round" />;
      break;
    case 'cross':
      body = <Path d="M36 8h28v28h28v28H64v28H36V64H8V36h28z" fill={fill} stroke={stroke} strokeWidth={strokeWidth} strokeLinejoin="round" />;
      break;
    case 'heart':
      body = (
        <Path
          d="M50 90 C20 68 6 52 6 32 C6 17 18 8 31 8 C40 8 46 13 50 20 C54 13 60 8 69 8 C82 8 94 17 94 32 C94 52 80 68 50 90Z"
          fill={fill}
          stroke={stroke}
          strokeWidth={strokeWidth}
        />
      );
      break;
    case 'moon':
      body = <Path d="M62 6 A44 44 0 1 0 94 70 A36 36 0 1 1 62 6Z" fill={fill} stroke={stroke} strokeWidth={strokeWidth} />;
      break;
    case 'ring':
      // Landolt ring: a circle with a gap; rotation 0 = gap at the top.
      body = (
        <Path
          d="M58.3 9.1 A42 42 0 1 1 41.7 9.1"
          fill="none"
          stroke={color}
          strokeWidth={16}
          strokeLinecap="butt"
        />
      );
      break;
    case 'arrow':
      body = <Path d="M50 6 L90 50 H64 V94 H36 V50 H10 Z" fill={fill} stroke={stroke} strokeWidth={strokeWidth} strokeLinejoin="round" />;
      break;
  }
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" accessible={false}>
      <G transform={t}>{body}</G>
    </Svg>
  );
}

export const Shape = memo(ShapeBase);
