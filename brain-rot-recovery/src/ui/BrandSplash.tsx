import { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, useColorScheme, useWindowDimensions, type LayoutChangeEvent } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedProps, useAnimatedStyle, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { APP_NAME } from '@/constants/brand';
import { bezier, duration, markColors, palettes } from '@/theme';

import { flat, MARK_STROKES, polyline, TaglinePaths, WordmarkPaths, type MarkKey } from './Brand';
import geometry from './brandMark.json';
import { playSound } from './sound';

/**
 * The opening of the app: the animated MIND RESET logo, drawn over the app while it loads.
 *
 * - reveal (first launch): the app's former five-segment ring folds into the brain, the blue segment fades away,
 *   then the wordmark arrives; with the sound logo. 1.5 s.
 * - short (every later launch): the brain draws itself on, stroke after stroke. 0.48 s.
 * - reduced (reduce motion, from the system or the in-app setting): the finished logo fades in (0.15 s) and holds.
 *
 * Every version starts on an empty frame in the native splash's colour (the native splash shows the background only),
 * so the hand-over has no cut. A tap skips to the end. The splash leaves once the animation is over and the app is
 * ready underneath; if the app needs longer, the finished logo stays until it is.
 * Same timings and curves as the brand's Lottie files (mind-reset-brand/motion).
 */
export type SplashVariant = 'reveal' | 'short' | 'reduced';

/**
 * Which version plays: none yet while the stored settings load (the empty frame), the fade with reduce motion (system
 * or in-app), the full reveal the first time (not onboarded yet), the short one after that.
 */
export function chooseSplash(o: {
  status: 'loading' | 'ready' | 'error';
  onboarded: boolean;
  revealSeen: boolean;
  reduceSystem: boolean;
  reduceInApp: boolean;
}): SplashVariant | null {
  if (o.status === 'loading') return null;
  if (o.reduceSystem || o.reduceInApp) return 'reduced';
  return o.status === 'ready' && !o.onboarded && !o.revealSeen ? 'reveal' : 'short';
}

const T = geometry.timing;
const MARK_W = geometry.mark.strokeWidth;
const RING_W = geometry.reveal.ringWidth;

const SHORT = (MARK_STROKES.length - 1) * T.short.stagger + T.short.draw;

/**
 * How long each version stays before it leaves, in ms. The reduced one fades in over `reduced` (150 ms) and then holds
 * still for as long as the short one runs, so it reads as a calm logo, not a blink.
 */
export const SPLASH_LENGTH: Record<SplashVariant, number> = {
  reveal: T.wordsIn + T.wordsFor,
  short: SHORT,
  reduced: SHORT,
};

const TO = Object.fromEntries(MARK_STROKES.map((k) => [k, flat(geometry.mark.strokes[k])])) as Record<MarkKey, number[]>;
const FROM = Object.fromEntries(MARK_STROKES.map((k) => [k, flat(geometry.reveal.from[k])])) as Record<MarkKey, number[]>;
const STATIC = Object.fromEntries(MARK_STROKES.map((k) => [k, polyline(TO[k])])) as Record<MarkKey, string>;
const LOGIC = flat(geometry.reveal.logic);

/** Cumulative lengths along a flat polyline, for trimming it. */
function lengths(xy: number[]): number[] {
  const out = [0];
  for (let i = 2; i < xy.length; i += 2) out.push(out[out.length - 1] + Math.hypot(xy[i] - xy[i - 2], xy[i + 1] - xy[i - 1]));
  return out;
}
const TO_LEN = Object.fromEntries(MARK_STROKES.map((k) => [k, lengths(TO[k])])) as Record<MarkKey, number[]>;
const LOGIC_LEN = lengths(LOGIC);

/**
 * A CSS cubic-bezier curve as a worklet: the motion tokens' curves (theme/motion `bezier`), evaluated per frame here.
 * x(t) is monotonic for these control points (x1, x2 within 0..1), so bisection finds t for x.
 */
function cubic([x1, y1, x2, y2]: readonly [number, number, number, number]) {
  return (x: number): number => {
    'worklet';
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    const at = (a: number, b: number, t: number) => 3 * a * t * (1 - t) * (1 - t) + 3 * b * t * t * (1 - t) + t * t * t;
    let lo = 0;
    let hi = 1;
    for (let i = 0; i < 24; i++) {
      const mid = (lo + hi) / 2;
      if (at(x1, x2, mid) < x) lo = mid;
      else hi = mid;
    }
    return at(y1, y2, (lo + hi) / 2);
  };
}

