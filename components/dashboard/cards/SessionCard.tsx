import { Panel } from "../Panel";
import { Clock3, ChevronRight } from "lucide-react";

// Placeholder — wired to /api/tasks?status=open (urgency=today, key=true) in Part 5.
const tasks = [
  { id: 1, title: "Finish Life OS capture pipeline", est: 90, score: 0.94 },
  { id: 2, title: "Review Supabase schema migration", est: 25, score: 0.81 },
  { id: 3, title: "Reply to investor intro email", est: 15, score: 0.77 },
];

export function SessionCard() {
  return (
    <Panel
      eyebrow="Today · Key"
      title="Session"
      action={<span className="text-ink-3 nums text-xs">{tasks.length} tasks</span>}
    >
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
              <p className="text-ink-4 truncate text-sm">{t.title}</p>
              <p className="text-ink-3 mt-0.5 flex items-center gap-1 text-xs">
                <Clock3 className="h-3 w-3" />
                <span className="nums">{t.est}m</span>
              </p>
            </div>
            <ChevronRight className="text-ink-3 h-4 w-4 shrink-0 opacity-0 transition-opacity group-hover:opacity-100" />
          </li>
        ))}
      </ul>
    </Panel>
  );
}
