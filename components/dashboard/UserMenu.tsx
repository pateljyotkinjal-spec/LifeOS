"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";

export function UserMenu({ name }: { name: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  async function signOut() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((v) => !v)}
        className="bg-ink-2 text-ink-4 grid h-8 w-8 place-items-center rounded-full text-xs font-semibold"
        title={name}
        aria-haspopup="menu"
        aria-expanded={open}
      >
        {name.slice(0, 1).toUpperCase()}
      </button>
      {open && (
        <div className="glass rounded-panel absolute right-0 top-10 z-30 w-40 p-1 shadow-lg">
          <button
            onClick={signOut}
            className="text-ink-3 hover:text-ink-4 hover:bg-ink-2/40 flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm transition-colors"
          >
            <LogOut className="h-4 w-4" /> Sign out
          </button>
        </div>
      )}
    </div>
  );
}
