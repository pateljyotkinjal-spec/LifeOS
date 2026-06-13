"use client";

import { useEffect, useState } from "react";
import { Panel } from "../Panel";
import { MapPin } from "lucide-react";

// Placeholder — wired to /api/calendar (ical.js parse) in Part 5.2.
const SAMPLE_EVENTS: Record<number, { time: string; title: string; loc?: string }[]> = {
  0: [
    { time: "09:30", title: "Standup", loc: "Zoom" },
    { time: "14:00", title: "Deep work block" },
  ],
  2: [{ time: "11:00", title: "Dentist", loc: "Downtown" }],
  4: [{ time: "18:30", title: "Dinner w/ Sam" }],
};

const DOW = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

export function CalendarCard() {
  const [week, setWeek] = useState<Date[] | null>(null);
  const [selected, setSelected] = useState(0);

  useEffect(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    setWeek(
      Array.from({ length: 7 }, (_, i) => {
        const d = new Date(today);
        d.setDate(today.getDate() + i);
        return d;
      }),
    );
  }, []);

  const events = SAMPLE_EVENTS[selected] ?? [];

  return (
    <Panel eyebrow="Next 7 days" title="Calendar">
      <div className="mb-4 grid grid-cols-7 gap-1">
        {(week ?? Array.from({ length: 7 })).map((d, i) => {
          const date = d as Date | undefined;
          const isSelected = i === selected;
          const isToday = i === 0;
          return (
            <button
              key={i}
              onClick={() => setSelected(i)}
              className={`flex flex-col items-center rounded-lg py-2 transition-colors ${
                isSelected
                  ? "bg-accent/15 text-ink-4"
                  : "text-ink-3 hover:bg-ink-2/30"
              }`}
            >
              <span className="text-[10px] tracking-wide uppercase">
                {date ? DOW[date.getDay()] : "·"}
              </span>
              <span
                className={`nums mt-0.5 text-sm font-medium ${
                  isToday ? "text-accent" : ""
                }`}
              >
                {date ? date.getDate() : "–"}
              </span>
              {date && (SAMPLE_EVENTS[i]?.length ?? 0) > 0 && (
                <span className="bg-accent mt-1 h-1 w-1 rounded-full" />
              )}
            </button>
          );
        })}
      </div>

      <div className="space-y-2">
        {events.length === 0 ? (
          <p className="text-ink-3 py-4 text-center text-sm">Nothing scheduled.</p>
        ) : (
          events.map((e, i) => (
            <div
              key={i}
              className="border-ink-2/60 flex items-center gap-3 rounded-lg border px-3 py-2"
            >
              <span className="nums text-accent w-12 shrink-0 text-xs font-medium">
                {e.time}
              </span>
              <div className="min-w-0">
                <p className="text-ink-4 truncate text-sm">{e.title}</p>
                {e.loc && (
                  <p className="text-ink-3 flex items-center gap-1 text-xs">
                    <MapPin className="h-3 w-3" /> {e.loc}
                  </p>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </Panel>
  );
}
