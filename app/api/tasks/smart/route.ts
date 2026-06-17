import { NextResponse } from "next/server";
import { listTasks } from "@/lib/data/tasks";
import { getGemini, GEMINI_MODEL } from "@/lib/clients";

export const runtime = "nodejs";

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "bad request" }, { status: 400 });
  }
  const b = (body ?? {}) as Record<string, unknown>;
  const query = typeof b.query === "string" ? b.query.trim() : "";
  if (!query) {
    return NextResponse.json({ ids: [] });
  }

  const tasks = await listTasks({ status: "open" });
  if (tasks.length === 0) {
    return NextResponse.json({ ids: [] });
  }

  const gemini = getGemini();
  if (!gemini) {
    const ids = tasks
      .filter(
        (t) =>
          t.title.toLowerCase().includes(query.toLowerCase()) ||
          (t.tags?.some((tag) => tag.toLowerCase().includes(query.toLowerCase())) ??
            false),
      )
      .map((t) => t.id);
    return NextResponse.json({ ids });
  }

  try {
    const compact = tasks.map((t) => ({
      id: t.id,
      title: t.title,
      urgency: t.urgency,
      tags: t.tags,
    }));

    const res = await gemini.models.generateContent({
      model: GEMINI_MODEL,
      contents: [
        {
          parts: [
            {
              text: `You are a task search assistant. Given a user's natural-language query and a list of open tasks, return a JSON object with an "ids" array containing the IDs of tasks that match the user's intent. Order best matches first. Only include genuinely relevant tasks.\n\nUser query: "${query}"\n\nTasks:\n${JSON.stringify(compact, null, 2)}\n\nRespond with: {"ids": ["id1", "id2", ...]}`,
            },
          ],
        },
      ],
      config: {
        responseMimeType: "application/json",
      },
    });

    if (!res.candidates?.[0]?.content?.parts?.[0]?.text) {
      return NextResponse.json({ ids: [] });
    }

    const parsed = JSON.parse(res.candidates[0].content.parts[0].text) as {
      ids?: string[];
    };
    return NextResponse.json({ ids: parsed.ids ?? [] });
  } catch (e) {
    console.error("[smart search] Gemini failed:", e);
    const ids = tasks
      .filter(
        (t) =>
          t.title.toLowerCase().includes(query.toLowerCase()) ||
          (t.tags?.some((tag) => tag.toLowerCase().includes(query.toLowerCase())) ??
            false),
      )
      .map((t) => t.id);
    return NextResponse.json({ ids });
  }
}
