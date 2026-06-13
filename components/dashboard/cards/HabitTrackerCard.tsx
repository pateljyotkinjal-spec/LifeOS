"use client";

import { useState } from "react";
import { Panel } from "../Panel";
import { Check } from "lucide-react";

// Placeholder — synced to daily_logs.notes JSON via /api/habits/[date] in Part 5.3.
const HABITS = [
  "Workout",
  "Read 20m",
  "No sugar",
  "Deep work 2h",
  "Walk 8k steps",
  "Sleep by 11",
];

export function HabitTrackerCard() {
  const [done, setDone] = useState<Set<string>>(new Set(["Workout", "Read 20m"]));

  const toggle = (h: string) =>
    setDone((prev) => {
      const next = new Set(prev);
      next.has(h) ? next.delete(h) : next.add(h);
      return next;
    });

  return (
    <Panel
      eyebrow="Daily"
      title="Habits"
      action={
        <span className="nums text-ink-3 text-xs">
          {done.size}/{HABITS.length}
        </span>
      }
    >
      <div className="grid grid-cols-2 gap-2">
        {HABITS.map((h) => {
          const isDone = done.has(h);
          return (
            <button
              key={h}
              onClick={() => toggle(h)}
              className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-left text-sm transition-colors ${
                isDone
                  ? "border-ok/40 bg-ok/10 text-ink-4"
                  : "border-ink-2/60 text-ink-3 hover:border-ink-2 hover:text-ink-4"
              }`}
            >
              <span
                className={`grid h-4 w-4 shrink-0 place-items-center rounded border transition-colors ${
                  isDone ? "border-ok bg-ok text-ink-0" : "border-ink-2"
                }`}
              >
                {isDone && <Check className="h-3 w-3" strokeWidth={3} />}
              </span>
              <span className="truncate">{h}</span>
            </button>
          );
        })}
      </div>
    </Panel>
  );
}
