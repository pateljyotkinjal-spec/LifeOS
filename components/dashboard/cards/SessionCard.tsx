import Link from "next/link";
import { Panel } from "../Panel";
import { Clock3, ChevronRight, Star } from "lucide-react";
import { listTasks } from "@/lib/data/tasks";

/** Today's focus — open tasks due today, key ones first. Reads live tasks. */
export async function SessionCard() {
  const tasks = (await listTasks({ status: "open", urgency: "today" })).slice(0, 3);

  return (
    <Panel
      eyebrow="Today · Focus"
      title="Session"
      action={
        <Link href="/crm" className="text-ink-3 hover:text-ink-4 text-xs transition-colors">
          All tasks →
        </Link>
      }
    >
      {tasks.length === 0 ? (
        <p className="text-ink-3 py-6 text-center text-sm">
          Nothing urgent for today. Capture a task below to get started.
        </p>
      ) : (
        <ul className="divide-ink-2/50 -my-1 divide-y">
          {tasks.map((t, i) => (
            <li
              key={t.id}
              className="group hover:bg-ink-2/20 -mx-2 flex items-center gap-3 rounded-md px-2 py-2.5 transition-colors"
            >
              <span className="bg-accent/15 text-accent nums grid h-6 w-6 shrink-0 place-items-center rounded text-xs font-semibold">
                {i + 1}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-ink-4 flex items-center gap-1.5 truncate text-sm">
                  {t.key && <Star className="text-warn h-3 w-3 shrink-0 fill-current" />}
                  {t.title}
                </p>
                {t.time_estimate_min != null && (
                  <p className="text-ink-3 mt-0.5 flex items-center gap-1 text-xs">
                    <Clock3 className="h-3 w-3" />
                    <span className="nums">{t.time_estimate_min}m</span>
                  </p>
                )}
              </div>
              <ChevronRight className="text-ink-3 h-4 w-4 shrink-0 opacity-0 transition-opacity group-hover:opacity-100" />
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
