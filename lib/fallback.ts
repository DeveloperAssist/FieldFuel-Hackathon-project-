// Offline brain. Used when GROQ_API_KEY is absent or Groq errors.
// Hand-tuned per situation so the demo NEVER breaks on stage.

import { SituationKey, SolverResult, Profile, SnapResult } from "./types";

type Pack = Omit<SolverResult, "source">;

const PACKS: Record<SituationKey, Pack> = {
  fridge: {
    headline: "Don't cook a project. Assemble protein + something green in 4 minutes.",
    avoid: "The 'I'll just snack while deciding' loop — that's where 600 silent calories go.",
    options: [
      {
        title: "Eggs + Greek yogurt fast plate",
        detail: "3 eggs scrambled hard, big spoon of plain Greek yogurt on the side, any veg or fruit you've got. 4 min.",
        why: "Hits protein hard with near-zero decisions when you're fried.",
        macros: { calories: 420, proteinG: 38, carbsG: 14, fatG: 24 },
        rank: 1,
        tags: ["high-protein", "fast", "low-effort"],
      },
      {
        title: "Tuna / bean cold bowl",
        detail: "Canned tuna or beans, drained, over whatever salad or leftover rice exists, olive oil + salt.",
        why: "Pantry-proof — works even on a sad fridge day.",
        macros: { calories: 480, proteinG: 36, carbsG: 38, fatG: 18 },
        rank: 2,
        tags: ["pantry", "no-cook", "cheap"],
      },
      {
        title: "Toast + cottage cheese + egg",
        detail: "1 slice toast, thick cottage cheese, one fried egg on top, pepper.",
        why: "Real food in 5 min when 'order in' is calling your name.",
        macros: { calories: 360, proteinG: 26, carbsG: 28, fatG: 15 },
        rank: 3,
        tags: ["fast", "comfort"],
      },
    ],
  },
  gas_station: {
    headline: "Skip the roller grill. Build a protein + water combo from the cold case.",
    avoid: "Big bag of chips + soda 'for the drive' — that's the whole afternoon's slump.",
    options: [
      {
        title: "Beef jerky + string cheese + water",
        detail: "1 jerky pack, 2 string cheese, 1 bottle water. Coffee black if you need the lift.",
        why: "Protein you can eat one-handed at 70mph, no crash after.",
        macros: { calories: 360, proteinG: 34, carbsG: 8, fatG: 18 },
        rank: 1,
        tags: ["high-protein", "drive-friendly", "no-crash"],
      },
      {
        title: "Protein milk + nuts",
        detail: "Bottled high-protein milk + a small bag of mixed nuts (not the candied ones).",
        why: "Keeps you full to the next stop without a sugar dip.",
        macros: { calories: 420, proteinG: 30, carbsG: 24, fatG: 22 },
        rank: 2,
        tags: ["filling", "steady-energy"],
      },
      {
        title: "Hard-boiled eggs + banana",
        detail: "Pre-packed egg 2-pack if they have it, plus a banana.",
        why: "Cleanest real-food option a gas station can offer.",
        macros: { calories: 260, proteinG: 16, carbsG: 27, fatG: 11 },
        rank: 3,
        tags: ["clean", "light"],
      },
    ],
  },
  airport: {
    headline: "Buy the protein box, not the pastry. Hydrate before you board.",
    avoid: "The 'might as well, I'm on vacation brain' airport beer + pretzel before a work flight.",
    options: [
      {
        title: "Grab-and-go protein box",
        detail: "Chicken/egg/cheese protein box from the kiosk + a large water. Skip the candy add-on at checkout.",
        why: "One decision, balanced, travels through security fine.",
        macros: { calories: 430, proteinG: 32, carbsG: 30, fatG: 20 },
        rank: 1,
        tags: ["balanced", "grab-and-go"],
      },
      {
        title: "Coffee chain: egg bites + black coffee",
        detail: "2 orders of egg bites (or a turkey/egg sandwich), black or splash-of-milk coffee.",
        why: "Reliable everywhere, protein-forward, no 3pm crash mid-assignment.",
        macros: { calories: 380, proteinG: 26, carbsG: 22, fatG: 20 },
        rank: 2,
        tags: ["reliable", "no-crash"],
      },
      {
        title: "Sit-down: grilled protein + side salad",
        detail: "If you have 30+ min: any grilled chicken/fish plate, swap fries for salad or veg.",
        why: "Best real meal if the layover gives you the time.",
        macros: { calories: 560, proteinG: 45, carbsG: 35, fatG: 22 },
        rank: 3,
        tags: ["real-meal", "if-time"],
      },
    ],
  },
  fast_food: {
    headline: "You can eat well here. Order grilled, double the protein, ditch the combo.",
    avoid: "The combo upsell — the large fries + sugary drink is 90% of the damage, not the burger.",
    options: [
      {
        title: "Double grilled chicken, no mayo, side salad",
        detail: "Grilled chicken sandwich + an extra grilled patty, light/no mayo, side salad or apple, water or diet drink.",
        why: "Restaurant-level protein for fast-food price and speed.",
        macros: { calories: 520, proteinG: 48, carbsG: 38, fatG: 18 },
        rank: 1,
        tags: ["high-protein", "smart-swap"],
      },
      {
        title: "Burger, no fries, get the protein add-on",
        detail: "Single quarter burger, skip fries, add grilled chicken or extra patty, unsweet drink.",
        why: "Keeps the meal you actually want, cuts the part that hurts.",
        macros: { calories: 560, proteinG: 40, carbsG: 34, fatG: 26 },
        rank: 2,
        tags: ["satisfying", "balanced"],
      },
      {
        title: "Bowl / wrap, grilled, double meat",
        detail: "Chicken bowl or wrap, double the meat, beans/veg, easy on the cheese-sauce-everything.",
        why: "Most macros-per-dollar on a fast menu.",
        macros: { calories: 600, proteinG: 46, carbsG: 50, fatG: 20 },
        rank: 3,
        tags: ["value", "filling"],
      },
    ],
  },
  hotel: {
    headline: "Restaurant's closed isn't a free pass. Two solid late-night moves.",
    avoid: "Minibar grazing — peanuts + chocolate + a beer is a stealth 800 calories.",
    options: [
      {
        title: "Delivery: grilled protein bowl",
        detail: "Order a grilled chicken/poke/kebab bowl on whatever delivery app works there. Veg-heavy.",
        why: "20 min wait beats a regret you feel at the 6am call time.",
        macros: { calories: 540, proteinG: 42, carbsG: 45, fatG: 20 },
        rank: 1,
        tags: ["real-meal", "delivery"],
      },
      {
        title: "Hotel pantry rescue kit",
        detail: "From the lobby shop: a protein bar or two + Greek yogurt or milk + a banana + big water.",
        why: "No-wait damage control that still respects your goal.",
        macros: { calories: 400, proteinG: 28, carbsG: 44, fatG: 12 },
        rank: 2,
        tags: ["no-wait", "control"],
      },
      {
        title: "Room service, ordered smart",
        detail: "Grilled fish/chicken + veg or a clubhouse minus fries+mayo. Water, not the soda.",
        why: "Easiest if you're done making decisions tonight.",
        macros: { calories: 600, proteinG: 40, carbsG: 40, fatG: 26 },
        rank: 3,
        tags: ["easy", "if-open"],
      },
    ],
  },
  restaurant: {
    headline: "Eat the experience — just steer the plate, don't white-knuckle it.",
    avoid: "Bread basket + cocktails on autopilot before food even arrives.",
    options: [
      {
        title: "Grilled protein + veg, sauce on the side",
        detail: "Any grilled/roasted meat or fish, double veg instead of fries, sauce/dressing on the side.",
        why: "Lets you fully enjoy the meal without the post-dinner heaviness.",
        macros: { calories: 620, proteinG: 50, carbsG: 35, fatG: 28 },
        rank: 1,
        tags: ["balanced", "enjoyable"],
      },
      {
        title: "Starter as main + a shared side",
        detail: "A protein-based appetizer as your main + share one carb side with the table.",
        why: "Social, still tasty, naturally portioned.",
        macros: { calories: 480, proteinG: 34, carbsG: 30, fatG: 22 },
        rank: 2,
        tags: ["portion-smart", "social"],
      },
      {
        title: "Have what you want, half it, walk after",
        detail: "Order the thing you actually came for, eat ~60%, box the rest, take a 15-min walk after.",
        why: "Some nights the right call is the memory, managed — not a salad.",
        macros: { calories: 700, proteinG: 35, carbsG: 60, fatG: 35 },
        rank: 3,
        tags: ["realistic", "no-guilt"],
      },
    ],
  },
  vending: {
    headline: "Pure damage control. Pick protein-ish, lowest sugar, drink water after.",
    avoid: "The candy-bar-as-meal — 30 min of sugar, then a worse crash than before.",
    options: [
      {
        title: "Nuts or trail mix + water",
        detail: "Whatever has nuts/seeds (not yogurt-coated). Water from the next tap or machine.",
        why: "The only thing here that holds you for real hours.",
        macros: { calories: 290, proteinG: 9, carbsG: 22, fatG: 20 },
        rank: 1,
        tags: ["least-bad", "holds-you"],
      },
      {
        title: "Beef/meat stick + water",
        detail: "Any meat stick / jerky if the machine has it.",
        why: "Highest protein-per-slot in a vending machine.",
        macros: { calories: 160, proteinG: 14, carbsG: 4, fatG: 10 },
        rank: 2,
        tags: ["high-protein", "low-sugar"],
      },
      {
        title: "Protein/granola bar, lowest sugar one",
        detail: "Read the labels through the glass — pick the one with the least sugar and most protein.",
        why: "Bridge to the next real meal, not a meal itself.",
        macros: { calories: 220, proteinG: 10, carbsG: 26, fatG: 8 },
        rank: 3,
        tags: ["bridge", "portable"],
      },
    ],
  },
};

