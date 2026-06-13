import type { ReactNode } from "react";

type PanelProps = {
  title?: string;
  eyebrow?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
};

/**
 * Shared glassmorphism wrapper for every dashboard card.
 * Thin border, backdrop blur, subtle rounded corners.
 */
export function Panel({ title, eyebrow, action, children, className }: PanelProps) {
  return (
    <section
      className={`glass rounded-panel flex flex-col overflow-hidden shadow-[0_1px_0_0_rgba(255,255,255,0.04)_inset,0_8px_24px_-12px_rgba(0,0,0,0.6)] ${className ?? ""}`}
    >
      {(title || action) && (
        <header className="border-ink-2/60 flex items-center justify-between gap-3 border-b px-4 py-3">
          <div className="min-w-0">
            {eyebrow && (
              <p className="text-ink-3 text-[10px] font-medium tracking-[0.18em] uppercase">
                {eyebrow}
              </p>
            )}
            {title && (
              <h2 className="text-ink-4 truncate text-sm font-semibold tracking-tight">
                {title}
              </h2>
            )}
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </header>
      )}
      <div className="flex-1 p-4">{children}</div>
    </section>
  );
}
