import Link from "next/link";
import { tabs, operator, type TabKey } from "@/lib/config";
import { Clock } from "./Clock";

export function TopRail({ active }: { active: TabKey }) {
  return (
    <header className="glass sticky top-0 z-20 flex items-center justify-between gap-4 border-b px-4 py-3 sm:px-6">
      {/* Brand */}
      <Link href="/" className="flex shrink-0 items-center gap-2">
        <span className="bg-accent text-accent-fg grid h-7 w-7 place-items-center rounded-md text-xs font-bold">
          OS
        </span>
        <span className="hidden text-sm font-semibold tracking-tight sm:inline">
          Life OS
        </span>
      </Link>

      {/* Tabs */}
      <nav className="flex min-w-0 items-center gap-0.5 overflow-x-auto">
        {tabs.map((tab) => {
          const isActive = tab.key === active;
          return (
            <Link
              key={tab.key}
              href={tab.href}
              aria-current={isActive ? "page" : undefined}
              className={`rounded-md px-3 py-1.5 text-sm whitespace-nowrap transition-colors ${
                isActive
                  ? "bg-ink-2/60 text-ink-4"
                  : "text-ink-3 hover:text-ink-4 hover:bg-ink-2/30"
              }`}
            >
              {tab.label}
            </Link>
          );
        })}
      </nav>

      {/* Date/time + avatar */}
      <div className="flex shrink-0 items-center gap-3">
        <Clock />
        <div
          className="bg-ink-2 text-ink-4 grid h-8 w-8 place-items-center rounded-full text-xs font-semibold"
          title={operator.name}
        >
          {operator.name.slice(0, 1).toUpperCase()}
        </div>
      </div>
    </header>
  );
}
