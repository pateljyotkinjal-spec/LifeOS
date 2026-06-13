import { getOpenAI, EMBEDDING_MODEL } from "@/lib/clients";
import { supabaseAdmin } from "@/lib/supabase/server";

/**
 * Embed text and store it as a memory_chunk for semantic recall (Part 6).
 * No-op if OpenAI isn't configured — capture still succeeds without memory.
 */
export async function embedAndStore(opts: {
  userId: string;
  sourceType: string;
  sourceId: string;
  text: string;
}): Promise<void> {
  const openai = getOpenAI();
  if (!openai) return;
  try {
    const res = await openai.embeddings.create({
      model: EMBEDDING_MODEL,
      input: opts.text,
    });
    const embedding = res.data[0]?.embedding;
    if (!embedding) return;
    const { error } = await supabaseAdmin()
      .from("memory_chunks")
      .insert({
        user_id: opts.userId,
        source_type: opts.sourceType,
        source_id: opts.sourceId,
        text: opts.text,
        // pgvector accepts the bracketed array literal as text.
        embedding: JSON.stringify(embedding),
      });
    if (error) console.error("[memory] insert failed:", error.message);
  } catch (e) {
    console.error("[memory] embed failed:", e);
  }
}
