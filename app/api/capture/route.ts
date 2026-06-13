import { NextResponse } from "next/server";
import { ingestCapture } from "@/lib/capture";

export const runtime = "nodejs";

/** Web capture form -> same pipeline as the Telegram webhook. Gated by middleware. */
export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "bad request" }, { status: 400 });
  }
  const text =
    body && typeof (body as { text?: unknown }).text === "string"
      ? (body as { text: string }).text.trim()
      : "";
  if (!text) {
    return NextResponse.json({ error: "text required" }, { status: 400 });
  }

  try {
    const result = await ingestCapture({ text, source: "web" });
    return NextResponse.json({ ok: true, result });
  } catch (e) {
    console.error("[/api/capture] failed:", e);
    return NextResponse.json({ error: "capture failed" }, { status: 500 });
  }
}
