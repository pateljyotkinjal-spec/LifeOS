import { NextResponse } from "next/server";
import { getDailyNotesRange } from "@/lib/data/dailyLogs";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const daysParam = url.searchParams.get("days");
  const days = daysParam ? Math.max(1, parseInt(daysParam, 10)) : 30;

  const range = await getDailyNotesRange(days);
  const logs = range.map(({ date, notes }) => ({
    date,
    done: notes.habits?.done ?? [],
  }));

  return NextResponse.json({ logs });
}
