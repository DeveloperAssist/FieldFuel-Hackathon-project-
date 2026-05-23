"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useApp } from "@/lib/store";
import { SEED_PROFILE } from "@/lib/seed";
import { estimateTargets } from "@/lib/adapt";
import { Goal, Profile } from "@/lib/types";
import { X, Wand2, RotateCcw } from "lucide-react";

const GOALS: { key: Goal; label: string }[] = [
  { key: "more_energy", label: "Steady energy" },
  { key: "lose_fat", label: "Lose fat" },
  { key: "maintain", label: "Maintain" },
  { key: "build_muscle", label: "Build muscle" },
];

export function ProfileEditor({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const profile = useApp((s) => s.profile);
  const setProfile = useApp((s) => s.setProfile);
  const [form, setForm] = useState<Profile>(profile);

  // Refill the form from the live profile each time it opens.
  useEffect(() => {
    if (open) setForm(profile);
  }, [open, profile]);

  function set<K extends keyof Profile>(k: K, v: Profile[K]) {
    setForm((f) => ({ ...f, [k]: v }));
  }
  function setTarget(k: keyof Profile["targets"], v: number) {
    setForm((f) => ({ ...f, targets: { ...f.targets, [k]: v } }));
  }

  function recalc() {
    setForm((f) => ({
      ...f,
      targets: { ...f.targets, ...estimateTargets(f) },
    }));
  }

  function save() {
    setProfile(form);
    onClose();
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 grid place-items-center p-4 bg-black/60 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 320, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            className="glass rounded-2xl w-full max-w-lg max-h-[88vh] overflow-y-auto p-5 sm:p-6"
          >
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-lg font-semibold text-white">
                  Make it yours
                </h2>
                <p className="text-xs text-white/40 mt-0.5">
                  Every answer the Coach and Solver give is built around this.
                </p>
              </div>
              <button
                onClick={onClose}
                className="text-white/40 hover:text-white transition"
                aria-label="close"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-3">
              <Field label="Name">
                <input
                  className={input}
                  value={form.name}
                  onChange={(e) => set("name", e.target.value)}
                />
              </Field>
              <Field label="What you do">
                <input
                  className={input}
                  value={form.job}
                  onChange={(e) => set("job", e.target.value)}
                />
              </Field>

              <Field label="Goal">
                <div className="grid grid-cols-2 gap-1.5">
                  {GOALS.map((g) => (
                    <button
                      key={g.key}
                      onClick={() => set("goal", g.key)}
                      className={`text-sm rounded-lg px-3 py-2 border transition ${
                        form.goal === g.key
                          ? "border-moss/50 bg-moss/10 text-moss"
                          : "border-white/8 bg-white/[0.025] text-white/65 hover:border-white/20"
                      }`}
                    >
                      {g.label}
                    </button>
                  ))}
                </div>
              </Field>

              <div className="grid grid-cols-3 gap-2">
                <Field label="Age">
                  <input
                    type="number"
                    className={input}
                    value={form.age}
                    onChange={(e) => set("age", +e.target.value)}
                  />
                </Field>
                <Field label="Weight (kg)">
                  <input
                    type="number"
                    className={input}
                    value={form.weightKg}
                    onChange={(e) => set("weightKg", +e.target.value)}
                  />
                </Field>
                <Field label="Height (cm)">
                  <input
                    type="number"
                    className={input}
                    value={form.heightCm}
                    onChange={(e) => set("heightCm", +e.target.value)}
                  />
                </Field>
              </div>

              <Field label="Dietary notes (allergies, preferences)">
                <input
                  className={input}
                  value={form.dietNotes}
                  placeholder="e.g. no pork, lactose-light"
                  onChange={(e) => set("dietNotes", e.target.value)}
                />
              </Field>

              <div className="border-t border-white/8 pt-3">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs uppercase tracking-wider text-white/40">
                    Daily targets
                  </span>
                  <button
                    onClick={recalc}
                    className="text-xs flex items-center gap-1.5 text-moss hover:text-moss-soft transition"
                  >
                    <Wand2 size={13} /> Recalculate from stats
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Field label="Calories">
                    <input
                      type="number"
                      className={input}
                      value={form.targets.calories}
                      onChange={(e) => setTarget("calories", +e.target.value)}
                    />
                  </Field>
                  <Field label="Protein (g)">
                    <input
                      type="number"
                      className={input}
                      value={form.targets.proteinG}
                      onChange={(e) => setTarget("proteinG", +e.target.value)}
                    />
                  </Field>
                  <Field label="Water (ml)">
                    <input
                      type="number"
                      className={input}
                      value={form.targets.waterMl}
                      onChange={(e) => setTarget("waterMl", +e.target.value)}
                    />
                  </Field>
                  <Field label="Move (min)">
                    <input
                      type="number"
                      className={input}
                      value={form.targets.moveMin}
                      onChange={(e) => setTarget("moveMin", +e.target.value)}
                    />
                  </Field>
                </div>
                <p className="text-[11px] text-white/30 mt-2 leading-relaxed">
                  These are baselines. FieldFuel flexes them around how the day
                  is actually going.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 mt-5">
              <button
                onClick={save}
                className="flex-1 bg-moss text-ink font-semibold rounded-xl py-2.5 text-sm hover:bg-moss-soft transition"
              >
                Save
              </button>
              <button
                onClick={() => setForm(SEED_PROFILE)}
                className="flex items-center gap-1.5 text-xs text-white/45 hover:text-white/80 border border-white/10 rounded-xl px-3 py-2.5 transition"
              >
                <RotateCcw size={13} /> Demo profile
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

const input =
  "w-full bg-white/[0.03] border border-white/8 rounded-lg px-3 py-2 text-sm text-white outline-none focus:border-moss/40 transition";

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="text-[11px] text-white/45 mb-1 block">{label}</span>
      {children}
    </label>
  );
}
