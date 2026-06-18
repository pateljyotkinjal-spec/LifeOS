import { NextResponse } from "next/server";
import { getDailyNotesRange, patchDailyNotes, localDateKey } from "@/lib/data/dailyLogs";
import { kgToLbs, lbsToKg } from "@/lib/data/profile";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const daysParam = url.searchParams.get("days");
  const n = Math.max(1, Math.min(365, parseInt(daysParam ?? "30", 10) || 30));

  const rows = await getDailyNotesRange(n);
  const logs = rows
    .filter((r) => r.notes.weight != null)
    .map((r) => ({
      date: r.date,
      kg: r.notes.weight!.kg,
      lbs: r.notes.weight!.lbs,
    }));

  return NextResponse.json({ logs });
}

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid JSON" }, { status: 400 });
  }

  const b = (body ?? {}) as Record<string, unknown>;

  let kg: number;
  let lbs: number;

  if (typeof b.kg === "number" && b.kg > 0) {
    kg = Math.round(b.kg * 100) / 100;
    lbs = kgToLbs(kg);
  } else if (typeof b.lbs === "number" && b.lbs > 0) {
    lbs = Math.round(b.lbs * 10) / 10;
    kg = lbsToKg(lbs);
  } else {
    return NextResponse.json(
      { error: "Provide either kg or lbs (positive number)" },
      { status: 400 },
    );
  }

  const date =
    typeof b.date === "string" && b.date.trim() ? b.date.trim() : localDateKey();

  await patchDailyNotes(date, { weight: { kg, lbs } });

  return NextResponse.json({ date, kg, lbs });
}
