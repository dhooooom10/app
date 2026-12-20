import { memo } from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

export type TabIconName = 'today' | 'games' | 'progress' | 'wellness' | 'profile';

/** The five arcs of the daily plan ring, as drawn on Today (72° slots with a small gap). */
const PLAN_ARCS = [
  'M13.18 3.58A8.5 8.5 0 0 1 19.64 8.27',
  'M20.37 10.52A8.5 8.5 0 0 1 17.90 18.11',
  'M15.99 19.51A8.5 8.5 0 0 1 8.01 19.51',
  'M6.10 18.11A8.5 8.5 0 0 1 3.63 10.52',
  'M4.36 8.27A8.5 8.5 0 0 1 10.82 3.58',
];

/**
 * Tab bar icons drawn in the app's own geometry instead of a stock set:
 * Today is the plan ring, Games are the category shapes, Progress is a rising line, Wellness is a sprout.
 * The selected tab fills its inner shapes, so the selection is not shown by colour alone.
 */
function TabIconBase({ name, color, size = 26, focused = false }: { name: TabIconName; color: string; size?: number; focused?: boolean }) {
  const fill = focused ? color : 'none';
  const line = { stroke: color, strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' };
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" accessible={false} importantForAccessibility="no">
      {name === 'today' ? (
        <>
          {PLAN_ARCS.map((d) => (
            <Path key={d} d={d} {...line} />
          ))}
          <Circle cx={12} cy={12} r={focused ? 3.6 : 2.6} fill={fill} stroke={color} strokeWidth={2} />
        </>
      ) : name === 'games' ? (
        <>
          <Circle cx={7} cy={7} r={3.6} {...line} fill={fill} />
          <Rect x={13.4} y={3.4} width={7.2} height={7.2} rx={1.8} {...line} fill={fill} />
          <Path d="M7 13.4 L10.8 20.4 H3.2 Z" {...line} fill={fill} />
          <Path d="M17 13.2 L20.8 17 L17 20.8 L13.2 17 Z" {...line} fill={fill} />
        </>
      ) : name === 'progress' ? (
        <>
          <Path d="M3.5 20.5 H20.5" {...line} />
          <Path d="M5 16 L10 11 L13.5 13.5 L19 6.5" {...line} />
          <Circle cx={5} cy={16} r={1.9} {...line} fill={fill} />
          <Circle cx={10} cy={11} r={1.9} {...line} fill={fill} />
          <Circle cx={19} cy={6.5} r={1.9} {...line} fill={fill} />
        </>
      ) : name === 'wellness' ? (
        <>
          {/* A sprout: recovery that grows slowly. */}
          <Path d="M12 21 V11.5" {...line} />
          <Path d="M12 15 C7.6 15 5 12.4 5 8 C9.4 8 12 10.6 12 15 Z" {...line} fill={fill} />
          <Path d="M12 11.5 C12 7.1 14.6 4.5 19 4.5 C19 8.9 16.4 11.5 12 11.5 Z" {...line} fill={fill} />
        </>
      ) : (
        <>
          <Circle cx={12} cy={8.4} r={3.6} {...line} fill={fill} />
          <Path d="M5 20.5 A7 7 0 0 1 19 20.5" {...line} />
        </>
      )}
    </Svg>
  );
}

export const TabIcon = memo(TabIconBase);
