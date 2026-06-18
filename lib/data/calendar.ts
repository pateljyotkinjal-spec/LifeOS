/** iCal parser and event fetcher — no external packages. */

export type CalendarEvent = {
  uid: string;
  title: string;
  start: Date;
  end: Date;
  location?: string;
};

// ---------------------------------------------------------------------------
// iCal parser
// ---------------------------------------------------------------------------

/**
 * Unfold RFC 5545 lines: a CRLF (or LF) followed by a space/tab is a
 * line continuation and should be joined to the previous line.
 */
function unfold(text: string): string {
  return text.replace(/\r?\n[ \t]/g, "");
}

/**
 * Parse a DTSTART or DTEND value (with or without TZID param).
 * Handles:
 *   - Date-only:            YYYYMMDD
 *   - UTC datetime:         YYYYMMDDTHHmmssZ
 *   - Local/TZID datetime:  YYYYMMDDTHHmmss
 */
function parseDtValue(raw: string): Date | null {
  // Strip any parameter section ("TZID=…:" or "VALUE=DATE:")
  const value = raw.includes(":") ? raw.split(":").slice(1).join(":") : raw;
  const v = value.trim();

  // Date-only: YYYYMMDD
  if (/^\d{8}$/.test(v)) {
    const y = parseInt(v.slice(0, 4), 10);
    const m = parseInt(v.slice(4, 6), 10) - 1;
    const d = parseInt(v.slice(6, 8), 10);
    return new Date(y, m, d, 0, 0, 0);
  }

  // Datetime: YYYYMMDDTHHmmss[Z]
  const dtMatch = v.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})(Z?)$/);
  if (dtMatch) {
    const [, yr, mo, dy, hr, mi, se, utc] = dtMatch;
    if (utc === "Z") {
      return new Date(
        Date.UTC(
          parseInt(yr, 10),
          parseInt(mo, 10) - 1,
          parseInt(dy, 10),
          parseInt(hr, 10),
          parseInt(mi, 10),
          parseInt(se, 10),
        ),
      );
    }
    // Local time (or TZID): treat as local for simplicity
    return new Date(
      parseInt(yr, 10),
      parseInt(mo, 10) - 1,
      parseInt(dy, 10),
      parseInt(hr, 10),
      parseInt(mi, 10),
      parseInt(se, 10),
    );
  }

  return null;
}

/** Return true if the event is an all-day event (time is exactly midnight). */
function isAllDay(start: Date, rawStartLine: string): boolean {
  // DATE-only values have no "T" in the value portion
  const value = rawStartLine.includes(":")
    ? rawStartLine.split(":").slice(1).join(":")
    : rawStartLine;
  return !value.trim().includes("T");
}

/**
 * Parse raw iCal text and return CalendarEvent[] sorted by start asc.
 * All errors inside a block are silently skipped so one bad event doesn't
 * break the whole feed.
 */
export function parseIcal(text: string): CalendarEvent[] {
  const unfolded = unfold(text);
  const lines = unfolded.split(/\r?\n/);

  const events: CalendarEvent[] = [];
  let inEvent = false;
  let uid = "";
  let title = "";
  let startRaw = "";
  let endRaw = "";
  let location: string | undefined;

  for (const line of lines) {
    if (line === "BEGIN:VEVENT") {
      inEvent = true;
      uid = "";
      title = "";
      startRaw = "";
      endRaw = "";
      location = undefined;
      continue;
    }

    if (line === "END:VEVENT") {
      inEvent = false;
      if (uid && title && startRaw) {
        const start = parseDtValue(startRaw);
        const end = endRaw ? parseDtValue(endRaw) : start;
        if (start && end) {
          events.push({
            uid,
            title,
            start,
            end,
            location: location || undefined,
          });
        }
      }
      continue;
    }

    if (!inEvent) continue;

    // Split only on the first colon to keep values intact
    const colonIdx = line.indexOf(":");
    if (colonIdx === -1) continue;
    const key = line.slice(0, colonIdx).toUpperCase();
    const value = line.slice(colonIdx + 1);

    // Key may have parameters: DTSTART;TZID=America/New_York
    const baseKey = key.split(";")[0] ?? key;

    switch (baseKey) {
      case "UID":
        uid = value.trim();
        break;
      case "SUMMARY":
        title = value.trim();
        break;
      case "DTSTART":
        // Pass "DTSTART[;PARAMS]:VALUE" so parseDtValue can detect DATE-only vs datetime
        startRaw = key + ":" + value;
        break;
      case "DTEND":
        endRaw = key + ":" + value;
        break;
      case "LOCATION":
        location = value.trim() || undefined;
        break;
    }
  }

  return events.sort((a, b) => a.start.getTime() - b.start.getTime());
}

// ---------------------------------------------------------------------------
// Fetcher
// ---------------------------------------------------------------------------

/**
 * Fetch iCal events from CALENDAR_ICAL_URL, filtered to the next `days` days.
 * Returns [] if the env var is not set or on any error.
 */
export async function fetchCalendarEvents(days = 14): Promise<CalendarEvent[]> {
  const url = process.env.CALENDAR_ICAL_URL;
  if (!url) return [];

  try {
    const res = await fetch(url, {
      // Always fetch fresh — iCal URLs are personal secret links with no CDN
      cache: "no-store",
    });
    if (!res.ok) {
      console.error(`[calendar] fetch failed: ${res.status} ${res.statusText}`);
      return [];
    }
    const text = await res.text();
    const allEvents = parseIcal(text);

    const now = new Date();
    const cutoff = new Date(now);
    cutoff.setDate(cutoff.getDate() + days);
    cutoff.setHours(23, 59, 59, 999);

    return allEvents.filter((e) => e.start >= now || e.end > now).filter((e) => e.start <= cutoff);
  } catch (err) {
    console.error("[calendar] error fetching or parsing iCal:", err);
    return [];
  }
}
