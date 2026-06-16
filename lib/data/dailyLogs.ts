import { supabaseAdmin } from "@/lib/supabase/server";
import { USER_ID, USER_TIMEZONE } from "@/lib/env";
import type { DailyNotes } from "@/lib/types";

/**
 * Returns YYYY-MM-DD for "today" in the user's timezone.
 * Uses Intl.DateTimeFormat with "en-CA" locale which yields YYYY-MM-DD format.
 */
export function localDateKey(tz?: string): string {
  const timeZone = tz ?? USER_TIMEZONE;
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

/** Read daily_logs for (userId, date) and parse the notes JSON. Returns {} on missing or error. */
export async function getDailyNotes(date: string, userId?: string): Promise<DailyNotes> {
  const uid = userId ?? USER_ID;
  const { data, error } = await supabaseAdmin()
    .from("daily_logs")
    .select("notes")
    .eq("user_id", uid)
    .eq("log_date", date)
    .maybeSingle();

  if (error) {
    console.error("[dailyLogs] getDailyNotes failed:", error.message);
    return {};
  }
  if (!data?.notes) return {};
  try {
    return JSON.parse(data.notes as string) as DailyNotes;
  } catch {
    console.error("[dailyLogs] getDailyNotes: failed to parse notes JSON for", date);
    return {};
  }
}

/**
 * Shallow-merge patch over existing notes for (userId, date), then upsert.
 * Returns the merged DailyNotes. Logs errors.
 */
export async function patchDailyNotes(
  date: string,
  patch: Partial<DailyNotes>,
  userId?: string,
): Promise<DailyNotes> {
  const uid = userId ?? USER_ID;
  const existing = await getDailyNotes(date, uid);
  const merged: DailyNotes = { ...existing, ...patch };

  const { error } = await supabaseAdmin()
    .from("daily_logs")
    .upsert(
      {
        user_id: uid,
        log_date: date,
        notes: JSON.stringify(merged),
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id,log_date" },
    );

  if (error) {
    console.error("[dailyLogs] patchDailyNotes failed:", error.message);
  }
  return merged;
}

/** Fetch last N daily_logs rows ordered by log_date desc, parse each notes field. */
export async function getDailyNotesRange(
  days: number,
  userId?: string,
): Promise<{ date: string; notes: DailyNotes }[]> {
  const uid = userId ?? USER_ID;
  const { data, error } = await supabaseAdmin()
    .from("daily_logs")
    .select("log_date, notes")
    .eq("user_id", uid)
    .order("log_date", { ascending: false })
    .limit(days);

  if (error) {
    console.error("[dailyLogs] getDailyNotesRange failed:", error.message);
    return [];
  }

  return (data ?? []).map((row) => {
    let notes: DailyNotes = {};
    try {
      if (row.notes) notes = JSON.parse(row.notes as string) as DailyNotes;
    } catch {
      console.error("[dailyLogs] getDailyNotesRange: failed to parse notes for", row.log_date);
    }
    return { date: row.log_date as string, notes };
  });
}
