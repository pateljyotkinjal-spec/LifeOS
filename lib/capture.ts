import { supabaseAdmin } from "@/lib/supabase/server";
import { USER_ID } from "@/lib/env";
import { classifyCapture } from "@/lib/router/classifyCapture";
import { embedAndStore } from "@/lib/memory";
import type { Urgency } from "@/lib/types";

/** Default priority score by urgency tier — seeds Session/CRM ordering. */
export const PRIORITY_BY_URGENCY: Record<Urgency, number> = {
  today: 0.8,
  this_week: 0.6,
  this_month: 0.4,
  someday: 0.2,
};

export type CaptureResult = {
  captureId: string;
  kind: string;
  urgency: Urgency;
  summary: string;
  routedTo: string;
  routedId: string;
  taskId?: string;
  llmSource: string;
};

/**
 * The capture pipeline (Part 4): classify -> write raw_capture -> route to the
 * right table -> embed to memory -> audit. Shared by the web form and Telegram.
 */
export async function ingestCapture(opts: {
  text: string;
  source: string;
  audioUrl?: string | null;
  userId?: string;
}): Promise<CaptureResult> {
  const db = supabaseAdmin();
  const userId = opts.userId ?? USER_ID;
  const text = opts.text.trim();

  const c = await classifyCapture(text);

  // 1. raw_captures
  const { data: cap, error: capErr } = await db
    .from("raw_captures")
    .insert({
      user_id: userId,
      source: opts.source,
      raw_text: text,
      audio_url: opts.audioUrl ?? null,
      classification: {
        kind: c.kind,
        urgency: c.urgency,
        tags: c.tags,
        summary: c.summary,
        entity_id: null,
      },
      llm_source: c.llm_source,
    })
    .select("id")
    .single();
  if (capErr || !cap) {
    throw new Error(`raw_captures insert failed: ${capErr?.message}`);
  }
  const captureId = cap.id as string;

  // 2. route by kind (only tasks have a dedicated table for now; notes /
  //    journal / decisions live as the raw_capture + a memory chunk)
  let routedTo = "raw_captures";
  let routedId = captureId;
  let taskId: string | undefined;

  if (c.kind === "task") {
    const { data: task, error: taskErr } = await db
      .from("tasks")
      .insert({
        user_id: userId,
        title: c.summary || text.slice(0, 120),
        description: text !== c.summary ? text : null,
        urgency: c.urgency,
        key: false,
        priority_score: PRIORITY_BY_URGENCY[c.urgency],
        tags: c.tags,
      })
      .select("id")
      .single();
    if (taskErr) console.error("[capture] task insert failed:", taskErr.message);
    if (task) {
      routedTo = "tasks";
      routedId = task.id as string;
      taskId = task.id as string;
    }
  }

  await db
    .from("raw_captures")
    .update({ routed_to: routedTo, routed_id: routedId })
    .eq("id", captureId);

  // 3. memory
  await embedAndStore({ userId, sourceType: c.kind, sourceId: routedId, text });

  // 4. audit
  await db.from("audit_log").insert({
    user_id: userId,
    action: "capture",
    resource_type: routedTo,
    resource_id: routedId,
    metadata: {
      source: opts.source,
      kind: c.kind,
      urgency: c.urgency,
      llm_source: c.llm_source,
    },
  });

  return {
    captureId,
    kind: c.kind,
    urgency: c.urgency,
    summary: c.summary,
    routedTo,
    routedId,
    taskId,
    llmSource: c.llm_source,
  };
}
