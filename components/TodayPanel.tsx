"use client";

import { useApp } from "@/lib/store";
import { Ring } from "./Ring";
import { DAY_MODES, clientClock, expectedFraction, paceStatus } from "@/lib/adapt";
import { Droplets, Footprints, Trash2 } from "lucide-react";

const PACE_WORD = { behind: "behind", on: "on track", ahead: "ahead" } as const;

export function TodayPanel() {
  const log = useApp((s) => s.log);
  const consumed = useApp((s) => s.consumed)();
  const targets = useApp((s) => s.effectiveTargets)();
  const dayMode = useApp((s) => s.dayMode);
  const setDayMode = useApp((s) => s.setDayMode);
  const addWater = useApp((s) => s.addWater);
  const addMove = useApp((s) => s.addMove);
  const removeLog = useApp((s) => s.removeLog);

  const { hour } = clientClock();
  const expected = expectedFraction(hour);

  function pace(value: number, max: number) {
    const word =
      PACE_WORD[paceStatus(max > 0 ? value / max : 0, expected)];
    return { paceFrac: expected, paceLabel: word };
  }

  return (
    <div className="glass rounded-2xl p-5">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-sm font-semibold tracking-wide text-white/90">
          TODAY
        </h2>
        <span className="text-[11px] text-white/40">
          tick = where you should be by now
        </span>
      </div>

      {/* How the day is actually going — reshapes every target + AI answer */}
      <div className="grid grid-cols-4 gap-1.5 mb-4">
        {DAY_MODES.map((m) => {
          const on = dayMode === m.key;
          return (
            <button
              key={m.key}
              onClick={() => setDayMode(m.key)}
              title={m.blurb}
              className={`rounded-lg px-1.5 py-1.5 border text-center transition ${
                on
                  ? "border-moss/50 bg-moss/10"
                  : "border-white/8 bg-white/[0.02] hover:border-white/20"
              }`}
            >
              <div className="text-sm leading-none">{m.emoji}</div>
              <div
                className={`text-[10px] mt-1 ${
                  on ? "text-moss" : "text-white/55"
                }`}
              >
                {m.label}
              </div>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Ring
          value={consumed.calories}
          max={targets.calories}
          label="Calories"
          unit="kcal"
          color="#34d399"
          size={92}
          {...pace(consumed.calories, targets.calories)}
        />
        <Ring
          value={consumed.proteinG}
          max={targets.proteinG}
          label="Protein"
          unit="grams"
          color="#6ee7b7"
          size={92}
          {...pace(consumed.proteinG, targets.proteinG)}
        />
        <Ring
          value={consumed.waterMl}
          max={targets.waterMl}
          label="Water"
          unit="ml"
          color="#38bdf8"
          size={92}
          {...pace(consumed.waterMl, targets.waterMl)}
        />
        <Ring
          value={consumed.moveMin}
          max={targets.moveMin}
          label="Move"
          unit="min"
          color="#a78bfa"
          size={92}
          {...pace(consumed.moveMin, targets.moveMin)}
        />
      </div>

      <div className="mt-4 space-y-2">
        <div className="flex items-center gap-2">
          <span className="text-xs text-white/45 flex items-center gap-1 w-20">
            <Droplets size={13} /> water
          </span>
          {[250, 500, 750].map((ml) => (
            <button
              key={ml}
              onClick={() => addWater(ml)}
              className="text-xs px-2.5 py-1 rounded-lg bg-sky-400/10 text-sky-300 border border-sky-400/20 hover:bg-sky-400/20 transition"
            >
              +{ml}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-white/45 flex items-center gap-1 w-20">
            <Footprints size={13} /> move
          </span>
          {[10, 20, 30].map((min) => (
            <button
              key={min}
              onClick={() => addMove(min)}
              className="text-xs px-2.5 py-1 rounded-lg bg-violet-400/10 text-violet-300 border border-violet-400/20 hover:bg-violet-400/20 transition"
            >
              +{min}m
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 border-t border-white/5 pt-3">
        <div className="text-[11px] uppercase tracking-wider text-white/35 mb-2">
          Logged today
        </div>
        {log.length === 0 ? (
          <p className="text-xs text-white/30 py-3 text-center">
            Nothing logged yet — solve a situation, ask the Coach, or tap a
            quick-add.
          </p>
        ) : (
          <ul className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
            {log.map((l) => (
              <li
                key={l.id}
                className="flex items-center justify-between text-xs bg-white/[0.03] rounded-lg px-2.5 py-1.5"
              >
                <span className="truncate text-white/75">{l.label}</span>
                <span className="flex items-center gap-2 shrink-0">
                  <span className="text-white/40 tabular-nums">
                    {l.macros.calories > 0
                      ? `${l.macros.calories}kcal · ${l.macros.proteinG}p`
                      : l.moveMin
                      ? `${l.moveMin}min`
                      : `${l.waterMl ?? 0}ml`}
                  </span>
                  <button
                    onClick={() => removeLog(l.id)}
                    className="text-white/25 hover:text-red-400 transition"
                    aria-label="remove"
                  >
                    <Trash2 size={13} />
                  </button>
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
