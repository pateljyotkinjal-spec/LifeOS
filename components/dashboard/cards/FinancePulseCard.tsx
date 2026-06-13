import { Panel } from "../Panel";
import { TrendingUp, RefreshCw } from "lucide-react";

// Placeholder — reads the latest snapshot from daily_logs.notes.finance (Part 5.8).
// Page loads NEVER trigger AI; only a manual refresh or the daily cron does.
const snapshot = {
  netWorth: 184250,
  currency: "USD",
  changePct: 2.4,
  categories: [
    { name: "Cash", value: 32000 },
    { name: "Investments", value: 121500 },
    { name: "Crypto", value: 18750 },
    { name: "Other", value: 12000 },
  ],
};

const fmt = (n: number) =>
  new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(n);

export function FinancePulseCard() {
  const max = Math.max(...snapshot.categories.map((c) => c.value));
  return (
    <Panel
      eyebrow="Net worth"
      title="Finance Pulse"
      action={
        <button
          className="text-ink-3 hover:text-ink-4 transition-colors"
          title="Refresh (runs AI extraction)"
        >
          <RefreshCw className="h-3.5 w-3.5" />
        </button>
      }
    >
      <div className="mb-4 flex items-baseline gap-2">
        <span className="nums text-ink-4 text-2xl font-semibold">
          ${fmt(snapshot.netWorth)}
        </span>
        <span className="text-ok flex items-center gap-0.5 text-xs font-medium">
          <TrendingUp className="h-3 w-3" />
          <span className="nums">{snapshot.changePct}%</span>
        </span>
      </div>

      <div className="space-y-2.5">
        {snapshot.categories.map((c) => (
          <div key={c.name}>
            <div className="mb-1 flex items-center justify-between text-xs">
              <span className="text-ink-3">{c.name}</span>
              <span className="nums text-ink-4">${fmt(c.value)}</span>
            </div>
            <div className="bg-ink-2/50 h-1.5 overflow-hidden rounded-full">
              <div
                className="bg-accent-muted h-full rounded-full"
                style={{ width: `${(c.value / max) * 100}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </Panel>
  );
}
