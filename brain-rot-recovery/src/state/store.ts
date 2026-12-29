import { create } from 'zustand';

import { alignToPlayed, applyResult, initialState, playLevel, startingLevel } from '@/core/adaptive';
import { minutesOn } from '@/core/analytics';
import { AGE_PROFILES, CATALOG, timeScaleFor } from '@/core/catalog';
import { toLocalDate } from '@/core/dates';
import { availableGames, PREMIUM_ENABLED } from '@/core/entitlements';
import { addExtraPlay, EMPTY_MONETIZATION, entitlementActive, type Entitlement, type MonetizationState } from '@/core/monetization';
import { generatePlan, slotsForGoal, swapSlot, type DailyPlan } from '@/core/plan';
import { derive, type Derived } from '@/core/progress';
import { evaluate, xpFor } from '@/core/scoring';
import type { FocusSessionRecord, GameId, GameOutcome, PlayContext, ResultRecord } from '@/core/types';
import type { ActiveFocus } from '@/features/focusTimer';
import type { SqlDriver } from '@/data/driver';
import { uuid } from '@/data/id';
import { Repository } from '@/data/repository';

import { DEFAULT_PROFILE, DEFAULT_SETTINGS, type Profile, type Settings } from './models';

export interface AppState {
  status: 'loading' | 'ready' | 'error';
  error: string | null;
  settings: Settings;
  profile: Profile;
  results: ResultRecord[];
  focusSessions: FocusSessionRecord[];
  plans: Record<string, DailyPlan>;
  /** The full version is active (bought or subscribed, as the store last confirmed). */
  premiumActive: boolean;
  /** Purchases the store confirmed, and extra free games earned today (core/monetization). */
  monetization: MonetizationState;
  /** A write to the device database failed (for example, storage is full) and is waiting to be retried. */
  saveFailed: boolean;
}

const initial: AppState = {
  status: 'loading',
  error: null,
  settings: DEFAULT_SETTINGS,
  profile: DEFAULT_PROFILE,
  results: [],
  focusSessions: [],
  plans: {},
  premiumActive: false,
  monetization: EMPTY_MONETIZATION,
  saveFailed: false,
};

export const useApp = create<AppState>(() => initial);

let repo: Repository | null = null;

export function getRepo(): Repository {
  if (!repo) throw new Error('App store used before initApp()');
  return repo;
}

/**
 * Writes that failed, waiting to be retried. Each entry is keyed by what it writes, so a newer
 * write to the same key replaces an older one and a retry never puts back stale data. The app
 * keeps working from memory in the meantime. Every write here is an upsert or INSERT OR IGNORE,
 * so retrying one is safe.
 */
const pending = new Map<string, () => void>();

function persist(key: string, write: () => void): void {
  pending.delete(key);
  try {
    write();
    if (pending.size === 0 && useApp.getState().saveFailed) useApp.setState({ saveFailed: false });
  } catch (e) {
    pending.set(key, write);
    useApp.setState({ saveFailed: true });
    if (__DEV__) console.warn('[store] write failed, will retry', key, e);
  }
}

/** Retries failed writes in order. Returns true when nothing is left waiting. */
export function retryPendingWrites(): boolean {
  for (const [key, write] of [...pending]) {
    try {
      write();
      pending.delete(key);
    } catch {
      break;
    }
  }
  const ok = pending.size === 0;
  if (useApp.getState().saveFailed !== !ok) useApp.setState({ saveFailed: !ok });
  return ok;
}

const KEY = {
  settings: 'settings',
  profile: 'profile',
  plan: (d: string) => `plan:${d}`,
  activeFocus: 'focus:active',
  monetization: 'monetization',
} as const;

/** Opens the database, runs migrations and loads everything into memory. */
export function initApp(driver: SqlDriver, defaults?: Partial<Settings>): void {
  try {
    repo = new Repository(driver);
    repo.migrate();
    const settings = { ...DEFAULT_SETTINGS, ...defaults, ...(repo.getKv<Partial<Settings>>(KEY.settings) ?? {}) };
    const profile = { ...DEFAULT_PROFILE, ...(repo.getKv<Partial<Profile>>(KEY.profile) ?? {}) };
    const plans: Record<string, DailyPlan> = {};
    for (const { key, value } of repo.listKv('plan:')) plans[key.slice(5)] = value as DailyPlan;
    const monetization = { ...EMPTY_MONETIZATION, ...(repo.getKv<Partial<MonetizationState>>(KEY.monetization) ?? {}) };
    useApp.setState({
      status: 'ready',
      monetization,
      premiumActive: entitlementActive(monetization.entitlement, Date.now()),
      error: null,
      settings,
      profile,
      plans,
      results: repo.listResults(),
      focusSessions: repo.listFocusSessions(),
    });
  } catch (e) {
    useApp.setState({ status: 'error', error: e instanceof Error ? e.message : String(e) });
  }
}

