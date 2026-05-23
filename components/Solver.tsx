"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { SITUATIONS } from "@/lib/seed";
import { useApp } from "@/lib/store";
import { SituationKey, SolverResult } from "@/lib/types";
import { buildDayContext, clientClock } from "@/lib/adapt";
import { Zap, Check, Sparkles, AlertTriangle, RotateCcw } from "lucide-react";

export function Solver() {
  const profile = useApp((s) => s.profile);
  const remaining = useApp((s) => s.remaining)();
  const consumed = useApp((s) => s.consumed)();
  const targets = useApp((s) => s.effectiveTargets)();
  const dayMode = useApp((s) => s.dayMode);
  const addLog = useApp((s) => s.addLog);

  const [active, setActive] = useState<SituationKey | null>(null);
  const [freeText, setFreeText] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<SolverResult | null>(null);
  const [error, setError] = useState(false);
  const [logged, setLogged] = useState<Record<number, boolean>>({});

  async function solve(situation: SituationKey) {
    setActive(situation);
    setLoading(true);
    setResult(null);
    setError(false);
    setLogged({});
    try {
      const { clock, hour } = clientClock();
      const res = await fetch("/api/solve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          profile,
          situation,
          freeText,
          clock,
          dayContext: buildDayContext(dayMode, consumed, targets, hour),
          remaining: {
            calories: remaining.calories,
            proteinG: remaining.proteinG,
          },
        }),
      });
      if (!res.ok) throw new Error(`solve ${res.status}`);
      setResult(await res.json());
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="glass rounded-2xl p-5 sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-white flex items-center gap-2">
            <Zap size={20} className="text-moss" />
            What do I eat right now?
          </h1>
          <p className="text-sm text-white/45 mt-1">
            Pick your actual situation. Get the call in seconds — not “eat more
            protein”.
          </p>
        </div>
      </div>

      {/* Situation grid */}
      <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-2">
        {SITUATIONS.map((s) => {
          const on = active === s.key;
          return (
            <button
              key={s.key}
              onClick={() => solve(s.key)}
              disabled={loading}
              className={`group text-left rounded-xl p-3 border transition disabled:opacity-50 ${
                on
                  ? "border-moss/60 bg-moss/10"
                  : "border-white/8 bg-white/[0.025] hover:border-white/20 hover:bg-white/[0.05]"
              }`}
            >
              <div className="text-xl">{s.emoji}</div>
              <div className="text-sm font-medium text-white/90 mt-1.5 leading-tight">
                {s.label}
              </div>
              <div className="text-[11px] text-white/35 mt-0.5">{s.blurb}</div>
            </button>
          );
        })}
      </div>

      {/* Optional context */}
      <input
        value={freeText}
        onChange={(e) => setFreeText(e.target.value)}
        placeholder="Optional: what's actually available / how much time / any constraint…"
        className="mt-3 w-full bg-white/[0.03] border border-white/8 rounded-xl px-3.5 py-2.5 text-sm placeholder:text-white/25 outline-none focus:border-moss/40 transition"
      />

      {/* Results */}
      <AnimatePresence mode="wait">
        {loading && (
          <motion.div
            key="loading"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="mt-5 space-y-2"
          >
            <div className="skeleton h-6 w-2/3 rounded-lg animate-shimmer" />
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="skeleton h-24 w-full rounded-xl animate-shimmer"
              />
            ))}
            <p className="text-xs text-moss-soft/70 flex items-center gap-1.5 pt-1">
              <Sparkles size={13} className="animate-pulse" />
              Reading the situation…
            </p>
          </motion.div>
        )}

        {!loading && error && (
          <motion.div
            key="error"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="mt-5 flex items-center justify-between gap-3 text-sm text-amber-glow/90 bg-amber-glow/[0.07] border border-amber-glow/15 rounded-xl px-4 py-3"
          >
            <span className="flex items-center gap-2">
              <AlertTriangle size={15} className="shrink-0" />
              Couldn&apos;t reach the brain. Try that again.
            </span>
            {active && (
              <button
                onClick={() => solve(active)}
                className="shrink-0 flex items-center gap-1.5 text-xs border border-amber-glow/30 text-amber-glow rounded-lg px-3 py-1.5 hover:bg-amber-glow/10 transition"
              >
                <RotateCcw size={13} /> Retry
              </button>
            )}
          </motion.div>
        )}

        {!loading && result && (
          <motion.div
            key="result"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-5"
          >
            <div className="flex items-center justify-between gap-3 mb-3">
              <p className="text-[15px] font-medium text-moss-soft leading-snug">
                {result.headline}
              </p>
              <span
                className={`shrink-0 text-[10px] px-2 py-0.5 rounded-full border ${
                  result.source === "groq"
                    ? "border-moss/30 text-moss bg-moss/10"
                    : "border-amber-glow/30 text-amber-glow bg-amber-glow/10"
                }`}
              >
                {result.source === "groq" ? "● Groq live" : "● offline brain"}
              </span>
            </div>

            <div className="space-y-2.5">
              {result.options.map((o, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.07 }}
                  className={`rounded-xl border p-3.5 ${
                    o.rank === 1
                      ? "border-moss/40 bg-moss/[0.06]"
                      : "border-white/8 bg-white/[0.025]"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        {o.rank === 1 && (
                          <span className="text-[10px] font-semibold text-moss bg-moss/15 px-1.5 py-0.5 rounded">
                            BEST CALL
                          </span>
                        )}
                        <h3 className="font-semibold text-white/95">
                          {o.title}
                        </h3>
                      </div>
                      <p className="text-sm text-white/60 mt-1">{o.detail}</p>
                      <p className="text-xs text-moss-soft/80 mt-1.5 italic">
                        “{o.why}”
                      </p>
                    </div>
                    <button
                      onClick={() => {
                        addLog(o.title, o.macros);
                        setLogged((p) => ({ ...p, [i]: true }));
                      }}
                      disabled={logged[i]}
                      className={`shrink-0 text-xs px-3 py-1.5 rounded-lg border transition flex items-center gap-1 ${
                        logged[i]
                          ? "border-moss/40 text-moss bg-moss/10"
                          : "border-white/15 text-white/70 hover:border-moss/40 hover:text-moss"
                      }`}
                    >
                      {logged[i] ? (
                        <>
                          <Check size={13} /> Logged
                        </>
                      ) : (
                        "Log this"
                      )}
                    </button>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 mt-2.5">
                    <Chip>{o.macros.calories} kcal</Chip>
                    <Chip>{o.macros.proteinG}g protein</Chip>
                    <Chip>{o.macros.carbsG}g carb</Chip>
                    <Chip>{o.macros.fatG}g fat</Chip>
                    {o.tags?.slice(0, 3).map((t) => (
                      <span
                        key={t}
                        className="text-[10px] text-moss-soft/70 bg-moss/10 px-1.5 py-0.5 rounded"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                </motion.div>
              ))}
            </div>

            {result.avoid && (
              <div className="mt-3 flex items-start gap-2 text-xs text-amber-glow/90 bg-amber-glow/[0.07] border border-amber-glow/15 rounded-xl px-3 py-2.5">
                <AlertTriangle size={14} className="mt-0.5 shrink-0" />
                <span>
                  <span className="font-semibold">Skip the trap:</span>{" "}
                  {result.avoid}
                </span>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Chip({ children }: { children: React.ReactNode }) {
  return (
    <span className="text-[10px] text-white/55 bg-white/[0.05] border border-white/8 px-1.5 py-0.5 rounded tabular-nums">
      {children}
    </span>
  );
}
