import Anthropic from "@anthropic-ai/sdk";
import OpenAI from "openai";
import { optionalEnv } from "./env";

let anthropic: Anthropic | null = null;
let openai: OpenAI | null = null;

/** Anthropic client, or null if no key configured (lets callers fall back). */
export function getAnthropic(): Anthropic | null {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return null;
  if (!anthropic) anthropic = new Anthropic({ apiKey: key });
  return anthropic;
}

/** OpenAI client (Whisper, embeddings, fallback classifier), or null if no key. */
export function getOpenAI(): OpenAI | null {
  const key = process.env.OPENAI_API_KEY;
  if (!key) return null;
  if (!openai) openai = new OpenAI({ apiKey: key });
  return openai;
}

// Classifier model (guide's documented default; override via env).
export const ANTHROPIC_MODEL = optionalEnv("ANTHROPIC_MODEL", "claude-sonnet-4-6");
export const OPENAI_CLASSIFIER_MODEL = optionalEnv(
  "OPENAI_CLASSIFIER_MODEL",
  "gpt-4o-mini",
);
export const EMBEDDING_MODEL = "text-embedding-3-small";