const out = cubic(bezier.out);
const inOut = cubic(bezier.inOut);
const exit = cubic(bezier.exit);

function clamp01(x: number): number {
  'worklet';
  return x < 0 ? 0 : x > 1 ? 1 : x;
}

/** The part of a polyline between fractions s and e of its length (a Lottie trim path). */
function trimmed(xy: number[], len: number[], s: number, e: number): string {
  'worklet';
  const total = len[len.length - 1];
  const a = s * total;
  const b = e * total;
  let d = '';
  for (let i = 0; i < len.length - 1; i++) {
    const l0 = len[i];
    const l1 = len[i + 1];
    if (l1 < a || l0 > b) continue;
    const seg = l1 - l0 || 1;
    const t0 = Math.max(0, (a - l0) / seg);
    const t1 = Math.min(1, (b - l0) / seg);
    const x = xy[2 * i];
    const y = xy[2 * i + 1];
    const dx = xy[2 * i + 2] - x;
    const dy = xy[2 * i + 3] - y;
    if (!d) d = `M${(x + dx * t0).toFixed(2)} ${(y + dy * t0).toFixed(2)}`;
    d += `L${(x + dx * t1).toFixed(2)} ${(y + dy * t1).toFixed(2)}`;
  }
  return d || 'M0 0';
}

/** Point-by-point blend of two polylines with the same number of points. */
function blend(a: number[], b: number[], p: number): string {
  'worklet';
  let d = '';
  for (let i = 0; i < a.length; i += 2) d += `${i ? 'L' : 'M'}${(a[i] + (b[i] - a[i]) * p).toFixed(2)} ${(a[i + 1] + (b[i + 1] - a[i + 1]) * p).toFixed(2)}`;
  return d;
}

const AnimatedPath = Animated.createAnimatedComponent(Path);

function Stroke({ k, index, variant, t, color }: { k: MarkKey; index: number; variant: SplashVariant; t: SharedValue<number>; color: string }) {
  const from = FROM[k];
  const to = TO[k];
  const len = TO_LEN[k];
  const start = T.starts[k];
  const animated = useAnimatedProps(() => {
    if (variant === 'reveal') {
      const p = inOut(clamp01((t.value - start) / T.fold));
      return { d: blend(from, to, p), strokeWidth: RING_W + (MARK_W - RING_W) * p, strokeOpacity: 1 };
    }
    // short: each stroke draws on from its start, `stagger` after the one before
    const t0 = index * T.short.stagger;
    const e = out(clamp01((t.value - t0) / T.short.draw));
    return { d: trimmed(to, len, 0, e), strokeWidth: MARK_W, strokeOpacity: e > 0 ? out(clamp01((t.value - t0) / T.short.fade)) : 0 };
  });
  if (variant === 'reduced') {
    return <Path d={STATIC[k]} stroke={color} strokeWidth={MARK_W} strokeLinecap="round" strokeLinejoin="round" fill="none" />;
  }
  return <AnimatedPath animatedProps={animated} stroke={color} strokeLinecap="round" strokeLinejoin="round" fill="none" />;
}

/** The fifth (Logic, blue) segment of the former ring: trims toward its middle and fades while the others fold. */
function LogicStroke({ t, color }: { t: SharedValue<number>; color: string }) {
  const start = T.starts.logic;
  const animated = useAnimatedProps(() => {
    const q = exit(clamp01((t.value - start) / T.exit));
    return { d: trimmed(LOGIC, LOGIC_LEN, q / 2, 1 - q / 2), strokeOpacity: q < 1 ? 1 - q : 0 };
  });
  return <AnimatedPath animatedProps={animated} stroke={color} strokeWidth={RING_W} strokeLinecap="round" strokeLinejoin="round" fill="none" />;
}

