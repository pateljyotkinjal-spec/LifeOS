import { getDailyNotes, patchDailyNotes } from "@/lib/data/dailyLogs";
import type { UserProfile } from "@/lib/types";

/** Sentinel date used to store UserProfile in daily_logs. */
const PROFILE_DATE = "2000-01-03";

export async function getProfile(): Promise<UserProfile | null> {
  const notes = await getDailyNotes(PROFILE_DATE);
  return (notes.profile as UserProfile | undefined) ?? null;
}

export async function saveProfile(p: UserProfile): Promise<UserProfile> {
  await patchDailyNotes(PROFILE_DATE, { profile: p });
  return p;
}

const ACTIVITY_MULTIPLIERS: Record<UserProfile["activity"], number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  very_active: 1.9,
};

/**
 * Mifflin-St Jeor TDEE with goal adjustment.
 * Returns a minimum of 1200 kcal.
 */
export function calcTDEE(p: UserProfile, currentWeightKg?: number): number {
  const weight = currentWeightKg ?? p.weight_kg;

  const bmr =
    p.sex === "male"
      ? 10 * weight + 6.25 * p.height_cm - 5 * p.age + 5
      : 10 * weight + 6.25 * p.height_cm - 5 * p.age - 161;

  const tdee = bmr * ACTIVITY_MULTIPLIERS[p.activity];

  let adjustment = 0;
  if (p.goal === "lose") {
    // goal_rate is 0.25 | 0.5 | 1.0 lbs/week; 500 kcal deficit = 1 lb/week
    adjustment = -500 * p.goal_rate;
  } else if (p.goal === "gain") {
    adjustment = 250 * p.goal_rate;
  }

  return Math.max(1200, Math.round(tdee + adjustment));
}

export function kgToLbs(kg: number): number {
  return Math.round(kg * 22.0462) / 10; // rounded to 1 decimal
}

export function lbsToKg(lbs: number): number {
  return Math.round((lbs / 2.20462) * 100) / 100; // rounded to 2 decimals
}
