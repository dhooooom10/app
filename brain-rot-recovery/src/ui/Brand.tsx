import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { APP_NAME } from '@/constants/brand';
import { SKILLS } from '@/core/types';
import { useTheme } from '@/theme';

import { Text } from './Text';

/**
 * Brand mark: a ring of five segments, one per skill, closing into a whole.
 * Static on purpose (no restart arrow): the "reset" is the ring being complete.
 */
export function BrandRing({ size = 22, stroke = 3.4 }: { size?: number; stroke?: number }) {
  const { c } = useTheme();
  const r = (size - stroke) / 2;
  const cx = size / 2;
  const span = 72;
  // Visible gap of 12° plus the angle the two round caps add, so segments never touch.
  const gap = 12 + (stroke / r) * (180 / Math.PI);
  return (
    <Svg width={size} height={size} accessible={false}>
      {SKILLS.map((s, i) => {
        const a0 = ((-90 + i * span + gap / 2) * Math.PI) / 180;
        const a1 = ((-90 + (i + 1) * span - gap / 2) * Math.PI) / 180;
        return (
          <Path
            key={s}
            d={`M${cx + r * Math.cos(a0)} ${cx + r * Math.sin(a0)} A${r} ${r} 0 0 1 ${cx + r * Math.cos(a1)} ${cx + r * Math.sin(a1)}`}
            stroke={c.skill[s]}
            strokeWidth={stroke}
            strokeLinecap="round"
            fill="none"
          />
        );
      })}
    </Svg>
  );
}

/** Wordmark: the name is Latin in every language, so tracking is allowed here (never on Arabic). */
export function BrandWordmark({ size = 15 }: { size?: number }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }} accessible accessibilityRole="header" accessibilityLabel={APP_NAME}>
      <BrandRing size={Math.round(size * 1.45)} />
      <Text variant="bodyStrong" style={{ fontSize: size, lineHeight: Math.round(size * 1.4), letterSpacing: size * 0.12, writingDirection: 'ltr' }}>
        {APP_NAME}
      </Text>
    </View>
  );
}
