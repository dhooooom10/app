#!/usr/bin/env node
/**
 * MIND RESET palette, Direction B "Geometric Calm".
 *
 *   node scripts/palette.mjs
 *
 * Colours are designed in OKLCH (perceptually even steps) and written out as HEX,
 * which React Native renders everywhere. Outputs:
 *   src/theme/palette.generated.ts   ramps 50–900 + dark/light semantic schemes
 *   docs/design/CONTRAST.md          WCAG contrast table for every text/UI pair
 * Edit the specs below, never the generated files.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

// ── OKLCH → sRGB HEX (with chroma reduction into the sRGB gamut) ─────────────
function oklchToLinear(L, C, h) {
  const a = C * Math.cos((h * Math.PI) / 180);
  const b = C * Math.sin((h * Math.PI) / 180);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}
const inGamut = (rgb) => rgb.every((v) => v >= -1e-4 && v <= 1 + 1e-4);
const encode = (v) => {
  const x = Math.min(1, Math.max(0, v));
  return x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055;
};
export function oklch(L, C, h) {
  let c = C;
  let lin = oklchToLinear(L, c, h);
  while (!inGamut(lin) && c > 0) {
    c = Math.max(0, c - 0.002);
    lin = oklchToLinear(L, c, h);
  }
  const hex = lin.map((v) => Math.round(encode(v) * 255).toString(16).padStart(2, '0')).join('');
  return { hex: `#${hex.toUpperCase()}`, css: `oklch(${L} ${+c.toFixed(3)} ${h})` };
}

// ── WCAG 2.x contrast ────────────────────────────────────────────────────────
function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function contrast(a, b) {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

// ── Ramps 50–900: one hue per family, chroma tapers toward the extremes ──────
const STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900];
const LIGHTNESS = [0.97, 0.93, 0.87, 0.8, 0.72, 0.64, 0.55, 0.46, 0.36, 0.26];
const FAMILIES = {
  navy: { h: 262, c: 0.045, note: 'Deep Navy: backgrounds, surfaces, text (neutral family)' },
  teal: { h: 185, c: 0.13, note: 'Neural Teal: primary action (no category shares it)' },
  lime: { h: 128, c: 0.15, note: 'Signal Lime: Focus category' },
  purple: { h: 300, c: 0.2, note: 'Electric Purple: Memory category, brand accent' },
  amber: { h: 78, c: 0.16, note: 'Energy Amber: rewards only (XP, streak, badges)' },
  azure: { h: 245, c: 0.14, note: 'Logic category' },
  coral: { h: 42, c: 0.15, note: 'Speed category (peach, so a low score never reads as an alarm)' },
  pearl: { h: 85, c: 0.035, note: 'Soft White / Deep Focus category' },
  mist: { h: 210, c: 0.08, note: 'Digital Wellness (cooler, calmer)' },
  rose: { h: 350, c: 0.08, note: 'Gentle "miss" colour for mistakes (never alarm red)' },
};
const ramps = {};
for (const [name, f] of Object.entries(FAMILIES)) {
  ramps[name] = {};
  STEPS.forEach((step, i) => {
    const L = LIGHTNESS[i];
    const taper = Math.sin(Math.PI * Math.min(1, Math.max(0, (L - 0.12) / 0.9))) ** 0.7;
    ramps[name][step] = oklch(L, +(f.c * taper).toFixed(3), f.h);
  });
}

// ── Semantic schemes ─────────────────────────────────────────────────────────
// Dark is the primary scheme: people often train at night, tired, in a dim room.
const INK = [0.2, 0.03, 262];
const spec = {
  dark: {
    bg: INK,
    surface: [0.245, 0.032, 262],
    surfaceAlt: [0.29, 0.035, 262],
    border: [0.36, 0.03, 262],
    // The empty part of a progress bar: visible on bg and on cards (about 1.6:1), but quieter than any control.
    track: [0.38, 0.03, 262],
    // Non-text marks that must read at 3:1: pending plan segments, unselected radio outlines.
    trackStrong: [0.56, 0.03, 262],
    text: [0.96, 0.012, 90],
    textMuted: [0.78, 0.02, 90],
    textInverse: INK,
    primary: [0.8, 0.13, 185],
    primarySoft: [0.31, 0.05, 190],
    onPrimary: INK,
    accent: [0.84, 0.14, 78],
    accentSoft: [0.32, 0.05, 78],
    success: [0.82, 0.13, 160],
    successSoft: [0.31, 0.05, 165],
    danger: [0.74, 0.12, 25],
    dangerSoft: [0.31, 0.05, 25],
    miss: [0.79, 0.07, 350],
    missSoft: [0.3, 0.035, 350],
    warning: [0.84, 0.14, 78],
    wellness: [0.83, 0.07, 210],
    wellnessSoft: [0.29, 0.035, 215],
    wellnessBg: [0.205, 0.028, 228],
    onWellness: INK,
    // Category foreground on surfaces (labels, icons, progress).
    skill: { focus: [0.86, 0.15, 128], memory: [0.76, 0.15, 300], logic: [0.78, 0.12, 245], speed: [0.78, 0.13, 42], deep: [0.9, 0.03, 85] },
    // Category tint behind small badges.
    skillSoft: { focus: [0.31, 0.05, 128], memory: [0.3, 0.06, 300], logic: [0.3, 0.05, 245], speed: [0.3, 0.05, 42], deep: [0.3, 0.02, 85] },
    // Flat saturated blocks (tiles, challenge card, game header) with ink on top.
    skillBlock: { focus: [0.86, 0.15, 128], memory: [0.72, 0.17, 300], logic: [0.76, 0.12, 245], speed: [0.77, 0.13, 42], deep: [0.9, 0.03, 85] },
    onSkillBlock: INK,
    // A filled button in a category screen: in dark, the bright block with ink, like the primary button.
    skillAction: { focus: [0.86, 0.15, 128], memory: [0.72, 0.17, 300], logic: [0.76, 0.12, 245], speed: [0.77, 0.13, 42], deep: [0.9, 0.03, 85] },
    onSkillAction: INK,
    // Badge tiers (achievements only): gold is the reward amber.
    tier: { bronze: [0.68, 0.085, 56], silver: [0.86, 0.02, 250], gold: [0.84, 0.14, 78] },
    tierSoft: { bronze: [0.31, 0.04, 50], silver: [0.31, 0.012, 250], gold: [0.32, 0.05, 78] },
    // Game stimuli. Telling them apart is often the task, so every pair stays at least 20 apart in CIELAB for normal
    // vision and under protanopia, deuteranopia and tritanopia (tested); lightness carries what hue cannot. Each also
    // keeps 3:1 against the play background and both card surfaces (Colour Focus draws words in them).
    game: {
      red: [0.68, 0.2, 23],
      blue: [0.75, 0.13, 252],
      green: [0.88, 0.16, 131],
      orange: [0.78, 0.16, 72],
      purple: [0.59, 0.2, 300],
      teal: [0.89, 0.14, 199],
      pink: [0.64, 0.2, 338],
      gray: [0.75, 0.01, 262],
    },
    // Pattern Recognition figures. Telling them apart is the task, so they stay apart (CIELAB distance 20 or more) for
    // normal vision and under protanopia, deuteranopia and tritanopia (tested); blue is the Logic category colour.
    figure: {
      blue: [0.78, 0.12, 245],
      orange: [0.76, 0.16, 55],
      purple: [0.6, 0.19, 295],
      teal: [0.6, 0.1, 180],
      red: [0.58, 0.17, 27],
    },
  },
  light: {
    bg: [0.975, 0.008, 90],
    surface: [0.995, 0.003, 90],
    surfaceAlt: [0.94, 0.01, 90],
    border: [0.88, 0.012, 90],
    track: [0.84, 0.012, 90],
    trackStrong: [0.62, 0.012, 90],
    text: [0.24, 0.035, 262],
    textMuted: [0.46, 0.025, 262],
    textInverse: [0.985, 0.005, 90],
    primary: [0.5, 0.1, 190],
    primarySoft: [0.93, 0.035, 190],
    onPrimary: [0.99, 0.004, 90],
    accent: [0.53, 0.12, 65],
    accentSoft: [0.94, 0.045, 80],
    success: [0.5, 0.11, 160],
    successSoft: [0.93, 0.04, 160],
    danger: [0.53, 0.16, 25],
    dangerSoft: [0.94, 0.03, 25],
    miss: [0.52, 0.09, 350],
    missSoft: [0.94, 0.025, 350],
    warning: [0.53, 0.12, 65],
    wellness: [0.48, 0.07, 215],
    wellnessSoft: [0.93, 0.025, 215],
    wellnessBg: [0.965, 0.012, 215],
    onWellness: [0.99, 0.004, 90],
    skill: { focus: [0.5, 0.13, 128], memory: [0.5, 0.17, 300], logic: [0.5, 0.13, 250], speed: [0.53, 0.12, 42], deep: [0.47, 0.04, 70] },
    skillSoft: { focus: [0.94, 0.04, 128], memory: [0.94, 0.035, 300], logic: [0.94, 0.03, 245], speed: [0.94, 0.03, 42], deep: [0.94, 0.015, 85] },
    skillBlock: { focus: [0.86, 0.15, 128], memory: [0.72, 0.17, 300], logic: [0.76, 0.12, 245], speed: [0.77, 0.13, 42], deep: [0.88, 0.035, 85] },
    onSkillBlock: INK,
    // In light, every filled button is a deep tone with light text (primary, category, wellness): one treatment.
    skillAction: { focus: [0.5, 0.13, 128], memory: [0.5, 0.17, 300], logic: [0.5, 0.13, 250], speed: [0.53, 0.12, 42], deep: [0.47, 0.04, 70] },
    onSkillAction: [0.99, 0.004, 90],
    tier: { bronze: [0.42, 0.07, 52], silver: [0.5, 0.02, 262], gold: [0.53, 0.12, 65] },
    tierSoft: { bronze: [0.94, 0.03, 50], silver: [0.94, 0.008, 262], gold: [0.94, 0.045, 80] },
    game: {
      red: [0.598, 0.193, 24],
      blue: [0.508, 0.19, 260],
      green: [0.407, 0.13, 142],
      orange: [0.629, 0.143, 62],
      purple: [0.38, 0.18, 311],
      teal: [0.608, 0.103, 177],
      pink: [0.583, 0.159, 333],
      gray: [0.405, 0.007, 262],
    },
    figure: {
      blue: [0.45, 0.12, 250],
      orange: [0.66, 0.16, 52],
      purple: [0.62, 0.2, 300],
      teal: [0.62, 0.1, 185],
      red: [0.46, 0.16, 27],
    },
  },
};

const resolve = (v) => (Array.isArray(v) ? oklch(...v) : Object.fromEntries(Object.entries(v).map(([k, x]) => [k, resolve(x)])));
const schemes = { dark: resolve(spec.dark), light: resolve(spec.light) };
const hexOf = (v) => (v.hex ? v.hex : Object.fromEntries(Object.entries(v).map(([k, x]) => [k, hexOf(x)])));

// ── Contrast checks ──────────────────────────────────────────────────────────
const TEXT = 4.5;
const UI = 3;
function pairs(s) {
  const h = hexOf(s);
  const out = [
    ['text on bg', h.text, h.bg, TEXT],
    ['text on surface', h.text, h.surface, TEXT],
    ['text on surfaceAlt', h.text, h.surfaceAlt, TEXT],
    ['primary outline on surfaceAlt (selected segment)', h.primary, h.surfaceAlt, UI],
    // Decorative: the value is always written beside the bar, so 1.5:1 keeps an empty bar from vanishing.
    ['track on bg (empty progress bar)', h.track, h.bg, 1.5],
    ['track on surface (empty progress bar)', h.track, h.surface, 1.5],
    ['trackStrong on bg (pending plan segments)', h.trackStrong, h.bg, UI],
    ['trackStrong on surface (unselected radio outline)', h.trackStrong, h.surface, UI],
    ['bg ink on text (selected chip)', h.bg, h.text, TEXT],
    ['textMuted on bg', h.textMuted, h.bg, TEXT],
    ['textMuted on surface', h.textMuted, h.surface, TEXT],
    ['onPrimary on primary', h.onPrimary, h.primary, TEXT],
    ['text on primarySoft (challenge done)', h.text, h.primarySoft, TEXT],
    ['textMuted on primarySoft (challenge done)', h.textMuted, h.primarySoft, TEXT],
    ['primary on primarySoft (done mark)', h.primary, h.primarySoft, UI],
    ['primary text on bg', h.primary, h.bg, TEXT],
    ['primary text on surface', h.primary, h.surface, TEXT],
    ['accent (reward) text on surface', h.accent, h.surface, TEXT],
    ['success on surface', h.success, h.surface, TEXT],
    ['danger text on surface', h.danger, h.surface, TEXT],
    ['miss on surface (icon + text)', h.miss, h.surface, TEXT],
    ['wellness on wellnessBg', h.wellness, h.wellnessBg, TEXT],
    ['text on wellnessBg', h.text, h.wellnessBg, TEXT],
    ['textMuted on wellnessBg', h.textMuted, h.wellnessBg, TEXT],
    ['text on wellnessSoft', h.text, h.wellnessSoft, TEXT],
    ['textMuted on wellnessSoft', h.textMuted, h.wellnessSoft, TEXT],
    ['wellness on wellnessSoft (icons, rings)', h.wellness, h.wellnessSoft, UI],
    ['onWellness on wellness (button)', h.onWellness, h.wellness, TEXT],
    ['border vs bg (decorative, informative only)', h.border, h.bg, 1],
  ];
  for (const k of Object.keys(h.skill)) {
    out.push([`skill.${k} text on surface`, h.skill[k], h.surface, TEXT]);
    out.push([`onSkillBlock on skillBlock.${k}`, h.onSkillBlock, h.skillBlock[k], TEXT]);
    // Soft category tints carry text (finished challenge, selected filters) and the category glyph.
    out.push([`text on skillSoft.${k}`, h.text, h.skillSoft[k], TEXT]);
    out.push([`textMuted on skillSoft.${k}`, h.textMuted, h.skillSoft[k], TEXT]);
    out.push([`skill.${k} glyph on skillSoft.${k}`, h.skill[k], h.skillSoft[k], UI]);
    out.push([`surface check on skill.${k}`, h.surface, h.skill[k], UI]);
    out.push([`onSkillAction on skillAction.${k} (category button)`, h.onSkillAction, h.skillAction[k], TEXT]);
  }
  for (const k of Object.keys(h.tier)) {
    out.push([`tier.${k} text on surface`, h.tier[k], h.surface, TEXT]);
    out.push([`tier.${k} medal on tierSoft.${k}`, h.tier[k], h.tierSoft[k], UI]);
    // The new-badge card on the result screen writes its tier label in the tier colour on the soft tint.
    out.push([`tier.${k} label on tierSoft.${k} (new badge)`, h.tier[k], h.tierSoft[k], TEXT]);
  }
  for (const k of Object.keys(h.game)) {
    out.push([`game.${k} on bg (Colour Focus word)`, h.game[k], h.bg, UI]);
    out.push([`game.${k} shape on surface`, h.game[k], h.surface, UI]);
    out.push([`game.${k} shape on surfaceAlt`, h.game[k], h.surfaceAlt, UI]);
  }
  for (const k of Object.keys(h.figure)) out.push([`figure.${k} shape on surface (Pattern Recognition)`, h.figure[k], h.surface, UI]);
  return out.map(([name, fg, bg, min]) => ({ name, fg, bg, min, ratio: contrast(fg, bg) }));
}

let failed = 0;
let md = '# Contrast table (generated by scripts/palette.mjs)\n\nWCAG 2.2: text needs 4.5:1, UI shapes and large text 3:1. Every pair below is checked again by `src/theme/__tests__/contrast.test.ts`.\n';
for (const name of ['dark', 'light']) {
  md += `\n## ${name === 'dark' ? 'Dark (primary)' : 'Light'}\n\n| Pair | Foreground | Background | Ratio | Needs | Result |\n|---|---|---|---|---|---|\n`;
  for (const p of pairs(schemes[name])) {
    const ok = p.ratio >= p.min;
    if (!ok) failed++;
    md += `| ${p.name} | \`${p.fg}\` | \`${p.bg}\` | ${p.ratio.toFixed(2)} | ${p.min} | ${!ok ? '**FAIL**' : p.min < UI ? 'pass (decorative)' : 'AA'} |\n`;
  }
}

// ── Write files ──────────────────────────────────────────────────────────────
const banner = '/* Generated by scripts/palette.mjs. Do not edit by hand: change the OKLCH spec and re-run. */\n';
const comment = (v, indent) =>
  v.hex
    ? `'${v.hex}', // ${v.css}`
    : `{\n${Object.entries(v)
        .map(([k, x]) => `${indent}  ${/^[a-z]+$/i.test(k) ? k : `'${k}'`}: ${comment(x, indent + '  ')}`)
        .join('\n')}\n${indent}},`;
let ts = banner;
ts += '\n/** Colour ramps 50 (lightest) → 900 (darkest). */\nexport const ramps = {\n';
for (const [name, f] of Object.entries(FAMILIES)) ts += `  /** ${f.note} */\n  ${name}: ${comment(ramps[name], '  ')}\n`;
ts += '} as const;\n';
for (const name of ['dark', 'light']) ts += `\nexport const ${name}Scheme = ${comment(schemes[name], '').replace(/,$/, '')} as const;\n`;
writeFileSync(join(ROOT, 'src/theme/palette.generated.ts'), ts);
mkdirSync(join(ROOT, 'docs/design'), { recursive: true });
writeFileSync(join(ROOT, 'docs/design/CONTRAST.md'), md);
console.log(failed ? `${failed} contrast pair(s) FAIL` : 'all contrast pairs pass');
process.exitCode = failed ? 1 : 0;
