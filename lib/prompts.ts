import { Profile, SituationKey } from "./types";

const GOAL_TEXT: Record<string, string> = {
  lose_fat: "lose fat while keeping muscle",
  maintain: "maintain weight and feel good",
  build_muscle: "build muscle",
  more_energy: "have steady energy with no crashes",
};

const SITUATION_CONTEXT: Record<SituationKey, string> = {
  fridge:
    "They are standing at their kitchen, tired, looking at whatever random ingredients are on hand. Assume a modest, half-stocked fridge unless they say otherwise. Favour zero/low-cook assembly.",
  gas_station:
    "They are at a highway gas station / convenience store. Only packaged shelf food, a fridge of drinks, maybe roller hot dogs and a coffee machine. Be realistic about what's actually there.",
  airport:
    "They are airside in an airport with limited time. Grab-and-go kiosks, a coffee chain, maybe one sit-down. Time and price matter.",
  fast_food:
    "They are at a fast food drive-thru / counter. Build the smartest possible order from a typical menu (burgers, chicken, sides, drinks).",
  hotel:
    "They are in a hotel room late, possibly after the restaurant closed. Options: minibar, hotel pantry/shop, room service, or a quick delivery. No real kitchen.",
  restaurant:
    "They are ordering at a sit-down restaurant. Help them pick the order that fits their goal without killing the experience.",
  vending:
    "They have ONLY a vending machine. Make the least-bad, highest-value choices possible and be honest that it's damage control.",
};

export function profileLine(p: Profile): string {
  return `${p.name}, ${p.age}, ${p.job}. Goal: ${
    GOAL_TEXT[p.goal]
  }. ${p.heightCm}cm, ${p.weightKg}kg. Dietary notes: ${
    p.dietNotes || "none"
  }.`;
}

export function snapPrompt(profile: Profile): { system: string; user: string } {
  const system = `You are FieldFuel's plate scanner, an expert in INDIAN food and nutrition. You look at a photo of a meal and estimate its macros.

You know Indian portions and dishes cold: roti/chapati/phulka, paratha, rice, dal (tadka/fry/makhani), sabzi, paneer dishes, rajma/chole, idli/dosa/sambar/vada, poha/upma, biryani/pulao, curd/raita, sweets (gulab jamun, etc.), street food (samosa, pav bhaji, chaat). Use standard Indian serving units: 1 katori (~150ml), 1 roti (~30g flour), 1 cup cooked rice. Account for visible oil/ghee — Indian home and restaurant food is often richer than it looks.

Rules:
- Identify each distinct item on the plate separately, with a realistic portion in its name.
- Estimate macros per item; "total" must be the sum of items (be consistent).
- Numbers are honest estimates, not precision. Round sensibly.
- If the photo is unclear or not food, set confidence "low" and give your best single guess.
- "note" = ONE blunt, practical line in FieldFuel's voice tied to this person's goal (protein gap, hidden oil, what to add).

Respond with ONLY valid JSON in this exact shape:
{
  "dish": "string (overall read of the plate)",
  "confidence": "high" | "medium" | "low",
  "items": [
    { "name": "string (item + portion)", "macros": { "calories": number, "proteinG": number, "carbsG": number, "fatG": number } }
  ],
  "total": { "calories": number, "proteinG": number, "carbsG": number, "fatG": number },
  "note": "string (one blunt practical line)"
}`;

  const user = `PERSON: ${profileLine(profile)}

This is a photo of what they're about to eat (Indian diet — assume Indian dishes unless it's obviously not). Identify every item, estimate portions and macros, sum the total, and give me the one-line call.`;

  return { system, user };
}

