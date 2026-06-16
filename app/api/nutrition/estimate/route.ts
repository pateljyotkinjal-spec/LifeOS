import { NextResponse } from "next/server";
import { getGemini, GEMINI_MODEL } from "@/lib/clients";

export const runtime = "nodejs";

const SYSTEM = `You are a nutrition estimator. Given a meal description, return JSON {kcal,p,c,f} as integers — total calories and grams of protein, carbs, fat. Be realistic.`;

const FALLBACK = { kcal: 0, p: 0, c: 0, f: 0 };

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "bad request" }, { status: 400 });
  }

  const text =
    typeof (body as Record<string, unknown>).text === "string"
      ? ((body as Record<string, unknown>).text as string).trim()
      : "";

  if (!text) {
    return NextResponse.json(FALLBACK);
  }

  const gemini = getGemini();
  if (!gemini) {
    console.warn("[nutrition/estimate] Gemini unavailable — returning zeros");
    return NextResponse.json(FALLBACK);
  }

  try {
    const res = await gemini.models.generateContent({
      model: GEMINI_MODEL,
      contents: text,
      config: {
        systemInstruction: SYSTEM,
        responseMimeType: "application/json",
        temperature: 0,
      },
    });

    if (!res.text) {
      console.error("[nutrition/estimate] Gemini returned empty text");
      return NextResponse.json(FALLBACK);
    }

    const parsed = JSON.parse(res.text) as Record<string, unknown>;
    const kcal = Math.round(Number(parsed.kcal) || 0);
    const p = Math.round(Number(parsed.p) || 0);
    const c = Math.round(Number(parsed.c) || 0);
    const f = Math.round(Number(parsed.f) || 0);

    return NextResponse.json({ kcal, p, c, f });
  } catch (e) {
    console.error("[nutrition/estimate] Failed:", e);
    return NextResponse.json(FALLBACK);
  }
}
