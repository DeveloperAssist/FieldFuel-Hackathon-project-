// The adaptive day engine.
//
// Targets in FieldFuel are NOT fixed. A correspondent's day flexes — a brutal
// red-eye, a 12-hour shoot, a dead travel day. The baseline targets from the
// profile are reshaped by the current DayMode, and "remaining" is read against
// where you *should* be by this hour, not just the raw total.

import { DayMode, Goal, Profile } from "./types";

export interface DayModeMeta {
  key: DayMode;
  label: string;
  blurb: string;
  emoji: string;
  // Multipliers applied to baseline targets.
  cal: number;
  protein: number;
  water: number;
  move: number;
  // One line injected into the AI prompts so advice matches the day.
  coachNote: string;
}

export const DAY_MODES: DayModeMeta[] = [
  {
    key: "normal",
    label: "Normal",
    blurb: "Regular working day",
    emoji: "🟢",
    cal: 1,
    protein: 1,
    water: 1,
    move: 1,
    coachNote: "A normal day — keep them on their baseline targets.",
  },
  {
    key: "rough",
    label: "Rough",
    blurb: "Red-eye / no sleep / odd hours",
    emoji: "🟠",
    cal: 1,
    protein: 1.1,
    water: 1.25,
    move: 0.5,
    coachNote:
      "Rough day: travel/no sleep/odd hours. Hold calories steady, push protein and especially water, go easy on movement, and steer hard away from sugar crashes.",
  },
  {
    key: "heavy",
    label: "Heavy",
    blurb: "Long shoot / very active",
    emoji: "🔴",
    cal: 1.18,
    protein: 1.2,
    water: 1.3,
    move: 1,
    coachNote:
      "Heavy day: long active shoot. More fuel and protein than usual, front-load it, and keep water high so they don't fade in the back half.",
  },
  {
    key: "light",
    label: "Light",
    blurb: "Desk / travel-stuck / low activity",
    emoji: "🔵",
    cal: 0.88,
    protein: 1,
    water: 1,
    move: 0.5,
    coachNote:
      "Light day: stuck in transit / low activity. Slightly fewer calories, protein stays high so it's the satisfying part, easy on heavy carbs.",
  },
];

export function dayMeta(mode: DayMode): DayModeMeta {
  return DAY_MODES.find((m) => m.key === mode) ?? DAY_MODES[0];
}

export interface Targets {
  calories: number;
  proteinG: number;
  waterMl: number;
  moveMin: number;
}

/** Baseline targets reshaped by how the day is actually going. */
export function effectiveTargets(base: Targets, mode: DayMode): Targets {
  const m = dayMeta(mode);
  return {
    calories: Math.round((base.calories * m.cal) / 10) * 10,
    proteinG: Math.round(base.proteinG * m.protein),
    waterMl: Math.round((base.waterMl * m.water) / 50) * 50,
    moveMin: Math.round(base.moveMin * m.move),
  };
}

// Eating/intake window: nothing expected before 07:00, everything by 21:00.
const DAY_START = 7;
const DAY_END = 21;

/** Fraction of the day's intake you'd expect done by this local hour (0..1). */
export function expectedFraction(localHour: number): number {
  if (localHour <= DAY_START) return 0;
  if (localHour >= DAY_END) return 1;
  return (localHour - DAY_START) / (DAY_END - DAY_START);
}

export type Pace = "behind" | "on" | "ahead";

export function paceStatus(consumedFrac: number, expectedFrac: number): Pace {
  const diff = consumedFrac - expectedFrac;
  if (diff < -0.12) return "behind";
  if (diff > 0.12) return "ahead";
  return "on";
}

/** Human one-liner about where the day stands — fed to the AI for context. */
export function pacingLine(
  consumed: { calories: number; proteinG: number; waterMl: number },
  targets: Targets,
  localHour: number
): string {
  const exp = Math.round(expectedFraction(localHour) * 100);
  const cal = pct(consumed.calories, targets.calories);
  const pro = pct(consumed.proteinG, targets.proteinG);
  const wat = pct(consumed.waterMl, targets.waterMl);
  return `By now (~${exp}% through the eating window) they're at ${cal}% calories, ${pro}% protein, ${wat}% water.`;
}

function pct(v: number, max: number): number {
  return max > 0 ? Math.round((v / max) * 100) : 0;
}

/** The single string of "how the day is going" sent to the AI routes. */
export function buildDayContext(
  mode: DayMode,
  consumed: { calories: number; proteinG: number; waterMl: number },
  targets: Targets,
  localHour: number
): string {
  return `${dayMeta(mode).coachNote} ${pacingLine(consumed, targets, localHour)}`;
}

// --- Target estimator (powers the "recalculate" button in the profile editor)

const GOAL_CAL_ADJ: Record<Goal, number> = {
  lose_fat: 0.85,
  maintain: 1,
  more_energy: 1,
  build_muscle: 1.1,
};

/**
 * Mifflin–St Jeor maintenance with a moderate activity factor (always-traveling
 * ≈ on their feet), then nudged by goal. Sex-neutral constant. Good enough to
 * give the user a sane starting point they can hand-tune.
 */
export function estimateTargets(
  p: Pick<Profile, "weightKg" | "heightCm" | "age" | "goal">
): Targets {
  const bmr = 10 * p.weightKg + 6.25 * p.heightCm - 5 * p.age - 78;
  const maintenance = bmr * 1.5;
  const calories = Math.round((maintenance * GOAL_CAL_ADJ[p.goal]) / 10) * 10;
  const proteinG = Math.round((p.goal === "build_muscle" ? 2 : 1.8) * p.weightKg);
  const waterMl = Math.round((35 * p.weightKg) / 50) * 50;
  return { calories, proteinG, waterMl, moveMin: 30 };
}

// --- Client-side local clock (the user's real time, not the server's)

export function clientClock(): { clock: string; hour: number } {
  const d = new Date();
  return {
    clock: d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    hour: d.getHours() + d.getMinutes() / 60,
  };
}
