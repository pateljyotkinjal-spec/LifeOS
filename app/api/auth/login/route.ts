import { NextResponse } from "next/server";
import {
  SESSION_COOKIE,
  SESSION_MAX_AGE,
  createSessionToken,
  timingSafeEqual,
} from "@/lib/auth";

export async function POST(req: Request) {
  const authSecret = process.env.AUTH_SECRET;
  const dashboardPassword = process.env.DASHBOARD_PASSWORD;
  if (!authSecret || !dashboardPassword) {
    return NextResponse.json(
      { error: "Auth not configured. Set AUTH_SECRET and DASHBOARD_PASSWORD." },
      { status: 500 },
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "bad request" }, { status: 400 });
  }
  const provided =
    body && typeof (body as { password?: unknown }).password === "string"
      ? (body as { password: string }).password
      : "";

  if (!timingSafeEqual(provided, dashboardPassword)) {
    return NextResponse.json({ error: "invalid" }, { status: 401 });
  }

  const token = await createSessionToken(authSecret, Date.now());
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
  return res;
}
