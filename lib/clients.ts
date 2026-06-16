import Anthropic from "@anthropic-ai/sdk";
import OpenAI from "openai";
import { GoogleGenAI } from "@google/genai";
import { optionalEnv } from "./env";

let gemini: GoogleGenAI | null = null;
let anthropic: Anthropic | null = null;
let openai: OpenAI | null = null;

/**
 * Google Gemini client — the free-tier default for classification, embeddings,
 * and audio transcription. Null if no key configured.
 */
export function getGemini(): GoogleGenAI | null {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return null;
  if (!gemini) gemini = new GoogleGenAI({ apiKey: key });
  return gemini;
}

/** Anthropic client (optional fallback classifier). Null if no key. */
export function getAnthropic(): Anthropic | null {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return null;
  if (!anthropic) anthropic = new Anthropic({ apiKey: key });
  return anthropic;
}

/** OpenAI client (optional fallback classifier / Whisper). Null if no key. */
export function getOpenAI(): OpenAI | null {
  const key = process.env.OPENAI_API_KEY;
  if (!key) return null;
  if (!openai) openai = new OpenAI({ apiKey: key });
  return openai;
}

// Gemini (free tier). The 2.5 family is on the free tier; the 2.0 family is not.
export const GEMINI_MODEL = optionalEnv("GEMINI_MODEL", "gemini-2.5-flash");
// gemini-embedding-001 truncated to 768 dims (must match vector() in 0001_init.sql).
export const GEMINI_EMBED_MODEL = "gemini-embedding-001";
export const EMBED_DIMS = 768;

// Optional paid fallbacks.
export const ANTHROPIC_MODEL = optionalEnv("ANTHROPIC_MODEL", "claude-sonnet-4-6");
export const OPENAI_CLASSIFIER_MODEL = optionalEnv(
  "OPENAI_CLASSIFIER_MODEL",
  "gpt-4o-mini",
);