export function BrandSplash({
  variant,
  appReady,
  sound,
  onDone,
  onLayout,
}: {
  /** null while the version is not known yet (the stored settings are still loading): the empty first frame. */
  variant: SplashVariant | null;
  appReady: boolean;
  /** Play the sound logo with the reveal (the in-app Sounds setting; the phone's silent switch is respected). */
  sound: boolean;
  onDone: () => void;
  /** First layout: the splash covers the screen, so the native splash can be hidden. */
  onLayout?: (e: LayoutChangeEvent) => void;
}) {
  // The native splash follows the system appearance, so the splash does too (not the in-app theme setting).
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const c = palettes[scheme];
  const colors = markColors(c);
  const { width, height } = useWindowDimensions();
  const t = useSharedValue(0);
  const leave = useSharedValue(1);
  const [finished, setFinished] = useState(false);
  const onDoneRef = useRef(onDone);
  useEffect(() => {
    onDoneRef.current = onDone;
  }, [onDone]);

  useEffect(() => {
    if (!variant) return;
    const length = SPLASH_LENGTH[variant];
    t.set(withTiming(length, { duration: length, easing: Easing.linear }));
    const done = setTimeout(() => setFinished(true), length);
    const chime = variant === 'reveal' && sound && Platform.OS !== 'web' ? setTimeout(() => playSound('logo'), T.soundAt) : undefined;
    return () => {
      clearTimeout(done);
      if (chime) clearTimeout(chime);
    };
  }, [variant, sound, t]);

  useEffect(() => {
    if (!finished || !appReady) return;
    const ms = variant === 'reveal' ? duration.normal : duration.fast;
    leave.set(withTiming(0, { duration: ms, easing: Easing.bezier(...bezier.out) }));
    const gone = setTimeout(() => onDoneRef.current(), ms);
    return () => clearTimeout(gone);
  }, [finished, appReady, variant, leave]);

  const skip = () => {
    if (!variant) return;
    cancelAnimation(t);
    t.set(SPLASH_LENGTH[variant]);
    setFinished(true);
  };

  // Layout of the brand splash (mind-reset-brand/motion/splash-reveal.mp4): the mark 42.6 % of the width, its centre at
  // 41 % of the height, the wordmark and tagline under it at 122 % of the mark's width.
  const mark = Math.min(width * 0.426, height * 0.3, 240);
  const markTop = height * 0.41 - mark / 2;
  const wordsWidth = mark * (560 / 460);
  const wordsHeight = (wordsWidth / geometry.words.width) * geometry.words.height;

  const markStyle = useAnimatedStyle(() => {
    if (variant === 'short') return { opacity: 1 };
    const fade = variant === 'reduced' ? T.reduced : T.hold;
    return { opacity: out(clamp01(t.value / fade)) };
  });
  const wordsStyle = useAnimatedStyle(() => {
    const at = variant === 'reveal' ? T.wordsIn : variant === 'short' ? (MARK_STROKES.length - 1) * T.short.stagger : 0;
    const len = variant === 'reveal' ? T.wordsFor : variant === 'short' ? T.short.draw : T.reduced;
    const e = out(clamp01((t.value - at) / len));
    return { opacity: e, transform: [{ translateY: variant === 'reveal' ? mark * 0.035 * (1 - e) : 0 }] };
  });
  const rootStyle = useAnimatedStyle(() => ({ opacity: leave.value }));

  return (
    <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: c.bg }, rootStyle]} onLayout={onLayout} testID="brand-splash">
      <Pressable style={StyleSheet.absoluteFill} onPress={skip} accessible accessibilityRole="image" accessibilityLabel={APP_NAME}>
        {variant ? (
          <>
            <Animated.View style={[{ position: 'absolute', top: markTop, left: (width - mark) / 2, width: mark, height: mark }, markStyle]}>
              <Svg width={mark} height={mark} viewBox="0 0 100 100">
                {variant === 'reveal' ? <LogicStroke t={t} color={colors.logic} /> : null}
                {MARK_STROKES.map((k, i) => (
                  <Stroke key={k} k={k} index={i} variant={variant} t={t} color={colors[k]} />
                ))}
              </Svg>
            </Animated.View>
            <Animated.View
              style={[{ position: 'absolute', top: markTop + mark * 1.139, left: (width - wordsWidth) / 2, width: wordsWidth, height: wordsHeight }, wordsStyle]}
            >
              <Svg width={wordsWidth} height={wordsHeight} viewBox={`0 0 ${geometry.words.width} ${geometry.words.height}`}>
                <WordmarkPaths color={c.text} />
                <TaglinePaths color={c.textMuted} />
              </Svg>
            </Animated.View>
          </>
        ) : null}
      </Pressable>
    </Animated.View>
  );
}
