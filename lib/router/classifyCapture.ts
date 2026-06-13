import {
  getGemini,
  getAnthropic,
  getOpenAI,
  GEMINI_MODEL,
  ANTHROPIC_MODEL,
  OPENAI_CLASSIFIER_MODEL,
} from "@/lib/clients";
import {
  type Classification,
  type CaptureKind,
  type Urgency,
  URGENCIES,
} from "@/lib/types";

export type ClassifyResult = Classification & {
  llm_source: "gemini" | "anthropic" | "openai" | "regex";
};

const KINDS: CaptureKind[] = ["task", "note", "journal", "decision"];

// JSON schema shared by both providers' structured-output modes.
const SCHEMA = {
  type: "object",
  additionalProperties: false,
  properties: {
    kind: { type: "string", enum: KINDS },
    urgency: { type: "string", enum: URGENCIES },
    tags: { type: "array", items: { type: "string" } },
    summary: { type: "string" },
  },
  required: ["kind", "urgency", "tags", "summary"],
} as const;

const SYSTEM = `You classify a personal capture (a quick voice or text note) into a structured record for a personal operating system.

- kind: "task" if it is something to do; "decision" if it records a choice that was made; "journal" if it is a reflection or log of the day; otherwise "note".
- urgency: one of today | this_week | this_month | someday. Infer from wording: "today"/"tonight"/"now"/"urgent" -> today; "tomorrow"/"this week" -> this_week; "this month" -> this_month; "someday"/"eventually"/"maybe" -> someday. With no signal, use this_week for tasks and someday for everything else.
- tags: 0 to 4 short lowercase keywords.
- summary: a concise one-line summary (max ~80 chars), imperative phrasing for tasks.

Output JSON only.`;

/** Classify a capture. Gemini primary -> Anthropic -> OpenAI -> regex last resort. */
export async function classifyCapture(text: string): Promise<ClassifyResult> {
  const gemini = getGemini();
  if (gemini) {
    try {
      const res = await gemini.models.generateContent({
        model: GEMINI_MODEL,
        contents: text,
        config: {
          systemInstruction: SYSTEM,
          responseMimeType: "application/json",
          temperature: 0,
        },
      });
      if (res.text) {
        return { ...normalize(JSON.parse(res.text)), llm_source: "gemini" };
      }
    } catch (e) {
      console.error("[classify] gemini failed:", e);
    }
  }

  const anthropic = getAnthropic();
  if (anthropic) {
    try {
      const res = await anthropic.messages.create({
        model: ANTHROPIC_MODEL,
        max_tokens: 512,
        system: SYSTEM,
        messages: [{ role: "user", content: text }],
        output_config: { format: { type: "json_schema", schema: SCHEMA } },
      });
      const block = res.content.find((b) => b.type === "text");
      if (block && block.type === "text") {
        return { ...normalize(JSON.parse(block.text)), llm_source: "anthropic" };
      }
    } catch (e) {
      console.error("[classify] anthropic failed:", e);
    }
  }

  const openai = getOpenAI();
  if (openai) {
    try {
      const res = await openai.chat.completions.create({
        model: OPENAI_CLASSIFIER_MODEL,
        messages: [
          { role: "system", content: SYSTEM },
          { role: "user", content: text },
        ],
        response_format: {
          type: "json_schema",
          json_schema: { name: "classification", strict: true, schema: SCHEMA },
        },
      });
      const content = res.choices[0]?.message?.content;
      if (content) {
        return { ...normalize(JSON.parse(content)), llm_source: "openai" };
      }
    } catch (e) {
      console.error("[classify] openai failed:", e);
    }
  }

  return { ...regexClassify(text), llm_source: "regex" };
}

/** Coerce arbitrary model output into a safe Classification. entity_id is never
 * trusted from the model (would hallucinate UUIDs) — always null here. */
function normalize(raw: unknown): Classification {
  const o = (raw ?? {}) as Record<string, unknown>;
  const kind = KINDS.includes(o.kind as CaptureKind)
    ? (o.kind as CaptureKind)
    : "note";
  const urgency = URGENCIES.includes(o.urgency as Urgency)
    ? (o.urgency as Urgency)
    : "this_week";
  const tags = Array.isArray(o.tags)
    ? o.tags.filter((t): t is string => typeof t === "string").slice(0, 4)
    : [];
  const summary =
    typeof o.summary === "string" && o.summary.trim()
      ? o.summary.trim().slice(0, 120)
      : "";
  return { kind, urgency, entity_id: null, tags, summary };
}

function regexClassify(text: string): Classification {
  const t = text.toLowerCase();
  let urgency: Urgency = "this_week";
  if (/\b(today|tonight|now|asap|urgent)\b/.test(t)) urgency = "today";
  else if (/\b(tomorrow|this week)\b/.test(t)) urgency = "this_week";
  else if (/\bthis month\b/.test(t)) urgency = "this_month";
  else if (/\b(someday|eventually|maybe)\b/.test(t)) urgency = "someday";

  const isTask =
    /\b(need to|have to|must|todo|to-do|remember to|call|email|buy|finish|send|review|fix|schedule|book)\b/.test(
      t,
    );
  const kind: CaptureKind = isTask ? "task" : "note";
  if (!isTask && urgency === "this_week") urgency = "someday";

  return {
    kind,
    urgency,
    entity_id: null,
    tags: [],
    summary: text.trim().slice(0, 80),
  };
}
