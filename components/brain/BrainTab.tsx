"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Search, Brain, Clipboard, ClipboardCheck, Loader2, Layers } from "lucide-react";
import { Panel } from "@/components/dashboard/Panel";
import type { MemorySearchResult, MemorySourceSummary } from "@/lib/types";

// ── helpers ─────────────────────────────────────────────────────────────────

function sourceBadgeColor(type: string): string {
  const map: Record<string, string> = {
    capture: "bg-violet-500/20 text-violet-300",
    task: "bg-blue-500/20 text-blue-300",
    journal: "bg-amber-500/20 text-amber-300",
    habit: "bg-emerald-500/20 text-emerald-300",
    meal: "bg-orange-500/20 text-orange-300",
    note: "bg-sky-500/20 text-sky-300",
  };
  return map[type] ?? "bg-ink-2/40 text-ink-3";
}

function fmtDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  } catch {
    return iso;
  }
}

function simPct(s: number): string {
  return `${Math.round(s * 100)}%`;
}

// ── sub-components ───────────────────────────────────────────────────────────

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  };

  return (
    <button
      onClick={handleCopy}
      title="Copy to clipboard"
      className="text-ink-3 hover:text-ink-4 shrink-0 transition-colors"
    >
      {copied ? (
        <ClipboardCheck size={14} className="text-emerald-400" />
      ) : (
        <Clipboard size={14} />
      )}
    </button>
  );
}

function ResultRow({
  result,
  highlighted,
}: {
  result: MemorySearchResult;
  highlighted?: boolean;
}) {
  return (
    <div
      className={`border-ink-2/40 flex items-start gap-3 rounded-lg border p-3 transition-colors ${
        highlighted ? "bg-violet-500/10 border-violet-500/30" : "bg-ink-1/30 hover:bg-ink-1/50"
      }`}
    >
      <div className="min-w-0 flex-1">
        <div className="mb-1 flex flex-wrap items-center gap-2">
          <span
            className={`rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${sourceBadgeColor(result.source_type)}`}
          >
            {result.source_type}
          </span>
          <span className="text-ink-3 text-[11px]">{fmtDate(result.created_at)}</span>
          <span className="text-ink-3 ml-auto text-[10px]">{simPct(result.similarity)} match</span>
        </div>
        <p className="text-ink-4 line-clamp-3 text-xs leading-relaxed">{result.text}</p>
      </div>
      <CopyButton text={result.text} />
    </div>
  );
}

function AskAnswer({
  question,
  answer,
  sources,
  results,
}: {
  question: string;
  answer: string;
  sources: string[];
  results: MemorySearchResult[];
}) {
  const sourceMap = new Map(results.map((r) => [r.id, r]));

  return (
    <div className="border-ink-2/40 mt-4 rounded-xl border p-4">
      <p className="text-ink-3 mb-1 text-[11px] uppercase tracking-widest">Answer</p>
      <p className="text-ink-4 mb-3 text-sm leading-relaxed whitespace-pre-wrap">{answer}</p>
      {sources.length > 0 && (
        <div className="border-ink-2/30 border-t pt-3">
          <p className="text-ink-3 mb-2 text-[10px] uppercase tracking-widest">Sources</p>
          <div className="flex flex-col gap-2">
            {sources.map((id) => {
              const r = sourceMap.get(id);
              if (!r) return null;
              return <ResultRow key={id} result={r} highlighted />;
            })}
          </div>
        </div>
      )}
    </div>
  );
}

// ── main component ────────────────────────────────────────────────────────────

