"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        setError(body.error === "invalid" ? "Incorrect password." : "Sign-in failed.");
        setLoading(false);
        return;
      }
      const next = new URLSearchParams(window.location.search).get("next");
      router.push(next && next.startsWith("/") ? next : "/");
      router.refresh();
    } catch {
      setError("Something went wrong.");
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <form
        onSubmit={onSubmit}
        className="glass rounded-panel w-full max-w-sm space-y-4 p-6"
      >
        <div className="flex items-center gap-2">
          <span className="bg-accent text-accent-fg grid h-7 w-7 place-items-center rounded-md text-xs font-bold">
            OS
          </span>
          <span className="text-sm font-semibold tracking-tight">Life OS</span>
        </div>
        <div>
          <label className="text-ink-3 mb-1.5 block text-xs tracking-wide uppercase">
            Password
          </label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoFocus
            autoComplete="current-password"
            className="border-ink-2 bg-ink-0/60 focus:border-accent w-full rounded-lg border px-3 py-2 text-sm outline-none transition-colors"
          />
        </div>
        {error && <p className="text-danger text-sm">{error}</p>}
        <button
          type="submit"
          disabled={loading || !password}
          className="bg-accent text-accent-fg w-full rounded-lg py-2 text-sm font-medium transition-opacity disabled:opacity-50"
        >
          {loading ? "Signing in…" : "Enter"}
        </button>
      </form>
    </main>
  );
}
