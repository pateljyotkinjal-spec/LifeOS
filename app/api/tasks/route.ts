import { NextResponse } from "next/server";
import { listTasks, createTask } from "@/lib/data/tasks";
import { URGENCIES, type Urgency } from "@/lib/types";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const status = url.searchParams.get("status");
  const urgencyParam = url.searchParams.get("urgency");
  const tasks = await listTasks({
    status: status === "done" ? "done" : status === "open" ? "open" : undefined,
    urgency: URGENCIES.includes(urgencyParam as Urgency)
      ? (urgencyParam as Urgency)
      : undefined,
  });
  return NextResponse.json({ tasks });
}

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "bad request" }, { status: 400 });
  }
  const b = (body ?? {}) as Record<string, unknown>;
  const title = typeof b.title === "string" ? b.title.trim() : "";
  if (!title) {
    return NextResponse.json({ error: "title required" }, { status: 400 });
  }
  const task = await createTask({
    title,
    description: typeof b.description === "string" ? b.description : null,
    urgency: URGENCIES.includes(b.urgency as Urgency)
      ? (b.urgency as Urgency)
      : undefined,
    key: typeof b.key === "boolean" ? b.key : undefined,
    priority_score: typeof b.priority_score === "number" ? b.priority_score : undefined,
    time_estimate_min:
      typeof b.time_estimate_min === "number" ? b.time_estimate_min : null,
    tags: Array.isArray(b.tags)
      ? b.tags.filter((t): t is string => typeof t === "string")
      : undefined,
    due_date: typeof b.due_date === "string" ? b.due_date : null,
  });
  if (!task) {
    return NextResponse.json({ error: "create failed" }, { status: 500 });
  }
  return NextResponse.json({ task }, { status: 201 });
}