/** Drops the in-memory state (used by tests to simulate the app being killed). */
export function resetStoreForTests(): void {
  repo = null;
  pending.clear();
  useApp.setState(initial, true);
}

export function updateSettings(patch: Partial<Settings>): void {
  const settings = { ...useApp.getState().settings, ...patch };
  useApp.setState({ settings });
  persist(KEY.settings, () => getRepo().setKv(KEY.settings, settings));
}

export function updateProfile(patch: Partial<Profile>): void {
  const profile = { ...useApp.getState().profile, ...patch };
  useApp.setState({ profile });
  persist(KEY.profile, () => getRepo().setKv(KEY.profile, profile));
}

// ── Full version and free-play limits ──────────────────────────────────
function saveMonetization(m: MonetizationState): void {
  useApp.setState({ monetization: m, premiumActive: entitlementActive(m.entitlement, Date.now()) });
  persist(KEY.monetization, () => getRepo().setKv(KEY.monetization, m));
}

/** Records what the store confirmed (null: nothing owned). */
export function setEntitlement(entitlement: Entitlement | null): void {
  saveMonetization({ ...useApp.getState().monetization, entitlement });
}

/** One more free game today, earned by watching a rewarded ad. */
export function grantExtraPlay(day: string): void {
  saveMonetization(addExtraPlay(useApp.getState().monetization, day));
}

/** Re-checks the stored plan against the clock (a yearly plan can end while the app is open). */
export function refreshPremium(now = Date.now()): void {
  const active = entitlementActive(useApp.getState().monetization.entitlement, now);
  if (active !== useApp.getState().premiumActive) useApp.setState({ premiumActive: active });
}

export function ageProfile(state: AppState = useApp.getState()) {
  return AGE_PROFILES[state.profile.ageGroup ?? 'adult'];
}

export function entitlements(state: AppState = useApp.getState()) {
  return { premiumEnabled: PREMIUM_ENABLED, premiumActive: state.premiumActive };
}

// ── Derived progress (memoised on the inputs that matter) ─────────────────
let memo: { key: unknown[]; value: Derived } | null = null;

export function selectDerived(state: AppState, today: string): Derived {
  const key = [state.results, state.focusSessions, state.profile.baselineLevels, state.profile.ageGroup, today];
  if (memo && memo.key.every((k, i) => k === key[i])) return memo.value;
  const value = derive({
    results: state.results,
    focusSessions: state.focusSessions,
    baselineLevels: state.profile.baselineLevels,
    ageStartLevel: ageProfile(state).startLevel,
    today,
  });
  memo = { key, value };
  return value;
}

/** Level the player will face next time in this game. */
export function currentLevel(gameId: GameId, now = Date.now()): number {
  const state = useApp.getState();
  const d = selectDerived(state, toLocalDate(now));
  const s = d.adaptive[gameId];
  if (s) return playLevel(s);
  return playLevel(
    initialState(startingLevel(gameId, d.adaptive, state.profile.baselineLevels, ageProfile(state).startLevel)),
  );
}

export interface RecordInput {
  gameId: GameId;
  context: PlayContext;
  level: number;
  outcome: GameOutcome;
  plan?: { date: string; slot: number; size: number } | null;
  now?: number;
}

export interface RecordSummary {
  record: ResultRecord;
  previousBest: number | null;
  isPersonalBest: boolean;
  levelBefore: number;
  levelAfter: number;
}

/** Scores a finished game and stores it in a single atomic insert. */
export function recordResult(input: RecordInput): RecordSummary {
  const state = useApp.getState();
  const now = input.now ?? Date.now();
  const day = toLocalDate(now);
  const meta = CATALOG[input.gameId];
  const ev = evaluate(meta, input.outcome, input.level, timeScaleFor(state.profile.ageGroup, state.settings.relaxedTimers));
  const before = selectDerived(state, day);
  const xp = xpFor(ev.performance, minutesOn(state.results, day), state.settings.dailyGoalMinutes);

  const record: ResultRecord = {
    id: uuid(),
    gameId: input.gameId,
    skill: meta.skill,
    context: input.context,
    level: input.level,
    correct: Math.max(0, Math.round(input.outcome.correct)),
    total: Math.max(0, Math.round(input.outcome.total)),
    attempts: input.outcome.attempts ?? null,
    accuracy: ev.accuracy,
    performance: ev.performance,
    score: ev.score,
    xp,
    durationMs: Math.max(0, Math.round(input.outcome.durationMs)),
    meanRtMs: ev.meanRtMs,
    playedAt: now,
    localDate: day,
    planDate: input.plan?.date ?? null,
    planSlot: input.plan?.slot ?? null,
    planSize: input.plan?.size ?? null,
  };
  useApp.setState({ results: [...state.results, record] });
  persist(`result:${record.id}`, () => getRepo().insertResult(record));

  const prevState = before.adaptive[input.gameId] ?? initialState(input.level);
  const levelBefore = input.level;
  const levelAfter =
    input.context === 'assessment'
      ? input.level
      : playLevel(applyResult(alignToPlayed(prevState, input.level), ev.performance));
  const previousBest = before.personalBests[input.gameId] ?? null;
  return {
    record,
    previousBest,
    isPersonalBest: input.context !== 'assessment' && previousBest !== null && record.score > previousBest,
    levelBefore,
    levelAfter,
  };
}