export function fallbackSolve(situation: SituationKey): SolverResult {
  return { ...PACKS[situation], source: "fallback" };
}

export function fallbackCoach(profile: Profile, message: string): string {
  const m = message.toLowerCase();
  if (m.includes("protein")) {
    return `Quick math, ${profile.name.split(" ")[0]}: aim for a palm of protein at every stop — a jerky pack, a protein milk, eggs, or a grilled add-on. Three of those today and you're basically there without tracking a thing.`;
  }
  if (m.includes("tired") || m.includes("energy") || m.includes("crash")) {
    return `That mid-afternoon crash is almost always a sugar+nothing lunch. Next stop, grab protein + water before caffeine — the coffee lasts longer when there's actual food under it.`;
  }
  if (m.includes("drink") || m.includes("water") || m.includes("hydrat")) {
    return `On the road you're almost always behind on water, not food. One bottle every fuel/coffee stop — pair it with the caffeine so you don't have to remember separately.`;
  }
  return `Here's the FieldFuel rule for a no-routine day: every time you stop moving, ask "where's my protein and water right now?" Hit that 3–4 times and the day takes care of itself — no meal plan required. Tell me where you are and I'll make the exact call.`;
}

// Photo scan fallback — a believable mixed North-Indian veg thali so the
// demo never breaks without GROQ_API_KEY / vision model.
export function fallbackSnap(): SnapResult {
  const items = [
    { name: "3 rotis", macros: { calories: 240, proteinG: 9, carbsG: 45, fatG: 3 } },
    {
      name: "Dal tadka (1 katori)",
      macros: { calories: 180, proteinG: 9, carbsG: 20, fatG: 7 },
    },
    {
      name: "Mixed veg sabzi (1 katori)",
      macros: { calories: 160, proteinG: 4, carbsG: 14, fatG: 10 },
    },
    {
      name: "Rice (1 cup)",
      macros: { calories: 200, proteinG: 4, carbsG: 44, fatG: 1 },
    },
    {
      name: "Curd (1 small katori)",
      macros: { calories: 90, proteinG: 5, carbsG: 6, fatG: 5 },
    },
  ];
  const total = items.reduce(
    (a, i) => ({
      calories: a.calories + i.macros.calories,
      proteinG: a.proteinG + i.macros.proteinG,
      carbsG: a.carbsG + i.macros.carbsG,
      fatG: a.fatG + i.macros.fatG,
    }),
    { calories: 0, proteinG: 0, carbsG: 0, fatG: 0 }
  );
  return {
    dish: "North Indian veg thali",
    confidence: "low",
    items,
    total,
    note: "Carb-heavy, protein-light — swap one roti for extra dal or paneer and you've fixed the plate.",
    source: "fallback",
  };
}
