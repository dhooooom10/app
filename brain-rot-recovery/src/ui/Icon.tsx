import { memo } from 'react';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';

import { useT } from '@/i18n';
import { useTheme } from '@/theme';

import { ICONS, type IconName } from './iconData';

export type { IconName } from './iconData';

/** Icons that point in a reading direction and must be mirrored in RTL. */
const DIRECTIONAL = new Set<IconName>(['chevronLeft', 'chevronRight', 'arrowLeft', 'arrowRight', 'logOut']);

interface Props {
  name: IconName;
  size?: number;
  color?: string;
  strokeWidth?: number;
  /** Force-disable mirroring (e.g. arrows that mean physical left/right in a game). */
  physical?: boolean;
}

function IconBase({ name, size = 22, color, strokeWidth = 2, physical = false }: Props) {
  const { c } = useTheme();
  const { rtl } = useT();
  const stroke = color ?? c.text;
  const flip = rtl && !physical && DIRECTIONAL.has(name);
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={stroke}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      style={flip ? { transform: [{ scaleX: -1 }] } : undefined}
      accessible={false}
      importantForAccessibility="no"
    >
      {ICONS[name].map(([tag, attrs], i) => {
        const a = attrs as Record<string, string>;
        switch (tag) {
          case 'path':
            return <Path key={i} d={a.d} />;
          case 'circle':
            return <Circle key={i} cx={a.cx} cy={a.cy} r={a.r} />;
          case 'rect':
            return <Rect key={i} x={a.x} y={a.y} width={a.width} height={a.height} rx={a.rx} ry={a.ry} />;
          case 'line':
            return <Line key={i} x1={a.x1} y1={a.y1} x2={a.x2} y2={a.y2} />;
          default:
            return null;
        }
      })}
    </Svg>
  );
}

export const Icon = memo(IconBase);
