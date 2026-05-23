"use client";

import { useEffect, useState } from "react";
import { useApp } from "@/lib/store";
import { Compass, Settings2 } from "lucide-react";
import { ProfileEditor } from "./ProfileEditor";

export function TopBar() {
  const profile = useApp((s) => s.profile);
  const [groq, setGroq] = useState<boolean | null>(null);
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    fetch("/api/status")
      .then((r) => r.json())
      .then((d) => setGroq(d.groq))
      .catch(() => setGroq(false));
  }, []);

  return (
    <>
    <ProfileEditor open={editing} onClose={() => setEditing(false)} />
    <header className="flex items-center justify-between gap-4 flex-wrap">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-moss/15 border border-moss/30 grid place-items-center">
          <Compass className="text-moss" size={20} />
        </div>
        <div>
          <h1 className="text-lg font-bold tracking-tight">
            Field<span className="text-moss">Fuel</span>
          </h1>
          <p className="text-[11px] text-white/40 -mt-0.5">
            Stay healthy without a routine
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2.5">
        <div className="text-right hidden sm:block">
          <div className="text-sm font-medium text-white/85">
            {profile.name}
          </div>
          <div className="text-[11px] text-white/40">{profile.job}</div>
        </div>
        <button
          onClick={() => setEditing(true)}
          className="w-9 h-9 rounded-full bg-gradient-to-br from-moss to-moss-deep grid place-items-center text-ink font-bold text-sm hover:opacity-90 transition relative group"
          aria-label="Edit profile"
        >
          {profile.name
            .split(" ")
            .map((n) => n[0])
            .join("")}
          <span className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-ink border border-moss/40 grid place-items-center">
            <Settings2 size={9} className="text-moss" />
          </span>
        </button>
        {groq !== null && (
          <span
            className={`text-[10px] px-2 py-1 rounded-full border ${
              groq
                ? "border-moss/30 text-moss bg-moss/10"
                : "border-amber-glow/30 text-amber-glow bg-amber-glow/10"
            }`}
          >
            {groq ? "AI live" : "offline mode"}
          </span>
        )}
      </div>
    </header>
    </>
  );
}
