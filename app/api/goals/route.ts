import { NextResponse } from "next/server";
import { getDailyNotes, patchDailyNotes } from "@/lib/data/dailyLogs";
import type { GoalItem } from "@/lib/types";

export const runtime = "nodejs";

/** Sentinel date — goals are persistent, never auto-cleared. */
const GOALS_DATE = "2000-01-01";

export async function GET() {
  const notes = await getDailyNotes(GOALS_DATE);
  return NextResponse.json({
    week: notes.goals_week_items ?? [],
    month: notes.goals_month_items ?? [],
  });
}

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "bad request" }, { status: 400 });
  }

  const b = (body ?? {}) as Record<string, unknown>;
  const scope = b.scope;
  if (scope !== "week" && scope !== "month") {
    return NextResponse.json({ error: 'scope must be "week" or "month"' }, { status: 400 });
  }

  if (
    !Array.isArray(b.items) ||
    !b.items.every(
      (item) =>
        item !== null &&
        typeof item === "object" &&
        typeof (item as Record<string, unknown>).id === "string" &&
        typeof (item as Record<string, unknown>).text === "string" &&
        typeof (item as Record<string, unknown>).done === "boolean",
    )
  ) {
    return NextResponse.json({ error: "items must be GoalItem[]" }, { status: 400 });
  }

  const items = b.items as GoalItem[];
  const patchKey =
    scope === "week" ? "goals_week_items" : "goals_month_items";

  const merged = await patchDailyNotes(GOALS_DATE, { [patchKey]: items });

  return NextResponse.json({
    week: merged.goals_week_items ?? [],
    month: merged.goals_month_items ?? [],
  });
}
