import { NextResponse } from "next/server";
import { embed } from "@/lib/memory";
import { supabaseAdmin } from "@/lib/supabase/server";
import { USER_ID } from "@/lib/env";
import type { MemorySearchResult } from "@/lib/types";

export const runtime = "nodejs";

async function runSearch(q: string): Promise<MemorySearchResult[]> {
  const vector = await embed(q, "RETRIEVAL_QUERY");
  if (!vector) return [];

  const { data, error } = await supabaseAdmin().rpc("match_memory_chunks", {
    p_user_id: USER_ID,
    query_embedding: JSON.stringify(vector),
    match_count: 20,
  });

  if (error) {
    console.error("[/api/memory/search] RPC failed:", error.message);
    return [];
  }

  return ((data ?? []) as Array<{
    id: string;
    source_type: string;
    source_id: string | null;
    text: string;
    similarity: number;
    created_at: string;
  }>).map((row) => ({
    id: row.id,
    source_type: row.source_type,
    source_id: row.source_id,
    text: row.text,
    similarity: row.similarity,
    created_at: row.created_at,
  }));
}

export async function GET(req: Request): Promise<NextResponse> {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q")?.trim() ?? "";
  if (!q) return NextResponse.json({ results: [] });

  const results = await runSearch(q);
  return NextResponse.json({ results });
}

export async function POST(req: Request): Promise<NextResponse> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "bad request" }, { status: 400 });
  }
  const q =
    body && typeof (body as { q?: unknown }).q === "string"
      ? (body as { q: string }).q.trim()
      : "";
  if (!q) return NextResponse.json({ results: [] });

  const results = await runSearch(q);
  return NextResponse.json({ results });
}
