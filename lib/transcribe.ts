import { toFile } from "openai";
import { getGemini, getOpenAI, GEMINI_MODEL } from "@/lib/clients";

/**
 * Transcribe audio to text. Gemini (free, native audio) primary; OpenAI Whisper
 * fallback if present. Returns null if neither is configured or both fail.
 */
export async function transcribeAudio(
  buffer: Buffer,
  mimeType: string,
): Promise<string | null> {
  const gemini = getGemini();
  if (gemini) {
    try {
      const res = await gemini.models.generateContent({
        model: GEMINI_MODEL,
        contents: [
          { inlineData: { mimeType, data: buffer.toString("base64") } },
          {
            text: "Transcribe this audio verbatim. Output only the transcript text — no preamble, no quotes.",
          },
        ],
      });
      const text = res.text?.trim();
      if (text) return text;
    } catch (e) {
      console.error("[transcribe] gemini failed:", e);
    }
  }

  const openai = getOpenAI();
  if (openai) {
    try {
      const file = await toFile(buffer, "audio.ogg", { type: mimeType });
      const tr = await openai.audio.transcriptions.create({
        file,
        model: "whisper-1",
      });
      return tr.text?.trim() ?? null;
    } catch (e) {
      console.error("[transcribe] whisper failed:", e);
    }
  }

  return null;
}
