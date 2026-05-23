# FieldFuel 🧭

**A real-life health copilot for people with no routine** — built for the hackathon brief:
a national correspondent who travels constantly, works odd hours, and eats wherever
they are. Generic advice ("eat more protein", "cut carbs") is useless when you're
staring into a half-empty fridge at 11pm or grabbing food at a gas station.

FieldFuel answers the only question that actually matters in that moment:

> **"What do I eat, right here, right now?"**

## The idea

The real problem isn't *knowledge* — it's **decisions under constraint and time
pressure**. So FieldFuel is built around three things:

1. **The Solver** (hero feature) — pick your actual situation (fridge / gas station /
   airport / fast food / hotel / restaurant / vending) and get **3 ranked, concrete
   choices** with honest macros, a one-line personal "why", and the trap to avoid —
   in seconds.
2. **The Coach** — a streaming AI chat that already knows your profile *and* what's
   left in your day, so advice is contextual, never textbook.
3. **Adaptive day** — calorie/protein/water rings that flex around a chaotic
   schedule and feed context back into every answer.

## Tech stack

- **Next.js 15** (App Router) + **TypeScript** + **Tailwind CSS**
- **Groq** (`llama-3.3-70b-versatile`) for fast, free LLM inference — sub-second
  responses make "real-time coach" actually feel real
- **Framer Motion** for the UI polish, **Zustand** + localStorage for state
- Server-side API routes keep the API key out of the browser
- **Graceful offline brain**: if there's no `GROQ_API_KEY`, the app falls back to a
  hand-tuned engine so a demo *never* breaks on stage

## Run it

```bash
npm install
cp .env.example .env.local   # optional — works without it
# add a free key from https://console.groq.com/keys to .env.local for live AI
npm run dev
```

Open http://localhost:3000.

## Resume / learning value

This project demonstrates: LLM app architecture (server-side key handling,
streaming responses, structured JSON output), graceful degradation, real-time UI
state, and product thinking — reframing a vague brief into one sharp job-to-be-done.