export function BrainTab({
  sourceSummaries,
  totalChunks,
}: {
  sourceSummaries: MemorySourceSummary[];
  totalChunks: number;
}) {
  // ── search state ──────────────────────────────────────────────────────────
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<MemorySearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ── ask state ─────────────────────────────────────────────────────────────
  const [askQuery, setAskQuery] = useState("");
  const [isAsking, setIsAsking] = useState(false);
  const [askAnswer, setAskAnswer] = useState<{
    question: string;
    answer: string;
    sources: string[];
  } | null>(null);
  const [askError, setAskError] = useState<string | null>(null);

  // ── debounced search ──────────────────────────────────────────────────────
  const doSearch = useCallback(async (q: string) => {
    if (!q.trim()) {
      setSearchResults([]);
      return;
    }
    setIsSearching(true);
    try {
      const res = await fetch("/api/memory/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ q }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = (await res.json()) as { results: MemorySearchResult[] };
      setSearchResults(json.results ?? []);
    } catch (e) {
      console.error("[BrainTab] search error:", e);
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  }, []);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => doSearch(searchQuery), 400);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [searchQuery, doSearch]);

  // ── ask handler ───────────────────────────────────────────────────────────
  const handleAsk = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!askQuery.trim()) return;
    setIsAsking(true);
    setAskAnswer(null);
    setAskError(null);
    try {
      const res = await fetch("/api/memory/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ q: askQuery }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = (await res.json()) as {
        question: string;
        answer: string;
        sources: string[];
      };
      setAskAnswer(json);

      // Run search so we can display source full texts alongside the answer.
      await doSearch(askQuery);
    } catch (e) {
      console.error("[BrainTab] ask error:", e);
      setAskError("Something went wrong. Try again.");
    } finally {
      setIsAsking(false);
    }
  };

  // ── render ────────────────────────────────────────────────────────────────
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_260px]">
      {/* ── Left: search + ask ── */}
      <div className="flex flex-col gap-5">
        {/* Search */}
        <Panel
          eyebrow="Memory"
          title="Semantic Search"
          action={
            isSearching ? (
              <Loader2 size={14} className="text-ink-3 animate-spin" />
            ) : (
              <Search size={14} className="text-ink-3" />
            )
          }
        >
          <div className="flex flex-col gap-3">
            <div className="border-ink-2/60 bg-ink-1/40 flex items-center gap-2 rounded-lg border px-3 py-2 focus-within:border-violet-500/60">
              <Search size={14} className="text-ink-3 shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search your memories…"
                className="text-ink-4 placeholder:text-ink-3 w-full bg-transparent text-sm outline-none"
              />
            </div>

            {searchQuery.trim() && (
              <div className="flex flex-col gap-2">
                {isSearching && (
                  <p className="text-ink-3 text-xs">Searching…</p>
                )}
                {!isSearching && searchResults.length === 0 && (
                  <p className="text-ink-3 text-xs">No results found.</p>
                )}
                {searchResults.map((r) => (
                  <ResultRow key={r.id} result={r} />
                ))}
              </div>
            )}

            {!searchQuery.trim() && (
              <p className="text-ink-3 text-xs">
                Type to search across all captured memories — tasks, captures, journal entries,
                habits, meals, and more.
              </p>
            )}
          </div>
        </Panel>

        {/* Ask my OS */}
        <Panel
          eyebrow="AI"
          title="Ask my OS"
          action={<Brain size={14} className="text-ink-3" />}
        >
          <div className="flex flex-col gap-3">
            <form onSubmit={handleAsk} className="flex gap-2">
              <div className="border-ink-2/60 bg-ink-1/40 flex flex-1 items-center gap-2 rounded-lg border px-3 py-2 focus-within:border-violet-500/60">
                <Brain size={14} className="text-ink-3 shrink-0" />
                <input
                  type="text"
                  value={askQuery}
                  onChange={(e) => setAskQuery(e.target.value)}
                  placeholder="Ask a question about your life data…"
                  className="text-ink-4 placeholder:text-ink-3 w-full bg-transparent text-sm outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={isAsking || !askQuery.trim()}
                className="bg-violet-600 hover:bg-violet-500 disabled:bg-ink-2/40 text-ink-4 rounded-lg px-4 py-2 text-xs font-semibold transition-colors disabled:cursor-not-allowed"
              >
                {isAsking ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  "Ask"
                )}
              </button>
            </form>

            {askError && (
              <p className="text-red-400 text-xs">{askError}</p>
            )}

            {askAnswer && (
              <AskAnswer
                question={askAnswer.question}
                answer={askAnswer.answer}
                sources={askAnswer.sources}
                results={searchResults}
              />
            )}

            {!askAnswer && !isAsking && (
              <p className="text-ink-3 text-xs">
                Ask anything — your OS will search your memories and synthesize an answer with
                Gemini.
              </p>
            )}
          </div>
        </Panel>
      </div>

      {/* ── Right: memory summary ── */}
      <div className="flex flex-col gap-5">
        <Panel
          eyebrow="Overview"
          title="Memory Index"
          action={<Layers size={14} className="text-ink-3" />}
        >
          <div className="flex flex-col gap-3">
            <div className="border-ink-2/40 bg-ink-1/30 flex items-center justify-between rounded-lg border px-3 py-2">
              <span className="text-ink-3 text-xs">Total chunks</span>
              <span className="text-ink-4 text-sm font-semibold">{totalChunks}</span>
            </div>

            {sourceSummaries.length === 0 ? (
              <p className="text-ink-3 text-xs">
                No memory chunks yet. Capture some data and they will appear here.
              </p>
            ) : (
              <div className="flex flex-col gap-1.5">
                {sourceSummaries.map((s) => (
                  <div
                    key={s.source_type}
                    className="border-ink-2/30 flex items-center justify-between rounded-lg border px-3 py-2"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${sourceBadgeColor(s.source_type)}`}
                      >
                        {s.source_type}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-ink-4 block text-xs font-semibold">{s.count}</span>
                      <span className="text-ink-3 block text-[10px]">
                        {fmtDate(s.last_created_at)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </Panel>
      </div>
    </div>
  );
}
