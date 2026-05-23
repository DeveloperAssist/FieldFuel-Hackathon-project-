"use client";

import { useEffect, useState } from "react";
import { TopBar } from "@/components/TopBar";
import { Solver } from "@/components/Solver";
import { SnapMeal } from "@/components/SnapMeal";
import { Coach } from "@/components/Coach";
import { TodayPanel } from "@/components/TodayPanel";

export default function Home() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
      <TopBar />

      <div className="mt-6 grid lg:grid-cols-[1.55fr_1fr] gap-5">
        <div className="space-y-5">
          {mounted ? (
            <Solver />
          ) : (
            <div className="glass rounded-2xl h-72 animate-pulse" />
          )}
          {mounted && <SnapMeal />}
          <div className="lg:hidden">{mounted && <TodayPanel />}</div>
        </div>

        <div className="space-y-5 hidden lg:block">
          {mounted && <TodayPanel />}
          <div className="glass rounded-2xl p-5 text-xs text-white/45 leading-relaxed">
            <p className="text-white/70 font-semibold mb-1.5">
              Why this isn’t another macro app
            </p>
            It answers the only question that matters when you’re tired in a
            gas station at 11pm:{" "}
            <span className="text-moss-soft">
              “what do I actually do, right here, right now?”
            </span>{" "}
            — then adapts the rest of your day around the answer.
          </div>
        </div>
      </div>

      <footer className="mt-8 text-center text-[11px] text-white/25">
        FieldFuel · built for the road · powered by Groq
      </footer>

      {mounted && <Coach />}
    </main>
  );
}
