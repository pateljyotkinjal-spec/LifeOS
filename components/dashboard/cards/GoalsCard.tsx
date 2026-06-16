"use client";

import { useState, useEffect, useRef } from "react";
import { Panel } from "../Panel";
import { Check } from "lucide-react";
import type { GoalItem } from "@/lib/types";

type Scope = "week" | "month";

type GoalsData = {
  week: GoalItem[];
  month: GoalItem[];
};

function GoalList({
  items,
  scope,
  onToggle,
  onAdd,
  onRemove,
}: {
  items: GoalItem[];
  scope: Scope;
  onToggle: (scope: Scope, id: string) => void;
  onAdd: (scope: Scope, text: string) => void;
  onRemove: (scope: Scope, id: string) => void;
}) {
  const [input, setInput] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      const text = input.trim();
      if (!text) return;
      onAdd(scope, text);
      setInput("");
    }
  };

  return (
    <div className="space-y-1.5">
      <ul className="space-y-1.5">
        {items.map((g) => (
          <li key={g.id} className="group flex items-center gap-2 text-sm">
            <button
              onClick={() => onToggle(scope, g.id)}
              className={`grid h-4 w-4 shrink-0 place-items-center rounded-full border transition-colors ${
                g.done ? "border-ok bg-ok text-ink-0" : "border-ink-2 hover:border-ink-3"
              }`}
              aria-label={g.done ? "Mark incomplete" : "Mark complete"}
            >
              {g.done && <Check className="h-2.5 w-2.5" strokeWidth={3} />}
            </button>
            <span
              className={`flex-1 ${g.done ? "text-ink-3 line-through" : "text-ink-4"}`}
            >
              {g.text}
            </span>
            <button
              onClick={() => onRemove(scope, g.id)}
              className="text-ink-3 opacity-0 transition-opacity hover:text-danger group-hover:opacity-100"
              aria-label="Remove goal"
            >
              ×
            </button>
          </li>
        ))}
      </ul>
      <input
        ref={inputRef}
        value={input}
        onChange={(e) => setInput(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Add a goal…"
        className="border-ink-2/60 placeholder:text-ink-3 text-ink-4 w-full rounded border bg-transparent px-2 py-1 text-xs outline-none transition-colors focus:border-ink-2"
      />
    </div>
  );
}

async function fetchGoals(): Promise<GoalsData> {
  const r = await fetch("/api/goals");
  if (!r.ok) throw new Error(`GET /api/goals ${r.status}`);
  return r.json() as Promise<GoalsData>;
}

async function saveScope(scope: Scope, items: GoalItem[]): Promise<GoalsData> {
  const r = await fetch("/api/goals", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ scope, items }),
  });
  if (!r.ok) throw new Error(`POST /api/goals ${r.status}`);
  return r.json() as Promise<GoalsData>;
}

export function GoalsCard() {
  const [goals, setGoals] = useState<GoalsData>({ week: [], month: [] });

  useEffect(() => {
    fetchGoals()
      .then(setGoals)
      .catch((err) => console.error("[GoalsCard] GET failed:", err));
  }, []);

  const optimisticUpdate = (
    next: GoalsData,
    scope: Scope,
    items: GoalItem[],
  ) => {
    setGoals(next);
    saveScope(scope, items).catch((err) => {
      console.error("[GoalsCard] POST failed:", err);
      // Revert to previous state on failure.
      setGoals(goals);
    });
  };

  const handleToggle = (scope: Scope, id: string) => {
    const list = scope === "week" ? goals.week : goals.month;
    const updated = list.map((g) => (g.id === id ? { ...g, done: !g.done } : g));
    const next: GoalsData =
      scope === "week" ? { ...goals, week: updated } : { ...goals, month: updated };
    optimisticUpdate(next, scope, updated);
  };

  const handleAdd = (scope: Scope, text: string) => {
    const newItem: GoalItem = {
      id: crypto.randomUUID(),
      text,
      done: false,
    };
    const list = scope === "week" ? goals.week : goals.month;
    const updated = [...list, newItem];
    const next: GoalsData =
      scope === "week" ? { ...goals, week: updated } : { ...goals, month: updated };
    optimisticUpdate(next, scope, updated);
  };

  const handleRemove = (scope: Scope, id: string) => {
    const list = scope === "week" ? goals.week : goals.month;
    const updated = list.filter((g) => g.id !== id);
    const next: GoalsData =
      scope === "week" ? { ...goals, week: updated } : { ...goals, month: updated };
    optimisticUpdate(next, scope, updated);
  };

  return (
    <Panel eyebrow="Persistent" title="Goals">
      <div className="space-y-4">
        <div>
          <p className="text-ink-3 mb-2 text-[10px] font-medium tracking-[0.18em] uppercase">
            This week
          </p>
          <GoalList
            items={goals.week}
            scope="week"
            onToggle={handleToggle}
            onAdd={handleAdd}
            onRemove={handleRemove}
          />
        </div>
        <div className="border-ink-2/50 border-t pt-3">
          <p className="text-ink-3 mb-2 text-[10px] font-medium tracking-[0.18em] uppercase">
            This month
          </p>
          <GoalList
            items={goals.month}
            scope="month"
            onToggle={handleToggle}
            onAdd={handleAdd}
            onRemove={handleRemove}
          />
        </div>
      </div>
    </Panel>
  );
}
