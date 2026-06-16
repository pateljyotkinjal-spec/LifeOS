"use client";

import { useState, useEffect, useRef } from "react";
import { Panel } from "../Panel";
import { Check } from "lucide-react";
import { habits } from "@/lib/config";

type HabitLog = { date: string; done: string[] };

function clientDateKey(): string {
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: tz,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export function HabitTrackerCard() {
  const [done, setDone] = useState<Set<string>>(new Set());
  const [dateKey, setDateKey] = useState<string>("");
  const dirtyRef = useRef(false);

  // Compute today's date key on the client to avoid SSR hydration mismatch.
  useEffect(() => {
    const today = clientDateKey();
    setDateKey(today);

    // Restore from localStorage for instant paint.
    const cacheKey = `lifeos-habits-${today}`;
    const cached = localStorage.getItem(cacheKey);
    if (cached) {
      try {
        const parsed = JSON.parse(cached) as string[];
        if (Array.isArray(parsed)) {
          setDone(new Set(parsed));
        }
      } catch {
        // ignore malformed cache
      }
    }

    // Fetch server state — only apply if user hasn't already toggled.
    fetch(`/api/habits?days=1`)
      .then((r) => r.json())
      .then((data: { logs: HabitLog[] }) => {
        if (dirtyRef.current) return; // user already acted — skip clobbering
        const todayLog = data.logs.find((l) => l.date === today);
        if (todayLog) {
          const serverDone = new Set(todayLog.done);
          setDone(serverDone);
          localStorage.setItem(cacheKey, JSON.stringify(todayLog.done));
        }
      })
      .catch((err) => console.error("[HabitTrackerCard] GET failed:", err));
  }, []);

  const toggle = (habit: string) => {
    if (!dateKey) return;
    dirtyRef.current = true;

    // Compute next state.
    const prevDone = done;
    const nextSet = new Set(prevDone);
    nextSet.has(habit) ? nextSet.delete(habit) : nextSet.add(habit);
    const nextArr = Array.from(nextSet);

    // Optimistic update.
    setDone(nextSet);
    localStorage.setItem(`lifeos-habits-${dateKey}`, JSON.stringify(nextArr));

    // Persist to server.
    fetch(`/api/habits/${dateKey}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ done: nextArr }),
    }).catch((err) => {
      console.error("[HabitTrackerCard] POST failed:", err);
      // Revert optimistic update.
      setDone(prevDone);
      localStorage.setItem(
        `lifeos-habits-${dateKey}`,
        JSON.stringify(Array.from(prevDone)),
      );
    });
  };

  return (
    <Panel
      eyebrow="Daily"
      title="Habits"
      action={
        <span className="nums text-ink-3 text-xs">
          {done.size}/{habits.length}
        </span>
      }
    >
      <div className="grid grid-cols-2 gap-2">
        {habits.map((h) => {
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
