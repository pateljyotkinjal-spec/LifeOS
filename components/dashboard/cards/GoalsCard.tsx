import { Panel } from "../Panel";
import { Check } from "lucide-react";

// Placeholder — stored on a sentinel date in daily_logs.notes (Part 5.7), never auto-clears.
const weekGoals = [
  { t: "Ship capture pipeline", done: true },
  { t: "Onboard 1 beta user", done: false },
  { t: "Write launch thread", done: false },
];
const monthGoals = [
  { t: "Life OS public beta", done: false },
  { t: "Hit 4 workouts/wk avg", done: false },
];

function GoalList({ items }: { items: { t: string; done: boolean }[] }) {
  return (
    <ul className="space-y-1.5">
      {items.map((g, i) => (
        <li key={i} className="flex items-center gap-2 text-sm">
          <span
            className={`grid h-4 w-4 shrink-0 place-items-center rounded-full border ${
              g.done ? "border-ok bg-ok text-ink-0" : "border-ink-2"
            }`}
          >
            {g.done && <Check className="h-2.5 w-2.5" strokeWidth={3} />}
          </span>
          <span className={g.done ? "text-ink-3 line-through" : "text-ink-4"}>
            {g.t}
          </span>
        </li>
      ))}
    </ul>
  );
}

export function GoalsCard() {
  return (
    <Panel eyebrow="Persistent" title="Goals">
      <div className="space-y-4">
        <div>
          <p className="text-ink-3 mb-2 text-[10px] font-medium tracking-[0.18em] uppercase">
            This week
          </p>
          <GoalList items={weekGoals} />
        </div>
        <div className="border-ink-2/50 border-t pt-3">
          <p className="text-ink-3 mb-2 text-[10px] font-medium tracking-[0.18em] uppercase">
            This month
          </p>
          <GoalList items={monthGoals} />
        </div>
      </div>
    </Panel>
  );
}
