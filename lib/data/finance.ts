/**
 * Google Sheets v4 finance data layer.
 * Uses only Node.js built-ins (crypto) + global fetch — no extra packages.
 */

import { createSign } from "crypto";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type FinanceSummary = {
  netWorth: number;
  items: { label: string; value: number }[];
  lastUpdated: string;
};

// ---------------------------------------------------------------------------
// JWT + token helpers
// ---------------------------------------------------------------------------

function base64url(input: Buffer | string): string {
  const buf = typeof input === "string" ? Buffer.from(input) : input;
  return buf.toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=/g, "");
}

/**
 * Build a signed RS256 JWT for a Google service account and exchange it for
 * a short-lived OAuth2 access token.
 */
export async function getSheetJWT(): Promise<string> {
  const email = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
  const rawKey = process.env.GOOGLE_SERVICE_ACCOUNT_KEY;

  if (!email || !rawKey) {
    throw new Error("[finance] GOOGLE_SERVICE_ACCOUNT_EMAIL or GOOGLE_SERVICE_ACCOUNT_KEY not set");
  }

  // Normalise key: handle literal \n, missing PEM headers, or raw base64.
  let privateKey = rawKey.replace(/\\n/g, "\n").trim();
  if (!privateKey.includes("-----BEGIN")) {
    // Raw base64 body — strip any accidental whitespace and wrap in PKCS8 headers.
    const body = privateKey.replace(/\s+/g, "");
    // Re-chunk into 64-char lines as PEM requires.
    const lines = body.match(/.{1,64}/g)?.join("\n") ?? body;
    privateKey = `-----BEGIN PRIVATE KEY-----\n${lines}\n-----END PRIVATE KEY-----`;
  }

  const now = Math.floor(Date.now() / 1000);
  const header = base64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const payload = base64url(
    JSON.stringify({
      iss: email,
      scope: "https://www.googleapis.com/auth/spreadsheets.readonly",
      aud: "https://oauth2.googleapis.com/token",
      exp: now + 3600,
      iat: now,
    }),
  );

  const signingInput = `${header}.${payload}`;
  const signer = createSign("RSA-SHA256");
  signer.update(signingInput);
  const signature = base64url(signer.sign(privateKey));
  const jwt = `${signingInput}.${signature}`;

  // Exchange for access token
  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: jwt,
    }),
  });

  if (!tokenRes.ok) {
    const body = await tokenRes.text();
    throw new Error(`[finance] token exchange failed: ${tokenRes.status} — ${body}`);
  }

  const json = (await tokenRes.json()) as { access_token?: string };
  if (!json.access_token) {
    throw new Error("[finance] token response missing access_token");
  }
  return json.access_token;
}

// ---------------------------------------------------------------------------
// Sheets fetch
// ---------------------------------------------------------------------------

/**
 * Fetch raw rows from the configured Google Sheet.
 * Returns [] on any error.
 */
export async function fetchSheetRows(): Promise<string[][]> {
  const sheetId = process.env.FINANCE_SHEET_ID;
  const range = process.env.FINANCE_SHEET_RANGE || "Sheet1!A1:B20";

  if (!sheetId) {
    throw new Error("[finance] FINANCE_SHEET_ID not set");
  }

  const token = await getSheetJWT();
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${sheetId}/values/${encodeURIComponent(range)}`;

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`[finance] sheets API failed: ${res.status} — ${body}`);
  }

  const data = (await res.json()) as { values?: string[][] };
  return data.values ?? [];
}

// ---------------------------------------------------------------------------
// Parser
// ---------------------------------------------------------------------------

/**
 * Parse rows like:
 *   ["Net Worth", "184250"]
 *   ["Cash", "32000"]
 *   ["Investments", "121500"]
 *   ...
 *
 * The first row whose label matches "net worth" (case-insensitive) becomes
 * `netWorth`. All remaining rows become `items`.
 */
export function parseFinanceSheet(rows: string[][]): FinanceSummary {
  if (!rows.length) {
    return {
      netWorth: 0,
      items: [],
      lastUpdated: new Date().toISOString(),
    };
  }

  let netWorth = 0;
  const items: { label: string; value: number }[] = [];

  for (const row of rows) {
    if (row.length < 2) continue;
    const label = (row[0] ?? "").trim();
    const raw = (row[1] ?? "").trim().replace(/[$,]/g, "");
    const value = parseFloat(raw);
    if (!label || isNaN(value)) continue;

    if (label.toLowerCase() === "net worth") {
      netWorth = value;
    } else {
      items.push({ label, value });
    }
  }

  return {
    netWorth,
    items,
    lastUpdated: new Date().toISOString(),
  };
}

// ---------------------------------------------------------------------------
// Public entry point
// ---------------------------------------------------------------------------

/**
 * Returns a FinanceSummary or null if credentials are not configured.
 * All errors are logged; never thrown to the caller.
 */
export async function getFinanceSummary(): Promise<FinanceSummary | null> {
  const email = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
  const key = process.env.GOOGLE_SERVICE_ACCOUNT_KEY;
  const sheetId = process.env.FINANCE_SHEET_ID;

  if (!email || !key || !sheetId) {
    return null;
  }

  try {
    const rows = await fetchSheetRows();
    return parseFinanceSheet(rows);
  } catch (err) {
    console.error("[finance] getFinanceSummary error:", err);
    return null;
  }
}
