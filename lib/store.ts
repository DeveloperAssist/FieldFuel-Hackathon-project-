"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { LogEntry, Profile, MacroEstimate, DayMode } from "./types";
import { SEED_PROFILE } from "./seed";
import { effectiveTargets, Targets } from "./adapt";

function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

interface Consumed {
  calories: number;
  proteinG: number;
  waterMl: number;
  moveMin: number;
}

interface AppState {
  profile: Profile;
  dayMode: DayMode;
  dateKey: string;
  log: LogEntry[];
  hydrated: boolean;

  setProfile: (p: Partial<Profile>) => void;
  setDayMode: (m: DayMode) => void;
  addLog: (label: string, macros: MacroEstimate, waterMl?: number) => void;
  addWater: (ml: number) => void;
  addMove: (min: number) => void;
  removeLog: (id: string) => void;
  resetDay: () => void;
  rollDateIfNeeded: () => void;

  consumed: () => Consumed;
  effectiveTargets: () => Targets;
  remaining: () => Consumed;
}

const ZERO: MacroEstimate = { calories: 0, proteinG: 0, carbsG: 0, fatG: 0 };

export const useApp = create<AppState>()(
  persist(
    (set, get) => ({
      profile: SEED_PROFILE,
      dayMode: "normal",
      dateKey: todayKey(),
      log: [],
      hydrated: false,

      setProfile: (p) => set((s) => ({ profile: { ...s.profile, ...p } })),

      setDayMode: (m) => set({ dayMode: m }),

      addLog: (label, macros, waterMl) =>
        set((s) => ({
          log: [
            {
              id: crypto.randomUUID(),
              at: Date.now(),
              label,
              macros,
              waterMl,
            },
            ...s.log,
          ],
        })),

      addWater: (ml) =>
        set((s) => ({
          log: [
            {
              id: crypto.randomUUID(),
              at: Date.now(),
              label: `Water +${ml}ml`,
              macros: ZERO,
              waterMl: ml,
            },
            ...s.log,
          ],
        })),

      addMove: (min) =>
        set((s) => ({
          log: [
            {
              id: crypto.randomUUID(),
              at: Date.now(),
              label: `Movement +${min}min`,
              macros: ZERO,
              moveMin: min,
            },
            ...s.log,
          ],
        })),

      removeLog: (id) => set((s) => ({ log: s.log.filter((l) => l.id !== id) })),

      resetDay: () => set({ log: [], dateKey: todayKey() }),

      rollDateIfNeeded: () => {
        const k = todayKey();
        if (get().dateKey !== k) set({ log: [], dateKey: k });
      },

      consumed: () => {
        const log = get().log;
        return log.reduce<Consumed>(
          (acc, l) => ({
            calories: acc.calories + l.macros.calories,
            proteinG: acc.proteinG + l.macros.proteinG,
            waterMl: acc.waterMl + (l.waterMl ?? 0),
            moveMin: acc.moveMin + (l.moveMin ?? 0),
          }),
          { calories: 0, proteinG: 0, waterMl: 0, moveMin: 0 }
        );
      },

      effectiveTargets: () => {
        const { profile, dayMode } = get();
        return effectiveTargets(profile.targets, dayMode);
      },

      remaining: () => {
        const t = get().effectiveTargets();
        const c = get().consumed();
        return {
          calories: t.calories - c.calories,
          proteinG: t.proteinG - c.proteinG,
          waterMl: t.waterMl - c.waterMl,
          moveMin: t.moveMin - c.moveMin,
        };
      },
    }),
    {
      name: "fieldfuel-v1",
      partialize: (s) => ({
        profile: s.profile,
        dayMode: s.dayMode,
        dateKey: s.dateKey,
        log: s.log,
      }),
      onRehydrateStorage: () => (state) => {
        state?.rollDateIfNeeded();
        if (state) state.hydrated = true;
      },
    }
  )
);
