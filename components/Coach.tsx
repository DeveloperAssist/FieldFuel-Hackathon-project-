"use client";

import { useRef, useState, useEffect } from "react";
import { useApp } from "@/lib/store";
import { CoachAction, CoachReply } from "@/lib/types";
import { buildDayContext, clientClock } from "@/lib/adapt";
import { Send, MessageCircle, Check, CalendarClock, X } from "lucide-react";

const QUICK = [
  "I just had a chicken wrap and a coffee — log it.",
  "Am I getting enough protein today?",
  "12-hour shoot tomorrow. Plan it for me.",
  "I keep crashing at 3pm. Fix it.",
];

interface Msg {
  role: "user" | "assistant";
  content: string;
  actions?: CoachAction[];
}

export function Coach() {
  const profile = useApp((s) => s.profile);
  const remaining = useApp((s) => s.remaining)();
  const consumed = useApp((s) => s.consumed)();
  const targets = useApp((s) => s.effectiveTargets)();
  const dayMode = useApp((s) => s.dayMode);
  const addLog = useApp((s) => s.addLog);
  const addWater = useApp((s) => s.addWater);
  const addMove = useApp((s) => s.addMove);

  const [messages, setMessages] = useState<Msg[]>([
    {
      role: "assistant",
      content: `Hey ${
        profile.name.split(" ")[0]
      } — I know your profile and how today's going. Tell me what you ate, where you are, or what's coming up — I'll log it or plan it. No textbook stuff.`,
    },
  ]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages]);

  function applyActions(actions: CoachAction[]) {
    for (const a of actions) {
      if (a.kind === "log") {
        addLog(a.label, a.macros);
        if (a.waterMl) addWater(a.waterMl);
        if (a.moveMin) addMove(a.moveMin);
      }
    }
  }

  // Reveal the reply word-by-word so it still feels like a live coach.
  function streamIn(text: string, actions: CoachAction[]) {
    return new Promise<void>((resolve) => {
      const words = text.split(" ");
      let i = 0;
      const tick = () => {
        i++;
        const partial = words.slice(0, i).join(" ");
        setMessages((m) => {
          const copy = [...m];
          copy[copy.length - 1] = {
            role: "assistant",
            content: partial,
            actions: i >= words.length ? actions : undefined,
          };
          return copy;
        });
        if (i >= words.length) return resolve();
        setTimeout(tick, 26);
      };
      tick();
    });
  }

  async function send(text: string) {
    if (!text.trim() || busy) return;
    const history: Msg[] = [...messages, { role: "user", content: text }];
    setMessages([...history, { role: "assistant", content: "" }]);
    setInput("");
    setBusy(true);

    try {
      const { clock, hour } = clientClock();
      const res = await fetch("/api/coach", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          profile,
          messages: history.map((m) => ({ role: m.role, content: m.content })),
          clock,
          dayContext: buildDayContext(dayMode, consumed, targets, hour),
          remaining: {
            calories: remaining.calories,
            proteinG: remaining.proteinG,
            waterMl: remaining.waterMl,
          },
        }),
      });
      if (!res.ok) throw new Error(`coach ${res.status}`);
      const reply = (await res.json()) as CoachReply;
      applyActions(reply.actions ?? []);
      await streamIn(reply.say || "On it.", reply.actions ?? []);
    } catch {
      setMessages((m) => {
        const copy = [...m];
        copy[copy.length - 1] = {
          role: "assistant",
          content: "Connection hiccup — try that again.",
        };
        return copy;
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      {/* Floating launcher — always reachable, bottom-right */}
      <button
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? "Close coach" : "Ask the coach"}
        className={`fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-full bg-moss text-ink shadow-lg shadow-moss/20 transition hover:bg-moss-soft ${
          open ? "h-12 w-12 justify-center" : "h-14 pl-4 pr-5"
        }`}
      >
        {open ? (
          <X size={20} />
        ) : (
          <>
            <MessageCircle size={20} />
            <span className="text-sm font-semibold">Coach</span>
          </>
        )}
      </button>

      {/* Chat popover */}
      <div
        className={`fixed bottom-24 right-5 z-50 w-[calc(100vw-2.5rem)] sm:w-[400px] origin-bottom-right transition-all duration-200 ${
          open
            ? "scale-100 opacity-100"
            : "pointer-events-none scale-95 opacity-0"
        }`}
      >
        <div className="glass rounded-2xl p-5 flex flex-col h-[70vh] max-h-[540px] shadow-2xl shadow-black/40">
          <div className="flex items-center gap-2 mb-3">
            <MessageCircle size={17} className="text-moss" />
            <h2 className="text-sm font-semibold tracking-wide text-white/90">
              COACH
            </h2>
            <span className="text-[11px] text-white/35 ml-auto">
              knows today · can log &amp; plan
            </span>
            <button
              onClick={() => setOpen(false)}
              aria-label="Close coach"
              className="text-white/40 hover:text-white/80 transition"
            >
              <X size={16} />
            </button>
          </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto space-y-3 pr-1">
        {messages.map((m, i) => (
          <div
            key={i}
            className={`flex ${
              m.role === "user" ? "justify-end" : "justify-start"
            }`}
          >
            <div
              className={`max-w-[88%] text-sm rounded-2xl px-3.5 py-2.5 leading-relaxed ${
                m.role === "user"
                  ? "bg-moss/15 text-moss-soft border border-moss/20 rounded-br-sm"
                  : "bg-white/[0.04] text-white/85 border border-white/8 rounded-bl-sm"
              }`}
            >
              {m.content || (
                <span className="inline-flex gap-1">
                  <Dot /> <Dot d={0.15} /> <Dot d={0.3} />
                </span>
              )}
              {m.actions?.map((a, k) => (
                <ActionCard key={k} action={a} />
              ))}
            </div>
          </div>
        ))}
      </div>

      {messages.length <= 1 && (
        <div className="flex flex-wrap gap-1.5 mt-3">
          {QUICK.map((q) => (
            <button
              key={q}
              onClick={() => send(q)}
              className="text-[11px] text-white/55 bg-white/[0.04] border border-white/8 rounded-full px-2.5 py-1 hover:border-moss/40 hover:text-moss transition"
            >
              {q}
            </button>
          ))}
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
        className="mt-3 flex items-center gap-2"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Tell me what you ate / where you are / what's coming up"
          className="flex-1 bg-white/[0.03] border border-white/8 rounded-xl px-3.5 py-2.5 text-sm placeholder:text-white/25 outline-none focus:border-moss/40 transition"
        />
        <button
          type="submit"
          disabled={busy || !input.trim()}
          className="shrink-0 bg-moss text-ink rounded-xl p-2.5 disabled:opacity-40 hover:bg-moss-soft transition"
          aria-label="send"
        >
          <Send size={16} />
        </button>
          </form>
        </div>
      </div>
    </>
  );
}

function ActionCard({ action }: { action: CoachAction }) {
  if (action.kind === "log") {
    return (
      <div className="mt-2.5 flex items-center gap-2 text-xs bg-moss/10 border border-moss/25 text-moss rounded-lg px-2.5 py-1.5">
        <Check size={13} className="shrink-0" />
        <span className="truncate">
          Logged <span className="font-medium">{action.label}</span> ·{" "}
          {action.macros.calories} kcal · {action.macros.proteinG}g protein
        </span>
      </div>
    );
  }
  return (
    <div className="mt-2.5 rounded-lg border border-white/10 bg-white/[0.03] p-2.5">
      <div className="flex items-center gap-1.5 text-xs font-semibold text-moss-soft mb-1.5">
        <CalendarClock size={13} /> {action.title}
      </div>
      <ul className="space-y-1.5">
        {action.blocks.map((b, i) => (
          <li key={i} className="text-xs flex gap-2">
            <span className="text-moss tabular-nums shrink-0 w-12">
              {b.time}
            </span>
            <span className="text-white/75">
              {b.action}
              <span className="text-white/35"> — {b.why}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Dot({ d = 0 }: { d?: number }) {
  return (
    <span
      className="w-1.5 h-1.5 rounded-full bg-white/40 animate-bounce inline-block"
      style={{ animationDelay: `${d}s` }}
    />
  );
}
