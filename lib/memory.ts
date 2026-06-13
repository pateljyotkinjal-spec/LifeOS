import { getGemini, GEMINI_EMBED_MODEL, EMBED_DIMS } from "@/lib/clients";
import { supabaseAdmin } from "@/lib/supabase/server";

/** Embed text with Gemini (768-dim, free). Null if Gemini isn't configured. */
export async function embed(
  text: string,
  taskType: "RETRIEVAL_DOCUMENT" | "RETRIEVAL_QUERY",
): Promise<number[] | null> {
  const gemini = getGemini();
  if (!gemini) return null;
  try {
    const res = await gemini.models.embedContent({
      model: GEMINI_EMBED_MODEL,
      contents: text,
      config: { outputDimensionality: EMBED_DIMS, taskType },
    });
    return res.embeddings?.[0]?.values ?? null;
  } catch (e) {
    console.error("[memory] embed failed:", e);
    return null;
  }
}

/**
 * Embed text and store it as a memory_chunk for semantic recall (Part 6).
 * No-op if Gemini isn't configured — capture still succeeds without memory.
 */
export async function embedAndStore(opts: {
  userId: string;
  sourceType: string;
  sourceId: string;
  text: string;
}): Promise<void> {
  const vector = await embed(opts.text, "RETRIEVAL_DOCUMENT");
  if (!vector) return;
  const { error } = await supabaseAdmin()
    .from("memory_chunks")
    .insert({
      user_id: opts.userId,
      source_type: opts.sourceType,
      source_id: opts.sourceId,
      text: opts.text,
      // pgvector accepts the bracketed array literal as text.
      embedding: JSON.stringify(vector),
    });
  if (error) console.error("[memory] insert failed:", error.message);
}
