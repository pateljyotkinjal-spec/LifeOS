import { Panel } from "../Panel";
import { MapPin } from "lucide-react";
import { fetchCalendarEvents } from "@/lib/data/calendar";
import { USER_TIMEZONE } from "@/lib/env";

const DOW = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

function buildWeek(): Date[] {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    return d;
  });
}

function formatTime(date: Date, isAllDay: boolean): string {
  if (isAllDay) return "All day";
  return date.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: USER_TIMEZONE || "America/New_York",
  });
}

/**
 * Detect all-day events: start time is exactly midnight local time and the
 * raw date string had no "T" component. We approximate by checking if
 * hours/minutes/seconds are all zero — works for DATE-only iCal values
 * parsed as midnight local.
 */
function eventIsAllDay(start: Date): boolean {
  return start.getHours() === 0 && start.getMinutes() === 0 && start.getSeconds() === 0;
}

export async function CalendarCard() {
  const configured = !!process.env.CALENDAR_ICAL_URL;
  const events = await fetchCalendarEvents(14);

  const week = buildWeek();
  const today = week[0];

  // Map each day in the 7-day grid to a boolean: does it have an event?
  const dayHasEvent = week.map((day) => {
    const dayStart = new Date(day);
    const dayEnd = new Date(day);
    dayEnd.setHours(23, 59, 59, 999);
    return events.some((e) => e.start <= dayEnd && e.end >= dayStart);
  });

  // Next 5 upcoming events
  const upcoming = events.slice(0, 5);

  return (
    <Panel eyebrow="Next 7 days" title="Calendar">
      {/* 7-day grid */}
      <div className="mb-4 grid grid-cols-7 gap-1">
        {week.map((day, i) => {
          const isToday = i === 0;
          return (
            <div
              key={i}
              className="flex flex-col items-center rounded-lg py-2"
            >
              <span className="text-ink-3 text-[10px] tracking-wide uppercase">
                {DOW[day.getDay()]}
              </span>
              <span
                className={`nums mt-0.5 text-sm font-medium ${
                  isToday ? "text-accent" : "text-ink-4"
                }`}
              >
                {day.getDate()}
              </span>
              {dayHasEvent[i] ? (
                <span className="bg-accent mt-1 h-1 w-1 rounded-full" />
              ) : (
                <span className="mt-1 h-1 w-1" />
              )}
            </div>
          );
        })}
      </div>

      {/* Event list or empty states */}
      <div className="space-y-2">
        {!configured ? (
          <p className="text-ink-3 py-4 text-center text-sm">
            Add <code className="text-ink-4">CALENDAR_ICAL_URL</code> to{" "}
            <code className="text-ink-4">.env.local</code> to see your calendar.
          </p>
        ) : upcoming.length === 0 ? (
          <p className="text-ink-3 py-4 text-center text-sm">
            Nothing scheduled in the next 14 days.
          </p>
        ) : (
          upcoming.map((e) => {
            const allDay = eventIsAllDay(e.start);
            const timeLabel = formatTime(e.start, allDay);
            return (
              <div
                key={e.uid}
                className="border-ink-2/60 flex items-center gap-3 rounded-lg border px-3 py-2"
              >
                <span className="nums text-accent w-14 shrink-0 text-xs font-medium">
                  {timeLabel}
                </span>
                <div className="min-w-0">
                  <p className="text-ink-4 truncate text-sm">{e.title}</p>
                  {e.location && (
                    <p className="text-ink-3 flex items-center gap-1 text-xs">
                      <MapPin className="h-3 w-3" /> {e.location}
                    </p>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </Panel>
  );
}
