import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/auth";

// Routes that handle their own auth (or need none): login UI, auth API,
// and inbound webhooks (verified by their own secret headers).
const PUBLIC_PREFIXES = ["/login", "/api/auth", "/api/telegram/webhook"];

function isPublic(pathname: string): boolean {
  return PUBLIC_PREFIXES.some(
    (p) => pathname === p || pathname.startsWith(p + "/"),
  );
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (isPublic(pathname)) return NextResponse.next();

  const authSecret = process.env.AUTH_SECRET;
  const apiSecret = process.env.API_SECRET;

  // Dev convenience: if auth isn't configured yet, don't lock yourself out
  // locally. In production we fail closed instead.
  if (!authSecret) {
    if (process.env.NODE_ENV !== "production") return NextResponse.next();
  }

  // Programmatic access (CLI, cron, scripts).
  if (apiSecret && req.headers.get("x-api-secret") === apiSecret) {
    return NextResponse.next();
  }

  // Browser session.
  const token = req.cookies.get(SESSION_COOKIE)?.value;
  if (authSecret && (await verifySessionToken(token, authSecret))) {
    return NextResponse.next();
  }

  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const loginUrl = req.nextUrl.clone();
  loginUrl.pathname = "/login";
  loginUrl.searchParams.set("next", pathname);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  // Run on everything except Next internals and static image assets.
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
