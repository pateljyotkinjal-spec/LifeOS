import { supabaseAdmin } from "@/lib/supabase/server";
import { USER_ID } from "@/lib/env";
import type { Task, Urgency } from "@/lib/types";

export type TaskInput = {
  title: string;
  description?: string | null;
  urgency?: Urgency;
  key?: boolean;
  priority_score?: number;
  time_estimate_min?: number | null;
  tags?: string[];
  due_date?: string | null;
  entity_id?: string | null;
};

/** Shared task data layer — used by both server components and the API routes. */
export async function listTasks(
  opts: { status?: "open" | "done"; urgency?: Urgency; userId?: string } = {},
): Promise<Task[]> {
  const userId = opts.userId ?? USER_ID;
  let q = supabaseAdmin().from("tasks").select("*").eq("user_id", userId);
  if (opts.status === "open") q = q.is("completed_at", null);
  if (opts.status === "done") q = q.not("completed_at", "is", null);
  if (opts.urgency) q = q.eq("urgency", opts.urgency);
  const { data, error } = await q
    .order("key", { ascending: false })
    .order("priority_score", { ascending: false })
    .order("created_at", { ascending: false });
  if (error) {
    console.error("[tasks] list failed:", error.message);
    return [];
  }
  return (data ?? []) as Task[];
}

export async function createTask(
  input: TaskInput,
  userId = USER_ID,
): Promise<Task | null> {
  const { data, error } = await supabaseAdmin()
    .from("tasks")
    .insert({
      user_id: userId,
      title: input.title,
      description: input.description ?? null,
      urgency: input.urgency ?? "this_week",
      key: input.key ?? false,
      priority_score: input.priority_score ?? 0,
      time_estimate_min: input.time_estimate_min ?? null,
      tags: input.tags ?? [],
      due_date: input.due_date ?? null,
      entity_id: input.entity_id ?? null,
    })
    .select("*")
    .single();
  if (error) {
    console.error("[tasks] create failed:", error.message);
    return null;
  }
  return data as Task;
}

export async function updateTask(
  id: string,
  patch: Partial<Task>,
  userId = USER_ID,
): Promise<Task | null> {
  const { data, error } = await supabaseAdmin()
    .from("tasks")
    .update({ ...patch, updated_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", userId)
    .select("*")
    .single();
  if (error) {
    console.error("[tasks] update failed:", error.message);
    return null;
  }
  return data as Task;
}

export async function deleteTask(id: string, userId = USER_ID): Promise<boolean> {
  const { error } = await supabaseAdmin()
    .from("tasks")
    .delete()
    .eq("id", id)
    .eq("user_id", userId);
  if (error) {
    console.error("[tasks] delete failed:", error.message);
    return false;
  }
  return true;
}
