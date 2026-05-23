import { NextRequest, NextResponse } from "next/server";
import { groqVisionJSON, hasGroq } from "@/lib/groq";
import { snapPrompt } from "@/lib/prompts";
import { fallbackSnap } from "@/lib/fallback";
import { SnapResult } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 30;

type ParsedSnap = Omit<SnapResult, "source">;

const ZERO = { calories: 0, proteinG: 0, carbsG: 0, fatG: 0 };

function num(v: unknown): number {
  return typeof v === "number" && isFinite(v) ? Math.round(v) : 0;
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { profile, image } = body as { profile: unknown; image?: string };

  // `image` must be a data URL: data:image/jpeg;base64,....
  if (!image || !image.startsWith("data:image/")) {
    return NextResponse.json(fallbackSnap());
  }

  if (!hasGroq()) {
    return NextResponse.json(fallbackSnap());
  }

  try {
    const { system, user } = snapPrompt(
      profile as Parameters<typeof snapPrompt>[0]
    );
    const parsed = await groqVisionJSON<ParsedSnap>(system, user, image);

    const items = (parsed.items ?? []).slice(0, 8).map((it) => ({
      name: String(it?.name ?? "item"),
      macros: {
        calories: num(it?.macros?.calories),
        proteinG: num(it?.macros?.proteinG),
        carbsG: num(it?.macros?.carbsG),
        fatG: num(it?.macros?.fatG),
      },
    }));

    // Trust the model's total if present, else sum the items.
    const summed = items.reduce(
      (a, i) => ({
        calories: a.calories + i.macros.calories,
        proteinG: a.proteinG + i.macros.proteinG,
        carbsG: a.carbsG + i.macros.carbsG,
        fatG: a.fatG + i.macros.fatG,
      }),
      { ...ZERO }
    );
    const total = parsed.total
      ? {
          calories: num(parsed.total.calories) || summed.calories,
          proteinG: num(parsed.total.proteinG) || summed.proteinG,
          carbsG: num(parsed.total.carbsG) || summed.carbsG,
          fatG: num(parsed.total.fatG) || summed.fatG,
        }
      : summed;

    if (items.length === 0) {
      return NextResponse.json(fallbackSnap());
    }

    return NextResponse.json({
      dish: parsed.dish || "Your plate",
      confidence:
        parsed.confidence === "high" || parsed.confidence === "medium"
          ? parsed.confidence
          : "low",
      items,
      total,
      note: parsed.note || "",
      source: "groq",
    } satisfies SnapResult);
  } catch (err) {
    console.error("snap groq failed, using fallback:", err);
    return NextResponse.json(fallbackSnap());
  }
}
