import { NextResponse } from "next/server";
import { getGemini, GEMINI_MODEL } from "@/lib/clients";

export const runtime = "nodejs";

const SYSTEM = `You are a nutrition macro estimator. Given a food name and a target calorie count, return realistic macro grams {p,c,f} as integers such that (4*p + 4*c + 9*f) approximately equals the target kcal. Use typical macronutrient ratios for the food. Return only JSON {p,c,f}.`;

/** Proportional fallback: 25% protein, 50% carbs, 25% fat by calorie share */
function proportionalSplit(kcal: number): { p: number; c: number; f: number } {
  if (kcal <= 0) return { p: 0, c: 0, f: 0 };
  // 25% of kcal from protein (4 kcal/g), 50% from carbs (4 kcal/g), 25% from fat (9 kcal/g)
  const p = Math.round((kcal * 0.25) / 4);
  const c = Math.round((kcal * 0.5) / 4);
  const f = Math.round((kcal * 0.25) / 9);
  return { p, c, f };
}

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "bad request" }, { status: 400 });
  }

  const b = (body ?? {}) as Record<string, unknown>;
  const name = typeof b.name === "string" ? b.name.trim() : "";
  const kcal = Math.round(Number(b.kcal) || 0);

  if (!name || kcal <= 0) {
    return NextResponse.json(proportionalSplit(kcal));
  }

  const gemini = getGemini();
  if (!gemini) {
    console.warn("[nutrition/redistribute] Gemini unavailable — using proportional split");
    return NextResponse.json(proportionalSplit(kcal));
  }

  try {
    const prompt = `Food: "${name}"\nTarget calories: ${kcal} kcal\nReturn {p,c,f} in grams.`;

    const res = await gemini.models.generateContent({
      model: GEMINI_MODEL,
      contents: prompt,
      config: {
        systemInstruction: SYSTEM,
        responseMimeType: "application/json",
        temperature: 0,
      },
    });

    if (!res.text) {
      console.error("[nutrition/redistribute] Gemini returned empty text");
      return NextResponse.json(proportionalSplit(kcal));
    }

    const parsed = JSON.parse(res.text) as Record<string, unknown>;
    const p = Math.round(Number(parsed.p) || 0);
    const c = Math.round(Number(parsed.c) || 0);
    const f = Math.round(Number(parsed.f) || 0);

    return NextResponse.json({ p, c, f });
  } catch (e) {
    console.error("[nutrition/redistribute] Failed:", e);
    return NextResponse.json(proportionalSplit(kcal));
  }
}
