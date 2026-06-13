import type { ReactNode } from "react";
import { TopRail } from "./TopRail";
import { CaptureBar } from "./CaptureBar";
import type { TabKey } from "@/lib/config";

/** Page shell: sticky top rail + a constrained content area. */
export function Shell({
  active,
  children,
}: {
  active: TabKey;
  children: ReactNode;
}) {
  return (
    <div className="min-h-screen">
      <TopRail active={active} />
      <main className="mx-auto w-full max-w-7xl px-4 py-6 pb-24 sm:px-6">
        {children}
      </main>
      <CaptureBar />
    </div>
  );
}
