"use client";

import { X } from "lucide-react";
import { useState } from "react";
import type { Task, Urgency } from "@/lib/types";
import { URGENCY_LABELS } from "@/lib/types";

export function TaskDrawer({
  task,
  onClose,
  onSave,
  onComplete,
  onDelete,
}: {
  task: Task;
  onClose: () => void;
  onSave: (patch: Partial<Task>) => void;
  onComplete: () => void;
  onDelete: () => void;
}) {
  const [title, setTitle] = useState(task.title);
  const [description, setDescription] = useState(task.description ?? "");
  const [urgency, setUrgency] = useState<Urgency>(task.urgency);
  const [key, setKey] = useState(task.key);
  const [tags, setTags] = useState((task.tags ?? []).join(", "));
  const [dueDate, setDueDate] = useState(task.due_date ?? "");

  const handleSave = () => {
    onSave({
      title,
      description: description || null,
      urgency,
      key,
      tags: tags
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
      due_date: dueDate || null,
    });
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-end">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />

      {/* Drawer */}
      <div className="relative w-96 h-full bg-ink-0 shadow-lg flex flex-col">
        {/* Header */}
        <div className="border-ink-2/60 flex items-center justify-between border-b px-4 py-3">
          <h2 className="text-ink-4 font-semibold">Edit task</h2>
          <button
            onClick={onClose}
            className="text-ink-3 hover:text-ink-4 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto space-y-4 p-4">
          {/* Title */}
          <div>
            <label className="text-ink-3 block text-xs font-medium mb-1 uppercase tracking-wide">
              Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="bg-ink-1 border-ink-2/60 text-ink-4 w-full rounded border px-3 py-2 text-sm focus:outline-none focus:border-ink-2"
            />
          </div>

          {/* Description */}
          <div>
            <label className="text-ink-3 block text-xs font-medium mb-1 uppercase tracking-wide">
              Description
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="bg-ink-1 border-ink-2/60 text-ink-4 w-full rounded border px-3 py-2 text-sm focus:outline-none focus:border-ink-2 min-h-20 resize-none"
            />
          </div>

          {/* Urgency */}
          <div>
            <label className="text-ink-3 block text-xs font-medium mb-1 uppercase tracking-wide">
              Urgency
            </label>
            <select
              value={urgency}
              onChange={(e) => setUrgency(e.target.value as Urgency)}
              className="bg-ink-1 border-ink-2/60 text-ink-4 w-full rounded border px-3 py-2 text-sm focus:outline-none focus:border-ink-2"
            >
              {Object.entries(URGENCY_LABELS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </div>

          {/* Key */}
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="key"
              checked={key}
              onChange={(e) => setKey(e.target.checked)}
              className="w-4 h-4 rounded border-ink-2"
            />
            <label htmlFor="key" className="text-ink-3 text-sm">
              Mark as key task
            </label>
          </div>

          {/* Tags */}
          <div>
            <label className="text-ink-3 block text-xs font-medium mb-1 uppercase tracking-wide">
              Tags (comma-separated)
            </label>
            <input
              type="text"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              className="bg-ink-1 border-ink-2/60 text-ink-4 w-full rounded border px-3 py-2 text-sm focus:outline-none focus:border-ink-2"
            />
          </div>

          {/* Due Date */}
          <div>
            <label className="text-ink-3 block text-xs font-medium mb-1 uppercase tracking-wide">
              Due date
            </label>
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="bg-ink-1 border-ink-2/60 text-ink-4 w-full rounded border px-3 py-2 text-sm focus:outline-none focus:border-ink-2"
            />
          </div>
        </div>

        {/* Actions */}
        <div className="border-ink-2/60 border-t p-4 space-y-2">
          <button
            onClick={handleSave}
            className="bg-accent text-accent-fg w-full rounded px-3 py-2 text-sm font-medium"
          >
            Save
          </button>
          <button
            onClick={onComplete}
            className="text-ok w-full rounded border border-ok/40 px-3 py-2 text-sm font-medium"
          >
            Mark complete
          </button>
          <button
            onClick={onDelete}
            className="text-danger w-full rounded border border-danger/40 px-3 py-2 text-sm font-medium"
          >
            Delete
          </button>
          <button
            onClick={onClose}
            className="text-ink-3 w-full rounded px-3 py-2 text-sm hover:text-ink-4"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
