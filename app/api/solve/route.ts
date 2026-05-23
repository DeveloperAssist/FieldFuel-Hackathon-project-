import { NextRequest, NextResponse } from "next/server";
import { groqJSON, hasGroq } from "@/lib/groq";
import { solverPrompt } from "@/lib/prompts";
import { fallbackSolve } from "@/lib/fallback";
import { SolverResult } from "@/lib/types";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { profile, situation, freeText, remaining, dayContext } = body;

  // Prefer the client's real local time (the traveler's, not the server's).
  const clock: string =
    typeof body.clock === "string" && body.clock
      ? body.clock
      : new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        });

  if (!hasGroq()) {
    return NextResponse.json(fallbackSolve(situation));
  }

  try {
    const { system, user } = solverPrompt({
      profile,
      situation,
      freeText: freeText ?? "",
      remaining: remaining ?? { calories: 0, proteinG: 0 },
      clock,
      dayContext: dayContext ?? "A normal day.",
    });

    const parsed = await groqJSON<Omit<SolverResult, "source">>([
      { role: "system", content: system },
      { role: "user", content: user },
    ]);

    const options = (parsed.options ?? [])
      .slice(0, 3)
      .sort((a, b) => (a.rank ?? 9) - (b.rank ?? 9));

    return NextResponse.json({
      headline: parsed.headline ?? "Here's the call.",
      options,
      avoid: parsed.avoid ?? "",
      source: "groq",
    } satisfies SolverResult);
  } catch (err) {
    console.error("solve groq failed, using fallback:", err);
    return NextResponse.json(fallbackSolve(situation));
  }
}
