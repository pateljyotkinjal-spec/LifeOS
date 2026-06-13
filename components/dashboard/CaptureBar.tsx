"use client";

import { useState, type FormEvent } from "react";
import { Send, Loader2, Check } from "lucide-react";

/** Floating capture box (Part 4 web fallback). POSTs to /api/capture. */
export function CaptureBar() {
  const [text, setText] = useState("");
  const [focused, setFocused] = useState(false);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const t = text.trim();
    if (!t || loading) return;
    setLoading(true);
    setToast(null);
    try {
      const res = await fetch("/api/capture", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text: t }),
      });
      if (!res.ok) throw new Error("capture failed");
      const { result } = await res.json();
      setText("");
      setToast(`Captured as ${result?.kind ?? "note"}`);
    } catch {
      setToast("Capture failed — check it's configured.");
    } finally {
      setLoading(false);
      setTimeout(() => setToast(null), 2800);
    }
  }

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-30 flex flex-col items-center gap-2 px-4">
      {toast && (
        <div className="glass text-ink-4 pointer-events-auto flex items-center gap-2 rounded-full px-4 py-2 text-sm shadow-lg">
          <Check className="text-ok h-4 w-4" />
          {toast}
        </div>
      )}
      <form
        onSubmit={submit}
        className={`glass pointer-events-auto flex items-center gap-2 rounded-full py-2 pr-2 pl-4 shadow-lg transition-all ${
          focused ? "w-full max-w-2xl" : "w-full max-w-md"
        }`}
      >
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder="Capture a thought, task, or note…"
          className="text-ink-4 placeholder:text-ink-3 flex-1 bg-transparent text-sm outline-none"
        />
        <button
          type="submit"
          disabled={loading || !text.trim()}
          aria-label="Capture"
          className="bg-accent text-accent-fg grid h-8 w-8 shrink-0 place-items-center rounded-full transition-opacity disabled:opacity-40"
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Send className="h-4 w-4" />
          )}
        </button>
      </form>
    </div>
  );
}
