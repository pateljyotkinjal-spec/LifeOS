import { NextResponse } from "next/server";
import { updateTask, deleteTask } from "@/lib/data/tasks";
import { URGENCIES, type Task, type Urgency } from "@/lib/types";

export const runtime = "nodejs";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "bad request" }, { status: 400 });
  }
  const b = (body ?? {}) as Record<string, unknown>;
  const patch: Partial<Task> = {};

  if (typeof b.title === "string") patch.title = b.title;
  if (typeof b.description === "string" || b.description === null)
    patch.description = b.description as string | null;
  if (URGENCIES.includes(b.urgency as Urgency))
    patch.urgency = b.urgency as Urgency;
  if (typeof b.key === "boolean") patch.key = b.key;
  if (typeof b.priority_score === "number") patch.priority_score = b.priority_score;
  if (typeof b.time_estimate_min === "number" || b.time_estimate_min === null)
    patch.time_estimate_min = b.time_estimate_min as number | null;
  if (Array.isArray(b.tags))
    patch.tags = b.tags.filter((t): t is string => typeof t === "string");
  if (typeof b.due_date === "string" || b.due_date === null)
    patch.due_date = b.due_date as string | null;
  // completed_at: pass true to complete now, false/null to reopen.
  if (b.completed === true) patch.completed_at = new Date().toISOString();
  if (b.completed === false) patch.completed_at = null;

  const task = await updateTask(id, patch);
  if (!task) {
    return NextResponse.json({ error: "update failed" }, { status: 500 });
  }
  return NextResponse.json({ task });
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const ok = await deleteTask(id);
  if (!ok) {
    return NextResponse.json({ error: "delete failed" }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
