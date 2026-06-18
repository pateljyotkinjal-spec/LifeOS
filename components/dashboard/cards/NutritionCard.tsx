"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { Panel } from "../Panel";
import type { Meal } from "@/lib/types";

// Default fallback — overridden by profile TDEE on mount
const DEFAULT_TARGET_KCAL = 2200;

/** YYYY-MM-DD in the browser's local timezone — no SSR, avoids hydration mismatch. */
function todayKey(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function mealTotals(meals: Meal[]) {
  return meals.reduce(
    (a, m) => ({ kcal: a.kcal + m.kcal, p: a.p + m.p, c: a.c + m.c, f: a.f + m.f }),
    { kcal: 0, p: 0, c: 0, f: 0 },
  );
}

function Macro({ label, value, unit }: { label: string; value: number; unit: string }) {
  return (
    <div className="text-center">
      <p className="nums text-ink-4 text-sm font-semibold">
        {value}
        <span className="text-ink-3 text-xs">{unit}</span>
      </p>
      <p className="text-ink-3 text-[10px] tracking-wide uppercase">{label}</p>
    </div>
  );
}

type EditState = {
  mealId: string;
  kcal: string;
  p: string;
  c: string;
  f: string;
};

export function NutritionCard() {
  const [meals, setMeals] = useState<Meal[]>([]);
  const [loading, setLoading] = useState(true);
  const [inputText, setInputText] = useState("");
  const [estimating, setEstimating] = useState(false);
  const [editState, setEditState] = useState<EditState | null>(null);
  const [persisting, setPersisting] = useState(false);
  const [targetKcal, setTargetKcal] = useState(DEFAULT_TARGET_KCAL);
  const dateRef = useRef<string>("");
  const redistributeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Derive today key once on mount (client-only)
  useEffect(() => {
    dateRef.current = todayKey();
  }, []);

  // Load meals and profile on mount
  useEffect(() => {
    const date = todayKey();
    dateRef.current = date;

    Promise.all([
      fetch(`/api/nutrition?date=${date}`).then((r) => r.json()) as Promise<{ meals?: Meal[] }>,
      fetch("/api/profile").then((r) => r.json()) as Promise<{ profile: unknown; tdee: number | null }>,
    ])
      .then(([nutritionData, profileData]) => {
        setMeals(nutritionData.meals ?? []);
        if (profileData.tdee) setTargetKcal(profileData.tdee);
      })
      .catch((e) => console.error("[NutritionCard] load failed:", e))
      .finally(() => setLoading(false));
  }, []);

  /** Persist full meals array to server. */
  const persist = useCallback(async (nextMeals: Meal[]) => {
    setPersisting(true);
    try {
      const res = await fetch("/api/nutrition", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date: dateRef.current, meals: nextMeals }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        console.error("[NutritionCard] persist failed:", err);
      }
    } catch (e) {
      console.error("[NutritionCard] persist error:", e);
    } finally {
      setPersisting(false);
    }
  }, []);

  /** Add a meal via text estimation. */
  async function handleAddMeal(e: React.FormEvent) {
    e.preventDefault();
    const text = inputText.trim();
    if (!text || estimating) return;

    setEstimating(true);
    try {
      const res = await fetch("/api/nutrition/estimate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      const macros = (await res.json()) as { kcal: number; p: number; c: number; f: number };

      const meal: Meal = {
        id: crypto.randomUUID(),
        t: new Date().toISOString(),
        n: text,
        kcal: macros.kcal,
        p: macros.p,
        c: macros.c,
        f: macros.f,
        estimated: true,
      };

      const next = [...meals, meal];
      setMeals(next);
      setInputText("");
      await persist(next);
    } catch (e) {
      console.error("[NutritionCard] estimate failed:", e);
    } finally {
      setEstimating(false);
    }
  }

  /** Open inline editor for a meal. */
  function openEdit(meal: Meal) {
    setEditState({
      mealId: meal.id,
      kcal: String(meal.kcal),
      p: String(meal.p),
      c: String(meal.c),
      f: String(meal.f),
    });
  }

  /** Commit inline edit — update meals and persist. */
  async function commitEdit() {
    if (!editState) return;

    const kcal = Math.round(Number(editState.kcal) || 0);
    const p = Math.round(Number(editState.p) || 0);
    const c = Math.round(Number(editState.c) || 0);
    const f = Math.round(Number(editState.f) || 0);

    const next = meals.map((m) =>
      m.id === editState.mealId ? { ...m, kcal, p, c, f, estimated: false } : m,
    );
    setMeals(next);
    setEditState(null);
    await persist(next);
  }

  /** When a macro (p/c/f) changes in the editor, recompute kcal instantly. */
  function handleMacroChange(field: "p" | "c" | "f", val: string) {
    if (!editState) return;
    const next = { ...editState, [field]: val };
    const p = Number(next.p) || 0;
    const c = Number(next.c) || 0;
    const f = Number(next.f) || 0;
    next.kcal = String(Math.round(4 * p + 4 * c + 9 * f));
    setEditState(next);
  }

  /** When kcal changes in the editor, debounce then redistribute macros. */
  function handleKcalChange(val: string) {
    if (!editState) return;
    setEditState({ ...editState, kcal: val });

    if (redistributeTimerRef.current) clearTimeout(redistributeTimerRef.current);

    redistributeTimerRef.current = setTimeout(async () => {
      const kcal = Math.round(Number(val) || 0);
      if (kcal <= 0 || !editState) return;

      // Find the meal name for this edit
      const meal = meals.find((m) => m.id === editState.mealId);
      if (!meal) return;

      try {
        const res = await fetch("/api/nutrition/redistribute", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: meal.n, kcal }),
        });
        const macros = (await res.json()) as { p: number; c: number; f: number };
        setEditState((prev) =>
          prev
            ? {
                ...prev,
                kcal: val,
                p: String(macros.p),
                c: String(macros.c),
                f: String(macros.f),
              }
            : prev,
        );
      } catch (e) {
        console.error("[NutritionCard] redistribute failed:", e);
      }
    }, 600);
  }

  /** Delete a meal and persist. */
  async function deleteMeal(id: string) {
    const next = meals.filter((m) => m.id !== id);
    setMeals(next);
    if (editState?.mealId === id) setEditState(null);
    await persist(next);
  }

  const totals = mealTotals(meals);
  const pct = Math.min(100, Math.round((totals.kcal / targetKcal) * 100));

  return (
    <Panel eyebrow="Today" title="Nutrition">
      {/* Kcal summary + progress bar */}
      <div className="mb-4">
        <div className="flex items-baseline justify-between">
          {loading ? (
            <span className="bg-ink-2/60 h-7 w-16 animate-pulse rounded" />
          ) : (
            <span className="nums text-ink-4 text-2xl font-semibold">{totals.kcal}</span>
          )}
          <span className="nums text-ink-3 text-xs">/ {targetKcal} kcal</span>
        </div>
        <div className="bg-ink-2/60 mt-2 h-1.5 overflow-hidden rounded-full">
          <div
            className="bg-accent h-full rounded-full transition-all duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {/* Macro cells */}
      <div className="border-ink-2/60 mb-4 grid grid-cols-3 gap-2 rounded-lg border py-2">
        <Macro label="Protein" value={totals.p} unit="g" />
        <Macro label="Carbs" value={totals.c} unit="g" />
        <Macro label="Fat" value={totals.f} unit="g" />
      </div>

      {/* Meal list */}
      {loading ? (
        <div className="space-y-2">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-ink-2/40 h-5 animate-pulse rounded" />
          ))}
        </div>
      ) : meals.length === 0 ? (
        <p className="text-ink-3 mb-3 text-center text-xs">No meals logged yet</p>
      ) : (
        <ul className="mb-3 space-y-1">
          {meals.map((m) => (
            <li key={m.id}>
              {editState?.mealId === m.id ? (
                /* Inline editor */
                <div className="border-ink-2/60 bg-ink-1/60 rounded-lg border p-2">
                  <p className="text-ink-4 mb-2 truncate text-xs font-medium">{m.n}</p>
                  <div className="mb-2 grid grid-cols-4 gap-1.5">
                    {(
                      [
                        { key: "kcal" as const, label: "kcal" },
                        { key: "p" as const, label: "P(g)" },
                        { key: "c" as const, label: "C(g)" },
                        { key: "f" as const, label: "F(g)" },
                      ] as const
                    ).map(({ key, label }) => (
                      <label key={key} className="flex flex-col gap-0.5">
                        <span className="text-ink-3 text-[9px] uppercase tracking-wide">
                          {label}
                        </span>
                        <input
                          type="number"
                          min={0}
                          className="bg-ink-0 border-ink-2/60 text-ink-4 nums w-full rounded border px-1.5 py-1 text-xs focus:outline-none"
                          value={editState[key]}
                          onChange={(e) => {
                            const v = e.target.value;
                            if (key === "kcal") {
                              handleKcalChange(v);
                            } else {
                              // key is narrowed to "p" | "c" | "f" here
                              handleMacroChange(key as "p" | "c" | "f", v);
                            }
                          }}
                        />
                      </label>
                    ))}
                  </div>
                  <div className="flex gap-1.5">
                    <button
                      onClick={commitEdit}
                      disabled={persisting}
                      className="bg-accent text-accent-fg rounded px-2 py-1 text-[10px] font-medium disabled:opacity-50"
                    >
                      Save
                    </button>
                    <button
                      onClick={() => setEditState(null)}
                      className="text-ink-3 hover:text-ink-4 rounded px-2 py-1 text-[10px]"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={() => deleteMeal(m.id)}
                      className="text-danger ml-auto rounded px-2 py-1 text-[10px]"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ) : (
                /* Normal row — click to edit */
                <button
                  onClick={() => openEdit(m)}
                  className="hover:bg-ink-1/60 flex w-full items-center justify-between rounded px-1 py-1 text-left text-sm transition-colors"
                >
                  <span className="text-ink-4 truncate">
                    {m.n}
                    {m.estimated && (
                      <span className="text-ink-3 ml-1 text-[9px]">~</span>
                    )}
                  </span>
                  <span className="nums text-ink-3 ml-2 shrink-0 text-xs">
                    {m.kcal}
                  </span>
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      {/* Add meal input */}
      <form onSubmit={handleAddMeal} className="mt-auto">
        <div className="border-ink-2/60 bg-ink-1/40 flex items-center gap-2 rounded-lg border px-2 py-1.5">
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder={estimating ? "Estimating…" : "Add a meal…"}
            disabled={estimating}
            className="min-w-0 flex-1 bg-transparent text-xs placeholder:text-ink-3 text-ink-4 focus:outline-none disabled:opacity-60"
          />
          {estimating && (
            <span className="border-ink-3 h-3 w-3 animate-spin rounded-full border border-t-transparent" />
          )}
          <button
            type="submit"
            disabled={!inputText.trim() || estimating}
            className="text-accent text-xs font-medium disabled:opacity-40"
          >
            Add
          </button>
        </div>
      </form>
    </Panel>
  );
}
