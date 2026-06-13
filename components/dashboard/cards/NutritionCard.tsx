import { Panel } from "../Panel";

// Placeholder — wired to daily_logs.notes.nutrition via /api/nutrition in Part 5.5.
const meals = [
  { id: 1, n: "Oats + berries", kcal: 420, p: 18, c: 62, f: 11 },
  { id: 2, n: "Chicken bowl", kcal: 680, p: 52, c: 60, f: 22 },
  { id: 3, n: "Protein shake", kcal: 240, p: 30, c: 12, f: 6 },
];

const total = meals.reduce(
  (a, m) => ({ kcal: a.kcal + m.kcal, p: a.p + m.p, c: a.c + m.c, f: a.f + m.f }),
  { kcal: 0, p: 0, c: 0, f: 0 },
);

const TARGET_KCAL = 2200;

function Macro({ label, value, unit }: { label: string; value: number; unit: string }) {
  return (
    <div className="text-center">
      <p className="nums text-ink-4 text-sm font-semibold">
        {value}
        <span className="text-ink-3 text-xs">{unit}</span>
      </p>
      <p className="text-ink-3 text-[10px] tracking-wide uppercase">{label}</p>
    </div>
  );
}

export function NutritionCard() {
  const pct = Math.min(100, Math.round((total.kcal / TARGET_KCAL) * 100));
  return (
    <Panel eyebrow="Today" title="Nutrition">
      <div className="mb-4">
        <div className="flex items-baseline justify-between">
          <span className="nums text-ink-4 text-2xl font-semibold">{total.kcal}</span>
          <span className="text-ink-3 nums text-xs">/ {TARGET_KCAL} kcal</span>
        </div>
        <div className="bg-ink-2/60 mt-2 h-1.5 overflow-hidden rounded-full">
          <div className="bg-accent h-full rounded-full" style={{ width: `${pct}%` }} />
        </div>
      </div>

      <div className="border-ink-2/60 mb-4 grid grid-cols-3 gap-2 rounded-lg border py-2">
        <Macro label="Protein" value={total.p} unit="g" />
        <Macro label="Carbs" value={total.c} unit="g" />
        <Macro label="Fat" value={total.f} unit="g" />
      </div>

      <ul className="space-y-1.5">
        {meals.map((m) => (
          <li key={m.id} className="flex items-center justify-between text-sm">
            <span className="text-ink-4 truncate">{m.n}</span>
            <span className="nums text-ink-3 shrink-0 text-xs">{m.kcal}</span>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
