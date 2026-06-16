import { getDailyNotes, patchDailyNotes } from "@/lib/data/dailyLogs";
import type { Meal } from "@/lib/types";

/** Read meals for a given date. Returns [] if none logged. */
export async function getMeals(date: string, userId?: string): Promise<Meal[]> {
  const notes = await getDailyNotes(date, userId);
  return notes.nutrition?.meals ?? [];
}

/** Persist the full meals array for a given date. Returns the meals back. */
export async function setMeals(
  date: string,
  meals: Meal[],
  userId?: string,
): Promise<Meal[]> {
  await patchDailyNotes(date, { nutrition: { meals } }, userId);
  return meals;
}

/** Sum macros across a meal array. */
export function mealTotals(meals: Meal[]): {
  kcal: number;
  p: number;
  c: number;
  f: number;
} {
  return meals.reduce(
    (acc, m) => ({
      kcal: acc.kcal + m.kcal,
      p: acc.p + m.p,
      c: acc.c + m.c,
      f: acc.f + m.f,
    }),
    { kcal: 0, p: 0, c: 0, f: 0 },
  );
}
