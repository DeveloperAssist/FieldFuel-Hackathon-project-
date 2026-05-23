import { Profile, Situation } from "./types";

// Preloaded so judges/viewers see a populated, believable app instantly.
export const SEED_PROFILE: Profile = {
  name: "Maya Reyes",
  job: "National correspondent (always traveling)",
  goal: "more_energy",
  weightKg: 64,
  heightCm: 168,
  age: 34,
  dietNotes: "No shellfish. Lactose-light. Coffee is non-negotiable.",
  targets: {
    calories: 2050,
    proteinG: 110,
    waterMl: 2600,
    moveMin: 30,
  },
};

export const SITUATIONS: Situation[] = [
  { key: "fridge", label: "Staring into the fridge", blurb: "Home, tired, random ingredients", emoji: "🧊" },
  { key: "gas_station", label: "Gas station", blurb: "Highway pit stop, packaged only", emoji: "⛽" },
  { key: "airport", label: "Airport", blurb: "Airside, clock ticking", emoji: "✈️" },
  { key: "fast_food", label: "Fast food", blurb: "Drive-thru / counter", emoji: "🍔" },
  { key: "hotel", label: "Hotel, late", blurb: "Kitchen closed, room only", emoji: "🏨" },
  { key: "restaurant", label: "Restaurant", blurb: "Sit-down, real menu", emoji: "🍽️" },
  { key: "vending", label: "Only a vending machine", blurb: "Pure damage control", emoji: "🪙" },
];