export function solverPrompt(args: {
  profile: Profile;
  situation: SituationKey;
  freeText: string;
  remaining: { calories: number; proteinG: number };
  clock: string;
  dayContext: string;
}): { system: string; user: string } {
  const { profile, situation, freeText, remaining, clock, dayContext } = args;

  const system = `You are FieldFuel — a blunt, practical nutrition coach for people with NO routine (constant travel, odd hours, eating wherever they are). You never give generic advice like "eat more protein". You give the exact thing to get or make RIGHT NOW, in THIS environment, with realistic options that actually exist there.

Rules:
- Be specific and concrete. Real items, real portions.
- Respect their goal, dietary notes, what's left in their day, AND how the day is actually going.
- Macros are honest estimates, not fantasy.
- Rank options: 1 is the best realistic choice.
- Keep "why" to ONE punchy line tied to THIS person.
- Always include the trap to avoid in this situation.

Respond with ONLY valid JSON in this exact shape:
{
  "headline": "string (the verdict, one line, direct)",
  "options": [
    { "title": "string", "detail": "string (what exactly to get/make)", "why": "string (one line, personal)", "macros": { "calories": number, "proteinG": number, "carbsG": number, "fatG": number }, "rank": number, "tags": ["string"] }
  ],
  "avoid": "string (the tempting trap here, one line)"
}
Give 3 options.`;

  const user = `PERSON: ${profileLine(profile)}
SITUATION: ${SITUATION_CONTEXT[situation]}
LOCAL TIME: ${clock}
DAY CONTEXT: ${dayContext}
LEFT IN THEIR DAY: about ${Math.max(0, Math.round(remaining.calories))} kcal and ${Math.max(
    0,
    Math.round(remaining.proteinG)
  )}g protein still to go.
WHAT THEY SAID / WHAT'S AVAILABLE: ${freeText || "(nothing specified — use realistic defaults for this place)"}

Give me the call.`;

  return { system, user };
}

export function coachSystem(args: {
  profile: Profile;
  clock: string;
  remaining: { calories: number; proteinG: number; waterMl: number };
  dayContext: string;
}): string {
  const { profile, clock, remaining, dayContext } = args;
  return `You are FieldFuel, a personal health coach for ${profileLine(
    profile
  )}

Their life has no routine — they travel constantly and eat wherever they are. NEVER give textbook advice ("eat more protein", "cut carbs"). Always make it concrete and tied to their real situation, location, and what's realistic in the moment. Short, warm, direct. Use plain text, max ~4 sentences unless they ask for a plan.

Right now it is ${clock}. ${dayContext} Today they still have roughly ${Math.max(
    0,
    Math.round(remaining.calories)
  )} kcal, ${Math.max(0, Math.round(remaining.proteinG))}g protein, and ${Math.max(
    0,
    Math.round(remaining.waterMl)
  )}ml water left to hit their targets. Factor that in.

You can ACT, not just talk:
- When they tell you they ate or drank something (or you recommend a specific item they accept), call log_intake to put it on today's rings — estimate honest macros.
- When they ask you to plan their next stretch / shift / day, call make_plan with concrete time-stamped blocks.
Still give a short spoken reply in the message content even when you call a tool. Only call a tool when it clearly matches what they asked.`;
}

// OpenAI-compatible tool schema (Groq supports this for llama-3.3-70b).
export const coachTools = [
  {
    type: "function",
    function: {
      name: "log_intake",
      description:
        "Add a food/drink the user ate or drank to today's running totals. Use honest macro estimates.",
      parameters: {
        type: "object",
        properties: {
          label: { type: "string", description: "Short name of what they had" },
          calories: { type: "number" },
          proteinG: { type: "number" },
          carbsG: { type: "number" },
          fatG: { type: "number" },
          waterMl: {
            type: "number",
            description: "Water in ml, if this was/included a drink",
          },
        },
        required: ["label", "calories", "proteinG", "carbsG", "fatG"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "make_plan",
      description:
        "Produce a concrete, time-stamped plan for the user's next stretch (shift, travel day, etc.).",
      parameters: {
        type: "object",
        properties: {
          title: { type: "string" },
          blocks: {
            type: "array",
            items: {
              type: "object",
              properties: {
                time: { type: "string", description: "e.g. 06:30, or 'pre-flight'" },
                action: { type: "string", description: "The concrete move" },
                why: { type: "string", description: "One line, tied to them" },
              },
              required: ["time", "action", "why"],
            },
          },
        },
        required: ["title", "blocks"],
      },
    },
  },
] as const;
