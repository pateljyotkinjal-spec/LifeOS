import { NextResponse } from "next/server";
import { getProfile, saveProfile, calcTDEE } from "@/lib/data/profile";
import type { UserProfile } from "@/lib/types";

export const runtime = "nodejs";

export async function GET() {
  const profile = await getProfile();
  const tdee = profile ? calcTDEE(profile) : null;
  return NextResponse.json({ profile, tdee });
}

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid JSON" }, { status: 400 });
  }

  const b = (body ?? {}) as Record<string, unknown>;
  const p = (b.profile ?? b) as Partial<UserProfile>;

  // Validate required fields
  const required: Array<keyof UserProfile> = [
    "height_cm",
    "weight_kg",
    "age",
    "sex",
    "activity",
    "goal",
  ];
  for (const field of required) {
    const value: unknown = p[field];
    if (value === undefined || value === null || value === "") {
      return NextResponse.json(
        { error: `Missing required field: ${field}` },
        { status: 400 },
      );
    }
  }

  const profile: UserProfile = {
    height_cm: Number(p.height_cm),
    weight_kg: Number(p.weight_kg),
    age: Number(p.age),
    sex: p.sex as UserProfile["sex"],
    activity: p.activity as UserProfile["activity"],
    goal: p.goal as UserProfile["goal"],
    goal_rate: (Number(p.goal_rate) || 0.5) as UserProfile["goal_rate"],
  };

  const saved = await saveProfile(profile);
  const tdee = calcTDEE(saved);
  return NextResponse.json({ profile: saved, tdee });
}
