"use client";

import { useEffect, useState } from "react";
import { Panel } from "../dashboard/Panel";
import { TaskCard } from "./TaskCard";
import { TaskDrawer } from "./TaskDrawer";
import type { Task, Urgency } from "@/lib/types";
import { URGENCIES, URGENCY_LABELS } from "@/lib/types";

type View = "kanban" | "smart" | "category";

export function CrmBoard({ initialTasks }: { initialTasks: Task[] }) {
  const [tasks, setTasks] = useState(initialTasks);
  const [view, setView] = useState<View>("kanban");
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [smartQuery, setSmartQuery] = useState("");
  const [smartResults, setSmartResults] = useState<string[]>([]);
  const [showSmartResults, setShowSmartResults] = useState(false);

  // Persist view to localStorage (client-only)
  useEffect(() => {
    const saved = localStorage.getItem("lifeos-crm-view");
    if (saved && (["kanban", "smart", "category"].includes(saved) as any)) {
      setView(saved as View);
    }
  }, []);

  const handleViewChange = (v: View) => {
    setView(v);
    localStorage.setItem("lifeos-crm-view", v);
  };

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;

    const res = await fetch("/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: newTaskTitle }),
    });

    if (res.ok) {
      const { task } = (await res.json()) as { task: Task };
      setTasks([task, ...tasks]);
      setNewTaskTitle("");
    } else {
      console.error("[CrmBoard] add failed:", res.status);
    }
  };

  const handleUpdateTask = async (patch: Partial<Task>) => {
    if (!selectedTask) return;
    const res = await fetch(`/api/tasks/${selectedTask.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });

    if (res.ok) {
      const { task } = (await res.json()) as { task: Task };
      setTasks(tasks.map((t) => (t.id === task.id ? task : t)));
      setSelectedTask(task);
    } else {
      console.error("[CrmBoard] update failed:", res.status);
    }
  };

  const handleCompleteTask = async () => {
    if (!selectedTask) return;
    await handleUpdateTask({ completed_at: new Date().toISOString() });
    setTasks(tasks.filter((t) => t.id !== selectedTask.id));
    setSelectedTask(null);
  };

  const handleDeleteTask = async (id: string) => {
    const res = await fetch(`/api/tasks/${id}`, { method: "DELETE" });
    if (res.ok) {
      setTasks(tasks.filter((t) => t.id !== id));
      if (selectedTask?.id === id) setSelectedTask(null);
    } else {
      console.error("[CrmBoard] delete failed:", res.status);
    }
  };

  const handleSmartSearch = async () => {
    if (!smartQuery.trim()) return;
    const res = await fetch("/api/tasks/smart", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query: smartQuery }),
    });

    if (res.ok) {
      const { ids } = (await res.json()) as { ids: string[] };
      setSmartResults(ids);
      setShowSmartResults(true);
    }
  };

  const openTasks = tasks.filter((t) => !t.completed_at);
  const smartTasks = showSmartResults
    ? openTasks.filter((t) => smartResults.includes(t.id))
    : openTasks;

  return (
    <>
      <Panel className="mb-6">
        {/* View tabs */}
        <div className="flex gap-2 mb-4 border-b border-ink-2/60 pb-4">
          {["kanban", "smart", "category"].map((v) => (
            <button
              key={v}
              onClick={() => handleViewChange(v as View)}
              className={`px-3 py-1 text-sm rounded transition-colors ${
                view === v
                  ? "bg-accent text-accent-fg"
                  : "text-ink-3 hover:text-ink-4"
              }`}
            >
              {v.charAt(0).toUpperCase() + v.slice(1)}
            </button>
          ))}
        </div>

        {/* New task input */}
        <form onSubmit={handleAddTask} className="mb-4">
          <div className="bg-ink-1/40 border-ink-2/60 flex gap-2 items-center rounded border px-3 py-2">
            <input
              type="text"
              value={newTaskTitle}
              onChange={(e) => setNewTaskTitle(e.target.value)}
              placeholder="+ New task…"
              className="min-w-0 flex-1 bg-transparent text-sm placeholder:text-ink-3 text-ink-4 focus:outline-none"
            />
            <button
              type="submit"
              disabled={!newTaskTitle.trim()}
              className="text-accent text-sm font-medium disabled:opacity-40"
            >
              Add
            </button>
          </div>
        </form>

        {/* View content */}
        {view === "kanban" && (
          <div className="grid grid-cols-4 gap-3">
            {URGENCIES.map((urgency) => {
              const col = openTasks.filter((t) => t.urgency === urgency);
              return (
                <div
                  key={urgency}
                  className="bg-ink-1/20 rounded-lg p-3 min-h-96"
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    const taskId = e.dataTransfer?.getData("taskId");
                    if (taskId) {
                      handleUpdateTask({ urgency } as Partial<Task>);
                    }
                  }}
                >
                  <p className="text-ink-3 mb-3 text-xs font-medium tracking-wide uppercase">
                    {URGENCY_LABELS[urgency]}
                  </p>
                  <div className="space-y-2">
                    {col.map((t) => (
                      <TaskCard
                        key={t.id}
                        task={t}
                        onClick={() => setSelectedTask(t)}
                        onDelete={() => handleDeleteTask(t.id)}
                      />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {view === "smart" && (
          <div>
            <div className="flex gap-2 mb-4">
              <input
                type="text"
                value={smartQuery}
                onChange={(e) => setSmartQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleSmartSearch();
                }}
                placeholder="Search tasks (natural language)…"
                className="bg-ink-1 border-ink-2/60 text-ink-4 flex-1 rounded border px-3 py-2 text-sm focus:outline-none focus:border-ink-2"
              />
              <button
                onClick={handleSmartSearch}
                className="bg-accent text-accent-fg px-4 py-2 rounded text-sm font-medium"
              >
                Search
              </button>
              {showSmartResults && (
                <button
                  onClick={() => {
                    setShowSmartResults(false);
                    setSmartQuery("");
                  }}
                  className="text-ink-3 px-3 py-2 text-sm"
                >
                  Clear
                </button>
              )}
            </div>

            {showSmartResults ? (
              <div className="space-y-2">
                {smartTasks.length === 0 ? (
                  <p className="text-ink-3 text-center text-sm py-8">No matching tasks</p>
                ) : (
                  smartTasks.map((t) => (
                    <TaskCard
                      key={t.id}
                      task={t}
                      onClick={() => setSelectedTask(t)}
                    />
                  ))
                )}
              </div>
            ) : (
              <p className="text-ink-3 text-center text-sm py-8">
                Enter a query to search your tasks
              </p>
            )}
          </div>
        )}

        {view === "category" && (
          <div className="space-y-6">
            {Array.from(
              new Set(openTasks.flatMap((t) => t.tags ?? ["Untagged"])),
            ).map((category) => {
              const col = openTasks.filter(
                (t) =>
                  (category === "Untagged" && (!t.tags || t.tags.length === 0)) ||
                  (category !== "Untagged" && t.tags?.includes(category)),
              );
              return (
                <div key={category}>
                  <p className="text-ink-4 mb-2 font-medium">{category}</p>
                  <div className="space-y-2">
                    {col.map((t) => (
                      <TaskCard
                        key={t.id}
                        task={t}
                        onClick={() => setSelectedTask(t)}
                      />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Panel>

      {/* Task drawer */}
      {selectedTask && (
        <TaskDrawer
          task={selectedTask}
          onClose={() => setSelectedTask(null)}
          onSave={handleUpdateTask}
          onComplete={handleCompleteTask}
          onDelete={() => handleDeleteTask(selectedTask.id)}
        />
      )}
    </>
  );
}
