"use client";

import { motion } from "framer-motion";

export function Ring({
  value,
  max,
  label,
  unit,
  color,
  size = 96,
  paceFrac,
  paceLabel,
}: {
  value: number;
  max: number;
  label: string;
  unit: string;
  color: string;
  size?: number;
  paceFrac?: number; // where you'd expect to be by now (0..1)
  paceLabel?: string; // "on track" | "behind" | "ahead"
}) {
  const pct = Math.max(0, Math.min(1, max > 0 ? value / max : 0));
  const stroke = 9;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const over = value > max;

  return (
    <div className="flex flex-col items-center gap-1.5">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            stroke="rgba(255,255,255,0.07)"
            strokeWidth={stroke}
            fill="none"
          />
          <motion.circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            stroke={over ? "#fbbf24" : color}
            strokeWidth={stroke}
            fill="none"
            strokeLinecap="round"
            strokeDasharray={c}
            initial={{ strokeDashoffset: c }}
            animate={{ strokeDashoffset: c - pct * c }}
            transition={{ duration: 0.9, ease: "easeOut" }}
            style={{ filter: `drop-shadow(0 0 6px ${over ? "#fbbf24" : color}66)` }}
          />
        </svg>
        {paceFrac != null && (
          <div
            className="absolute inset-0 pointer-events-none"
            style={{ transform: `rotate(${Math.min(1, paceFrac) * 360}deg)` }}
            title="where you'd expect to be by now"
          >
            <div
              className="absolute left-1/2 top-0 -translate-x-1/2 w-[2px] rounded-full bg-white/60"
              style={{ height: stroke + 7 }}
            />
          </div>
        )}
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-lg font-semibold tabular-nums">
            {Math.round(value)}
          </span>
          <span className="text-[10px] text-white/40">/ {Math.round(max)}</span>
        </div>
      </div>
      <div className="text-center">
        <div className="text-xs font-medium text-white/80">{label}</div>
        {paceLabel ? (
          <div
            className={`text-[10px] ${
              paceLabel === "behind"
                ? "text-amber-glow/80"
                : paceLabel === "ahead"
                ? "text-sky-300/80"
                : "text-moss-soft/70"
            }`}
          >
            {paceLabel}
          </div>
        ) : (
          <div className="text-[10px] text-white/35">{unit}</div>
        )}
      </div>
    </div>
  );
}
