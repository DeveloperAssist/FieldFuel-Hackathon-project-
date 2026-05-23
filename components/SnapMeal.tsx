"use client";

import { useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useApp } from "@/lib/store";
import { SnapResult } from "@/lib/types";
import { Camera, Check, Sparkles, X, ScanLine } from "lucide-react";

// Downscale + JPEG-compress before upload so vision calls stay fast and small.
function fileToDataUrl(file: File, maxPx = 1024): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("read failed"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("decode failed"));
      img.onload = () => {
        const scale = Math.min(1, maxPx / Math.max(img.width, img.height));
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) return reject(new Error("no canvas"));
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/jpeg", 0.8));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

export function SnapMeal() {
  const profile = useApp((s) => s.profile);
  const addLog = useApp((s) => s.addLog);

  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<SnapResult | null>(null);
  const [logged, setLogged] = useState(false);

  function reset() {
    setPreview(null);
    setResult(null);
    setLogged(false);
    if (inputRef.current) inputRef.current.value = "";
  }

  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setResult(null);
    setLogged(false);
    setLoading(true);
    try {
      const dataUrl = await fileToDataUrl(file);
      setPreview(dataUrl);
      const res = await fetch("/api/snap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profile, image: dataUrl }),
      });
      setResult(await res.json());
    } catch {
      setResult(null);
    } finally {
      setLoading(false);
    }
  }

  const t = result?.total;

  return (
    <div className="glass rounded-2xl p-5 sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-white flex items-center gap-2">
            <ScanLine size={20} className="text-moss" />
            Snap your plate
          </h2>
          <p className="text-sm text-white/45 mt-1">
            Photo of your thali / tiffin → protein, carbs &amp; calories. Tuned
            for Indian food.
          </p>
        </div>
        {(preview || result) && (
          <button
            onClick={reset}
            className="shrink-0 text-white/30 hover:text-white/70 transition"
            aria-label="clear"
          >
            <X size={18} />
          </button>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={onPick}
        className="hidden"
      />

      {!preview && (
        <button
          onClick={() => inputRef.current?.click()}
          disabled={loading}
          className="mt-5 w-full rounded-xl border border-dashed border-white/15 bg-white/[0.025] hover:border-moss/50 hover:bg-moss/[0.05] transition py-9 flex flex-col items-center gap-2 text-white/55 disabled:opacity-50"
        >
          <Camera size={26} className="text-moss" />
          <span className="text-sm font-medium text-white/80">
            Take a photo or upload
          </span>
          <span className="text-[11px] text-white/35">
            dal-chawal, thali, biryani, dosa — it knows the portions
          </span>
        </button>
      )}

      {preview && (
        <div className="mt-5 flex gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={preview}
            alt="meal"
            className="w-28 h-28 rounded-xl object-cover border border-white/10 shrink-0"
          />
          <div className="min-w-0 flex-1">
            <AnimatePresence mode="wait">
              {loading && (
                <motion.div
                  key="loading"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="space-y-2"
                >
                  <div className="skeleton h-5 w-1/2 rounded-lg animate-shimmer" />
                  <div className="skeleton h-16 w-full rounded-xl animate-shimmer" />
                  <p className="text-xs text-moss-soft/70 flex items-center gap-1.5">
                    <Sparkles size={13} className="animate-pulse" />
                    Reading the plate…
                  </p>
                </motion.div>
              )}

              {!loading && result && (
                <motion.div
                  key="result"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                >
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-[15px] font-medium text-moss-soft leading-snug truncate">
                      {result.dish}
                    </p>
                    <span
                      className={`shrink-0 text-[10px] px-2 py-0.5 rounded-full border ${
                        result.source === "groq"
                          ? "border-moss/30 text-moss bg-moss/10"
                          : "border-amber-glow/30 text-amber-glow bg-amber-glow/10"
                      }`}
                    >
                      {result.source === "groq"
                        ? `● ${result.confidence} confidence`
                        : "● offline brain"}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 mt-2">
                    <Chip>{t?.calories} kcal</Chip>
                    <Chip>{t?.proteinG}g protein</Chip>
                    <Chip>{t?.carbsG}g carb</Chip>
                    <Chip>{t?.fatG}g fat</Chip>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      )}

      {!loading && result && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="mt-4"
        >
          <div className="text-[11px] uppercase tracking-wider text-white/35 mb-2">
            On the plate
          </div>
          <ul className="space-y-1.5">
            {result.items.map((it, i) => (
              <li
                key={i}
                className="flex items-center justify-between text-sm bg-white/[0.03] rounded-lg px-3 py-2"
              >
                <span className="truncate text-white/75">{it.name}</span>
                <span className="shrink-0 text-xs text-white/40 tabular-nums ml-3">
                  {it.macros.calories}kcal · {it.macros.proteinG}p ·{" "}
                  {it.macros.carbsG}c · {it.macros.fatG}f
                </span>
              </li>
            ))}
          </ul>

          {result.note && (
            <p className="text-xs text-moss-soft/80 mt-3 italic">
              “{result.note}”
            </p>
          )}

          <button
            onClick={() => {
              if (t) addLog(result.dish, t);
              setLogged(true);
            }}
            disabled={logged}
            className={`mt-3 w-full text-sm px-3 py-2.5 rounded-xl border transition flex items-center justify-center gap-1.5 ${
              logged
                ? "border-moss/40 text-moss bg-moss/10"
                : "border-white/15 text-white/80 hover:border-moss/50 hover:text-moss"
            }`}
          >
            {logged ? (
              <>
                <Check size={15} /> Added to Today
              </>
            ) : (
              "Log this to Today"
            )}
          </button>
        </motion.div>
      )}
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
