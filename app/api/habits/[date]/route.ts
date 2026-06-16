import { NextResponse } from "next/server";
import { patchDailyNotes } from "@/lib/data/dailyLogs";
import { habits } from "@/lib/config";

export const runtime = "nodejs";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export async function POST(
  req: Request,
  { params }: { params: Promise<{ date: string }> },
) {
  const { date } = await params;

  if (!DATE_RE.test(date)) {
    return NextResponse.json({ error: "invalid date format" }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "bad request" }, { status: 400 });
  }

  const b = (body ?? {}) as Record<string, unknown>;
  if (!Array.isArray(b.done) || !b.done.every((d) => typeof d === "string")) {
    return NextResponse.json({ error: "done must be string[]" }, { status: 400 });
  }

  const done = b.done as string[];
  const merged = await patchDailyNotes(date, {
    habits: { done, total: habits.length },
  });

  return NextResponse.json({ habits: merged.habits });
}