// ── Daily plan ─────────────────────────────────────────────────────────
export function ensurePlan(day: string): DailyPlan {
  const state = useApp.getState();
  const existing = state.plans[day];
  if (existing) return existing;
  const d = selectDerived(state, day);
  const yesterdayKey = Object.keys(state.plans).sort().filter((k) => k < day).pop();
  const plan = generatePlan({
    date: day,
    slotCount: slotsForGoal(state.settings.dailyGoalMinutes),
    scores: d.scores,
    results: state.results,
    available: availableGames(entitlements(state)),
    previousPlan: yesterdayKey ? state.plans[yesterdayKey] : null,
  });
  useApp.setState({ plans: { ...state.plans, [day]: plan } });
  persist(KEY.plan(day), () => getRepo().setKv(KEY.plan(day), plan));
  return plan;
}

export function replacePlanSlot(day: string, index: number, gameId: GameId): DailyPlan {
  const plan = swapSlot(ensurePlan(day), index, gameId);
  useApp.setState({ plans: { ...useApp.getState().plans, [day]: plan } });
  persist(KEY.plan(day), () => getRepo().setKv(KEY.plan(day), plan));
  return plan;
}

// ── Digital wellness ───────────────────────────────────────────────────
export function recordFocusSession(input: { startedAt: number; plannedMs: number; actualMs: number; completed: boolean }): FocusSessionRecord {
  const rec: FocusSessionRecord = {
    id: uuid(),
    startedAt: input.startedAt,
    plannedMs: Math.round(input.plannedMs),
    actualMs: Math.round(input.actualMs),
    completed: input.completed,
    localDate: toLocalDate(input.startedAt),
  };
  useApp.setState({ focusSessions: [...useApp.getState().focusSessions, rec] });
  persist(`focus:${rec.id}`, () => getRepo().insertFocusSession(rec));
  return rec;
}

/** The running focus session survives the app being closed. */
export function getActiveFocus(): ActiveFocus | null {
  return getRepo().getKv<ActiveFocus>(KEY.activeFocus);
}

export function setActiveFocus(s: ActiveFocus | null): void {
  persist(KEY.activeFocus, () => (s ? getRepo().setKv(KEY.activeFocus, s) : getRepo().deleteKv(KEY.activeFocus)));
}

/**
 * "Delete my data": wipes the database and returns to first-run state.
 * Returns false, and changes nothing, when the database could not be wiped.
 */
export function wipeAllData(): boolean {
  try {
    getRepo().wipe();
  } catch (e) {
    if (__DEV__) console.warn('[store] wipe failed', e);
    return false;
  }
  // Nothing deleted may come back from a retry.
  pending.clear();
  const language = useApp.getState().settings.language;
  // Purchases are not training data: the full version stays, and the store confirms it again at the next launch.
  const monetization: MonetizationState = { ...EMPTY_MONETIZATION, entitlement: useApp.getState().monetization.entitlement };
  useApp.setState({
    monetization,
    settings: { ...DEFAULT_SETTINGS, language },
    profile: DEFAULT_PROFILE,
    results: [],
    focusSessions: [],
    plans: {},
    saveFailed: false,
  });
  persist(KEY.settings, () => getRepo().setKv(KEY.settings, { ...DEFAULT_SETTINGS, language }));
  if (monetization.entitlement) persist(KEY.monetization, () => getRepo().setKv(KEY.monetization, monetization));
  return true;
}

/** Re-reads everything that sync may have changed. */
export function reloadFromDb(): void {
  const r = getRepo();
  const profile = { ...DEFAULT_PROFILE, ...(r.getKv<Partial<Profile>>(KEY.profile) ?? {}) };
  const plans: Record<string, DailyPlan> = {};
  for (const { key, value } of r.listKv('plan:')) plans[key.slice(5)] = value as DailyPlan;
  useApp.setState({ results: r.listResults(), focusSessions: r.listFocusSessions(), profile, plans });
}
