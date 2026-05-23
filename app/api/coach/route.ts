import { NextRequest, NextResponse } from "next/server";
import { groqChatTools, hasGroq } from "@/lib/groq";
import { coachSystem, coachTools } from "@/lib/prompts";
import { fallbackCoach } from "@/lib/fallback";
import { ChatMessage, CoachAction, CoachReply } from "@/lib/types";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { profile, messages, remaining, dayContext } = body as {
    profile: any;
    messages: ChatMessage[];
    remaining: { calories: number; proteinG: number; waterMl: number };
    dayContext?: string;
  };

  const clock: string =
    typeof body.clock === "string" && body.clock
      ? body.clock
      : new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        });

  const lastUser = messages[messages.length - 1]?.content ?? "";

  if (!hasGroq()) {
    return NextResponse.json({
      say: fallbackCoach(profile, lastUser),
      actions: [],
      source: "fallback",
    } satisfies CoachReply);
  }

  try {
    const system = coachSystem({
      profile,
      clock,
      remaining,
      dayContext: dayContext ?? "A normal day.",
    });

    const { content, toolCalls } = await groqChatTools(
      [
        { role: "system", content: system },
        ...messages.map((m) => ({ role: m.role, content: m.content })),
      ],
      coachTools as unknown as unknown[]
    );

    const actions: CoachAction[] = [];
    for (const t of toolCalls) {
      if (t.name === "log_intake") {
        const a = t.args as Record<string, number | string>;
        actions.push({
          kind: "log",
          label: String(a.label ?? "Logged item"),
          macros: {
            calories: num(a.calories),
            proteinG: num(a.proteinG),
            carbsG: num(a.carbsG),
            fatG: num(a.fatG),
          },
          waterMl: a.waterMl != null ? num(a.waterMl) : undefined,
        });
      } else if (t.name === "make_plan") {
        const a = t.args as { title?: string; blocks?: unknown[] };
        actions.push({
          kind: "plan",
          title: String(a.title ?? "Your plan"),
          blocks: Array.isArray(a.blocks)
            ? a.blocks.map((b) => {
                const o = b as Record<string, string>;
                return {
                  time: String(o.time ?? ""),
                  action: String(o.action ?? ""),
                  why: String(o.why ?? ""),
                };
              })
            : [],
        });
      }
    }

    const say = content.trim() || synthSay(actions);

    return NextResponse.json({
      say,
      actions,
      source: "groq",
    } satisfies CoachReply);
  } catch (err) {
    console.error("coach groq failed, using fallback:", err);
    return NextResponse.json({
      say: fallbackCoach(profile, lastUser),
      actions: [],
      source: "fallback",
    } satisfies CoachReply);
  }
}

function num(v: unknown): number {
  const n = Number(v);
  return Number.isFinite(n) ? Math.round(n) : 0;
}

function synthSay(actions: CoachAction[]): string {
  const log = actions.find((a) => a.kind === "log");
  const plan = actions.find((a) => a.kind === "plan");
  if (log && log.kind === "log")
    return `Logged ${log.label} — it's on your rings now.`;
  if (plan) return `Here's the plan — I mapped it to your day.`;
  return "On it.";
}
