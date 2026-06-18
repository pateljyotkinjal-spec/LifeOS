import { Shell } from "@/components/dashboard/Shell";
import { Panel } from "@/components/dashboard/Panel";
import { getDailyNotesRange } from "@/lib/data/dailyLogs";
import { mealTotals } from "@/lib/data/nutrition";

export default async function HealthPage() {
  const rows = await getDailyNotesRange(30);

  // Nutrition rows (days with at least one meal)
  const logged = rows
    .filter((r) => (r.notes.nutrition?.meals?.length ?? 0) > 0)
    .map((r) => {
      const meals = r.notes.nutrition!.meals;
      const totals = mealTotals(meals);
      return {
        date: r.date,
        kcal: totals.kcal,
        p: totals.p,
        c: totals.c,
        f: totals.f,
        mealCount: meals.length,
        weight: r.notes.weight ?? null,
      };
    });

  // Weight trend rows (all days with weight, sorted desc)
  const weightRows = rows
    .filter((r) => r.notes.weight != null)
    .map((r) => ({ date: r.date, ...r.notes.weight! }));

  // Averages over logged days only
  const avgKcal =
    logged.length > 0
      ? Math.round(logged.reduce((s, d) => s + d.kcal, 0) / logged.length)
      : 0;
  const avgP =
    logged.length > 0
      ? Math.round(logged.reduce((s, d) => s + d.p, 0) / logged.length)
      : 0;
  const avgC =
    logged.length > 0
      ? Math.round(logged.reduce((s, d) => s + d.c, 0) / logged.length)
      : 0;
  const avgF =
    logged.length > 0
      ? Math.round(logged.reduce((s, d) => s + d.f, 0) / logged.length)
      : 0;

  return (
    <Shell active="health">
      <div className="flex flex-col gap-4">
        {/* Weight Trend section */}
        {weightRows.length > 0 && (
          <Panel eyebrow="Last 30 days" title="Weight Trend">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-ink-2/60 border-b">
                    {(["Date", "lbs", "kg"] as const).map((h) => (
                      <th
                        key={h}
                        className="text-ink-3 pb-2 text-left text-[10px] font-medium tracking-wide uppercase first:pl-0 px-3"
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-ink-2/40 divide-y">
                  {weightRows.map((w) => (
                    <tr key={w.date} className="hover:bg-ink-1/40 transition-colors">
                      <td className="text-ink-4 nums py-2 pl-0 pr-3 text-xs">{w.date}</td>
                      <td className="nums text-ink-4 py-2 px-3 text-xs font-medium">{w.lbs}</td>
                      <td className="nums text-ink-3 py-2 px-3 text-xs">{w.kg}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        )}

        {/* Nutrition history */}
        <Panel
          eyebrow="Last 30 days"
          title="Nutrition"
          className="overflow-visible"
        >
          {logged.length === 0 ? (
            <p className="text-ink-3 py-8 text-center text-sm">
              No nutrition data logged yet. Add meals from the dashboard to see your history here.
            </p>
          ) : (
            <>
              {/* Averages summary */}
              <div className="border-ink-2/60 mb-6 grid grid-cols-4 gap-4 rounded-lg border px-4 py-3">
                {(
                  [
                    { label: "Avg Kcal", value: avgKcal, unit: "" },
                    { label: "Avg Protein", value: avgP, unit: "g" },
                    { label: "Avg Carbs", value: avgC, unit: "g" },
                    { label: "Avg Fat", value: avgF, unit: "g" },
                  ] as const
                ).map(({ label, value, unit }) => (
                  <div key={label} className="text-center">
                    <p className="nums text-ink-4 text-lg font-semibold">
                      {value}
                      {unit && <span className="text-ink-3 text-xs">{unit}</span>}
                    </p>
                    <p className="text-ink-3 mt-0.5 text-[10px] tracking-wide uppercase">
                      {label}
                    </p>
                  </div>
                ))}
              </div>

              {/* Per-day table */}
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-ink-2/60 border-b">
                      {(
                        ["Date", "Kcal", "Protein", "Carbs", "Fat", "Meals", "Weight"] as const
                      ).map((h) => (
                        <th
                          key={h}
                          className="text-ink-3 pb-2 text-left text-[10px] font-medium tracking-wide uppercase first:pl-0 last:pr-0 px-3"
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-ink-2/40 divide-y">
                    {logged.map((day) => (
                      <tr key={day.date} className="hover:bg-ink-1/40 transition-colors">
                        <td className="text-ink-4 nums py-2 pl-0 pr-3 text-xs">
                          {day.date}
                        </td>
                        <td className="nums text-ink-4 py-2 px-3 text-xs font-medium">
                          {day.kcal}
                        </td>
                        <td className="nums text-ink-3 py-2 px-3 text-xs">
                          {day.p}g
                        </td>
                        <td className="nums text-ink-3 py-2 px-3 text-xs">
                          {day.c}g
                        </td>
                        <td className="nums text-ink-3 py-2 px-3 text-xs">
                          {day.f}g
                        </td>
                        <td className="text-ink-3 py-2 px-3 text-xs">
                          {day.mealCount}
                        </td>
                        <td className="nums text-ink-3 py-2 pl-3 pr-0 text-xs">
                          {day.weight ? `${day.weight.lbs} lbs` : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </Panel>
      </div>
    </Shell>
  );
}
