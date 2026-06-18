import { Panel } from "../Panel";
import { TrendingUp, RefreshCw } from "lucide-react";
import { getFinanceSummary } from "@/lib/data/finance";

const fmt = (n: number) =>
  new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(n);

export async function FinancePulseCard() {
  const summary = await getFinanceSummary();

  if (!summary) {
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
        <p className="text-ink-3 py-4 text-center text-sm">
          Add Google Sheets credentials to{" "}
          <code className="text-ink-4">.env.local</code> to see your finances.
        </p>
      </Panel>
    );
  }

  const max = summary.items.length > 0 ? Math.max(...summary.items.map((c) => c.value)) : 1;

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
          ${fmt(summary.netWorth)}
        </span>
        <span className="text-ok flex items-center gap-0.5 text-xs font-medium">
          <TrendingUp className="h-3 w-3" />
          <span className="nums">+0.0%</span>
        </span>
      </div>

      {summary.items.length === 0 ? (
        <p className="text-ink-3 text-center text-sm py-2">No breakdown rows found in sheet.</p>
      ) : (
        <div className="space-y-2.5">
          {summary.items.map((c) => (
            <div key={c.label}>
              <div className="mb-1 flex items-center justify-between text-xs">
                <span className="text-ink-3">{c.label}</span>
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
      )}
    </Panel>
  );
}
