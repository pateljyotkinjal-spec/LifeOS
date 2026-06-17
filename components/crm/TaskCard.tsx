import { Star, Trash2 } from "lucide-react";
import type { Task } from "@/lib/types";

export function TaskCard({
  task,
  onClick,
  onDelete,
}: {
  task: Task;
  onClick: () => void;
  onDelete?: () => void;
}) {
  return (
    <div
      onClick={onClick}
      className="group bg-ink-1/60 hover:bg-ink-1/80 border-ink-2/60 cursor-pointer rounded-lg border p-3 transition-colors"
      draggable
      onDragStart={(e) => {
        e.dataTransfer?.setData("taskId", task.id);
      }}
      onDragEnd={(e) => e.preventDefault()}
    >
      <div className="flex items-start gap-2">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            {task.key && <Star className="h-3.5 w-3.5 fill-warn text-warn shrink-0" />}
            <p className="text-ink-4 truncate font-medium text-sm">{task.title}</p>
          </div>
          {task.description && (
            <p className="text-ink-3 mt-1 truncate text-xs">{task.description}</p>
          )}
          {task.tags && task.tags.length > 0 && (
            <div className="mt-1.5 flex flex-wrap gap-1">
              {task.tags.map((tag) => (
                <span
                  key={tag}
                  className="bg-accent/15 text-accent px-1.5 py-0.5 rounded text-[10px]"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}
          {task.time_estimate_min && (
            <p className="text-ink-3 mt-1 text-[10px]">⏱ {task.time_estimate_min}m</p>
          )}
        </div>
        {onDelete && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onDelete();
            }}
            className="text-danger opacity-0 transition-opacity group-hover:opacity-100 shrink-0"
            aria-label="Delete task"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}
