import { NextResponse } from "next/server";
import { embed } from "@/lib/memory";
import { getGemini, GEMINI_MODEL } from "@/lib/clients";
import { supabaseAdmin } from "@/lib/supabase/server";
import { USER_ID } from "@/lib/env";
import type { MemorySearchResult } from "@/lib/types";

export const runtime = "nodejs";

/** Search memory directly (no HTTP round-trip). */
async function searchMemory(q: string): Promise<MemorySearchResult[]> {
  const vector = await embed(q, "RETRIEVAL_QUERY");
  if (!vector) return [];

  const { data, error } = await supabaseAdmin().rpc("match_memory_chunks", {
    p_user_id: USER_ID,
    query_embedding: JSON.stringify(vector),
    match_count: 20,
  });

  if (error) {
    console.error("[ask] search RPC failed:", error.message);
    return [];
  }

  return (
    (data as MemorySearchResult[] | null)?.map((r: any) => ({
      id: r.id,
      source_type: r.source_type,
      source_id: r.source_id,
      text: r.text,
      similarity: r.similarity,
      created_at: r.created_at,
    })) ?? []
  );
}

function formatChunk(r: MemorySearchResult): string {
  const date = r.created_at ? new Date(r.created_at).toLocaleDateString() : "unknown";
  return `${r.source_type} (${date}): ${r.text}`;
}

function synthesizeFallback(q: string, results: MemorySearchResult[]): string {
  const snippets = results
    .slice(0, 5)
    .map(formatChunk)
    .join("\n\n");
  return `Based on your memories:\n\n${snippets}`;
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
  if (!q) {
    return NextResponse.json({ error: "q required" }, { status: 400 });
  }

  const results = await searchMemory(q);

  if (results.length === 0) {
    return NextResponse.json({
      question: q,
      answer: "No memories to search.",
      sources: [],
    });
  }

  const top5 = results.slice(0, 5);
  const top3Ids = results.slice(0, 3).map((r) => r.id);
  const context = top5.map(formatChunk).join("\n\n");

  const gemini = getGemini();
  if (!gemini) {
    return NextResponse.json({
      question: q,
      answer: synthesizeFallback(q, results),
      sources: top3Ids,
    });
  }

  const prompt =
    `You are a personal brain/advisor. Given the user's question and relevant memories ` +
    `from their life, synthesize a thoughtful answer drawing on their captured data.\n\n` +
    `Question: ${q}\n\nRelevant memories:\n${context}`;

  try {
    const response = await gemini.models.generateContent({
      model: GEMINI_MODEL,
      contents: prompt,
    });
    const answer =
      response.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ??
      synthesizeFallback(q, results);
    return NextResponse.json({ question: q, answer, sources: top3Ids });
  } catch (e) {
    console.error("[ask] Gemini failed:", e);
    return NextResponse.json({
      question: q,
      answer: synthesizeFallback(q, results),
      sources: top3Ids,
    });
  }
}
