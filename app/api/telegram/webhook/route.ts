import { NextResponse } from "next/server";
import { toFile } from "openai";
import { ingestCapture, PRIORITY_BY_URGENCY } from "@/lib/capture";
import { getOpenAI } from "@/lib/clients";
import { supabaseAdmin } from "@/lib/supabase/server";
import { URGENCIES, URGENCY_LABELS, type Urgency } from "@/lib/types";

export const runtime = "nodejs";

const api = (method: string) =>
  `https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/${method}`;

async function tg(method: string, payload: unknown): Promise<void> {
  try {
    await fetch(api(method), {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });
  } catch (e) {
    console.error(`[tg] ${method} failed:`, e);
  }
}

export async function POST(req: Request) {
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
  if (
    !secret ||
    req.headers.get("x-telegram-bot-api-secret-token") !== secret
  ) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  let update: TgUpdate;
  try {
    update = (await req.json()) as TgUpdate;
  } catch {
    return NextResponse.json({ ok: true });
  }

  // Urgency-override taps from the inline keyboard.
  if (update.callback_query) {
    await handleCallback(update.callback_query);
    return NextResponse.json({ ok: true });
  }

  const msg = update.message;
  if (!msg) return NextResponse.json({ ok: true });

  // Only listen to the configured user.
  const allowed = process.env.TELEGRAM_USER_ID;
  if (allowed && String(msg.from?.id) !== String(allowed)) {
    return NextResponse.json({ ok: true });
  }

  const chatId = msg.chat?.id;
  let text = msg.text?.trim() ?? "";
  const audioUrl: string | null = null;

  const voice = msg.voice ?? msg.audio;
  if (!text && voice?.file_id) {
    const transcript = await transcribeTelegramFile(voice.file_id);
    if (!transcript) {
      await tg("sendMessage", {
        chat_id: chatId,
        text: "⚠️ Couldn't transcribe that audio.",
      });
      return NextResponse.json({ ok: true });
    }
    text = transcript;
  }

  if (!text) {
    await tg("sendMessage", {
      chat_id: chatId,
      text: "Send me a voice note or some text and I'll capture it.",
    });
    return NextResponse.json({ ok: true });
  }

  try {
    const result = await ingestCapture({ text, source: "telegram", audioUrl });
    const target = result.taskId ?? result.routedId;
    await tg("sendMessage", {
      chat_id: chatId,
      text: `✓ Captured as *${result.kind}* — _${escapeMd(result.summary)}_\nUrgency: ${URGENCY_LABELS[result.urgency]}`,
      parse_mode: "Markdown",
      reply_markup: urgencyKeyboard(target, result.kind === "task"),
    });
  } catch (e) {
    console.error("[tg webhook] capture failed:", e);
    await tg("sendMessage", { chat_id: chatId, text: "⚠️ Capture failed." });
  }

  return NextResponse.json({ ok: true });
}

async function transcribeTelegramFile(fileId: string): Promise<string | null> {
  const openai = getOpenAI();
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!openai || !token) return null;
  try {
    const gf = (await fetch(api(`getFile?file_id=${fileId}`)).then((r) =>
      r.json(),
    )) as { result?: { file_path?: string } };
    const path = gf.result?.file_path;
    if (!path) return null;
    const audio = await fetch(
      `https://api.telegram.org/file/bot${token}/${path}`,
    );
    const buf = Buffer.from(await audio.arrayBuffer());
    // Telegram voice notes are OGG/Opus — give Whisper the right filename + type.
    const file = await toFile(buf, "audio.ogg", { type: "audio/ogg" });
    const tr = await openai.audio.transcriptions.create({
      file,
      model: "whisper-1",
    });
    return tr.text?.trim() ?? null;
  } catch (e) {
    console.error("[tg] transcribe failed:", e);
    return null;
  }
}

async function handleCallback(cq: TgCallbackQuery): Promise<void> {
  const data = cq.data ?? "";
  const db = supabaseAdmin();
  try {
    if (data.startsWith("u:")) {
      const [, taskId, urgency] = data.split(":");
      if (URGENCIES.includes(urgency as Urgency)) {
        await db
          .from("tasks")
          .update({
            urgency,
            priority_score: PRIORITY_BY_URGENCY[urgency as Urgency],
            updated_at: new Date().toISOString(),
          })
          .eq("id", taskId);
        await tg("answerCallbackQuery", {
          callback_query_id: cq.id,
          text: `Set to ${URGENCY_LABELS[urgency as Urgency]}`,
        });
        return;
      }
    } else if (data.startsWith("k:")) {
      const [, taskId] = data.split(":");
      await db
        .from("tasks")
        .update({ key: true, updated_at: new Date().toISOString() })
        .eq("id", taskId);
      await tg("answerCallbackQuery", {
        callback_query_id: cq.id,
        text: "Marked key ★",
      });
      return;
    }
    await tg("answerCallbackQuery", { callback_query_id: cq.id });
  } catch (e) {
    console.error("[tg] callback failed:", e);
    await tg("answerCallbackQuery", { callback_query_id: cq.id });
  }
}

function urgencyKeyboard(taskId: string, isTask: boolean) {
  if (!isTask) return undefined;
  return {
    inline_keyboard: [
      URGENCIES.map((u) => ({
        text: URGENCY_LABELS[u],
        callback_data: `u:${taskId}:${u}`,
      })),
      [{ text: "★ Key", callback_data: `k:${taskId}` }],
    ],
  };
}

function escapeMd(s: string): string {
  return s.replace(/([_*`[\]])/g, "\\$1");
}

// --- minimal Telegram update typing (only the fields we read) ---
type TgUpdate = {
  message?: TgMessage;
  callback_query?: TgCallbackQuery;
};
type TgMessage = {
  text?: string;
  from?: { id?: number };
  chat?: { id?: number };
  voice?: { file_id?: string };
  audio?: { file_id?: string };
};
type TgCallbackQuery = { id: string; data?: string };
