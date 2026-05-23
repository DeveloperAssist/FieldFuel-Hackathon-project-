// Shared domain types for FieldFuel.

export type Goal = "lose_fat" | "maintain" | "build_muscle" | "more_energy";

export interface Profile {
  name: string;
  job: string;
  goal: Goal;
  weightKg: number;
  heightCm: number;
  age: number;
  dietNotes: string; // free text: allergies, preferences, "no pork", "lactose-light"
  // Adaptive daily targets
  targets: {
    calories: number;
    proteinG: number;
    waterMl: number;
    moveMin: number;
  };
}

export type SituationKey =
  | "fridge"
  | "gas_station"
  | "airport"
  | "fast_food"
  | "hotel"
  | "restaurant"
  | "vending";

export interface Situation {
  key: SituationKey;
  label: string;
  blurb: string;
  emoji: string;
}

export interface MacroEstimate {
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
}

export interface SolverOption {
  title: string;
  detail: string; // what exactly to get / make
  why: string; // one-line reason it fits THIS person right now
  macros: MacroEstimate;
  rank: number; // 1 = best
  tags: string[]; // e.g. ["high-protein", "fast", "cheap"]
}

export interface SolverResult {
  headline: string; // the coach's verdict in one line
  options: SolverOption[];
  avoid: string; // the trap to skip in this situation
  source: "groq" | "fallback";
}

// Photo → macros. Indian-diet aware: per-item breakdown in katori/roti portions.
export interface SnapItem {
  name: string; // e.g. "2 rotis", "Dal tadka (1 katori)", "Paneer sabzi"
  macros: MacroEstimate;
}

export interface SnapResult {
  dish: string; // overall read, e.g. "North Indian veg thali"
  confidence: "high" | "medium" | "low";
  items: SnapItem[];
  total: MacroEstimate;
  note: string; // one-line FieldFuel-voice take on the plate
  source: "groq" | "fallback";
}

export interface LogEntry {
  id: string;
  at: number; // epoch ms
  label: string;
  macros: MacroEstimate;
  waterMl?: number;
  moveMin?: number;
}

// How the day is actually going — feeds the adaptive targets + every AI prompt.
export type DayMode = "normal" | "rough" | "heavy" | "light";

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

// Coach can act, not just talk. These come back from /api/coach.
export type CoachAction =
  | {
      kind: "log";
      label: string;
      macros: MacroEstimate;
      waterMl?: number;
      moveMin?: number;
    }
  | {
      kind: "plan";
      title: string;
      blocks: { time: string; action: string; why: string }[];
    };

export interface CoachReply {
  say: string;
  actions: CoachAction[];
  source: "groq" | "fallback";
}

export interface DayState {
  dateKey: string; // YYYY-MM-DD
  log: LogEntry[];
}
