import { NextResponse } from "next/server";

export const runtime = "nodejs";

// Called daily at 5 AM UTC by Vercel cron (see vercel.json).
// Add any daily reset logic here (e.g. send a morning brief to Telegram).
export async function GET(req: Request) {
  const authHeader = req.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  // Placeholder — extend this with Telegram morning brief, habit reminders, etc.
  console.log("[cron] daily-reset fired at", new Date().toISOString());

  return NextResponse.json({ ok: true, ts: new Date().toISOString() });
}
