"use client";

import { useEffect, useState } from "react";

/** Live date + time for the top rail. Renders nothing until mounted to avoid hydration mismatch. */
export function Clock() {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  if (!now) {
    return <div className="h-8 w-28" aria-hidden />;
  }

  const date = now.toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
  const time = now.toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <div className="text-right leading-tight">
      <div className="nums text-ink-4 text-sm font-medium">{time}</div>
      <div className="text-ink-3 text-[11px]">{date}</div>
    </div>
  );
}
