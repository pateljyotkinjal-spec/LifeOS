import { NextResponse } from "next/server";
import {
  getDailyNotesRange,
  localDateKey,
} from "@/lib/data/dailyLogs";
import { getMeals, setMeals, mealTotals } from "@/lib/data/nutrition";
import type { Meal } from "@/lib/types";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const daysParam = url.searchParams.get("days");

  // Range query: ?days=N
  if (daysParam !== null) {
    const n = Math.max(1, Math.min(365, parseInt(daysParam, 10) || 30));
    const rows = await getDailyNotesRange(n);

    const days = rows
      .filter((r) => (r.notes.nutrition?.meals?.length ?? 0) > 0)
      .map((r) => {
        const meals = r.notes.nutrition!.meals;
        const totals = mealTotals(meals);
        return {
          date: r.date,
          kcal: totals.kcal,
          p: totals.p,
          c: totals.c,
          f: totals.f,
          meals,
        };
      });

    return NextResponse.json({ days });
  }

  // Single-day query: ?date=YYYY-MM-DD (default today)
  const date = url.searchParams.get("date") ?? localDateKey();
  const meals = await getMeals(date);
  const totals = mealTotals(meals);

  return NextResponse.json({ date, meals, totals });
}

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "bad request" }, { status: 400 });
  }

  const b = (body ?? {}) as Record<string, unknown>;
  const date =
    typeof b.date === "string" && b.date.trim() ? b.date.trim() : localDateKey();

  if (!Array.isArray(b.meals)) {
    return NextResponse.json({ error: "meals must be an array" }, { status: 400 });
  }

  // Validate each meal loosely — accept the shape from client
  const meals = (b.meals as unknown[]).filter(
    (m): m is Meal =>
      m !== null &&
      typeof m === "object" &&
      typeof (m as Record<string, unknown>).id === "string" &&
      typeof (m as Record<string, unknown>).n === "string",
  );

  const saved = await setMeals(date, meals);
  const totals = mealTotals(saved);

  return NextResponse.json({ meals: saved, totals });
}
