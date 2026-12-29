import type { Lang } from '@/i18n/core';
import type { AgeGroup, Skill } from '@/core/types';

export type { DailyPlan, PlanSlot } from '@/core/plan';

export type ThemePref = 'system' | 'light' | 'dark';
export type TextScale = 1 | 1.15 | 1.3;

export interface ReminderPref {
  enabled: boolean;
  hour: number;
  minute: number;
}

export interface Settings {
  language: Lang;
  theme: ThemePref;
  textScale: TextScale;
  haptics: boolean;
  /** Short sound cues in games (respects the silent switch). */
  sound: boolean;
  reduceMotion: boolean;
  /** Relaxed mode: every time limit and display time is 1.5× longer (see core/catalog timeScaleFor). */
  relaxedTimers: boolean;
  /** Daily training goal in minutes (the app nudges a break once reached). */
  dailyGoalMinutes: 10 | 15 | 20;
  trainingReminder: ReminderPref;
  screenBreakReminder: ReminderPref;
  /** The full logo reveal has played to the end or been skipped; every later opening gets the short one. */
  revealSeen: boolean;
}

/** What the person chose to work on at first run. Only changes suggestions and copy, never scoring. */
export type TrainingGoal = 'focus' | 'memory' | 'calm';

export interface Profile {
  onboarded: boolean;
  goal: TrainingGoal | null;
  ageGroup: AgeGroup | null;
  /** Optional, stored on device only unless the user signs in. */
  displayName: string;
  assessmentDone: boolean;
  /** Per-skill starting levels from the initial assessment (baseline). */
  baselineLevels: Partial<Record<Skill, number>>;
  /** Set while a check-in is in progress, so it can resume after the app is closed. */
  assessmentStartedAt: number | null;
  createdAt: number;
}

export const DEFAULT_SETTINGS: Settings = {
  language: 'ar',
  theme: 'system',
  textScale: 1,
  haptics: true,
  sound: true,
  reduceMotion: false,
  relaxedTimers: false,
  // 10 minutes (4 exercises) by default: an easy first habit; 15 and 20 stay one tap away in Digital Wellness.
  dailyGoalMinutes: 10,
  trainingReminder: { enabled: false, hour: 19, minute: 0 },
  screenBreakReminder: { enabled: false, hour: 21, minute: 30 },
  revealSeen: false,
};

export const DEFAULT_PROFILE: Profile = {
  onboarded: false,
  goal: null,
  ageGroup: null,
  displayName: '',
  assessmentDone: false,
  baselineLevels: {},
  assessmentStartedAt: null,
  createdAt: 0,
};
