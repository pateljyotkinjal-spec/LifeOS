import { Shell } from "@/components/dashboard/Shell";
import { BrainTab } from "@/components/brain/BrainTab";
import { supabaseAdmin } from "@/lib/supabase/server";
import { USER_ID } from "@/lib/env";
import type { MemorySourceSummary } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function BrainPage() {
  // Fetch last 100 chunks and group by source_type server-side.
  const { data, error } = await supabaseAdmin()
    .from("memory_chunks")
    .select("id, source_type, created_at")
    .eq("user_id", USER_ID)
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) {
    console.error("[BrainPage] memory_chunks fetch failed:", error.message);
  }

  const rows = (data ?? []) as Array<{ id: string; source_type: string; created_at: string }>;

  // Group by source_type: count + last seen date.
  const grouped = new Map<string, { count: number; last_created_at: string }>();
  for (const row of rows) {
    const existing = grouped.get(row.source_type);
    if (!existing) {
      grouped.set(row.source_type, { count: 1, last_created_at: row.created_at });
    } else {
      existing.count += 1;
      // Rows are ordered desc so the first one per type is already the latest.
      // But we may encounter the same type at a later (older) row — keep earliest seen = latest date.
    }
  }

  const sourceSummaries: MemorySourceSummary[] = Array.from(grouped.entries()).map(
    ([source_type, { count, last_created_at }]) => ({ source_type, count, last_created_at }),
  );

  const totalChunks = rows.length;

  return (
    <Shell active="brain">
      <BrainTab sourceSummaries={sourceSummaries} totalChunks={totalChunks} />
    </Shell>
  );
}
