import { Shell } from "./Shell";
import { Panel } from "./Panel";
import type { TabKey } from "@/lib/config";

/** Placeholder page for tabs whose surface is built in a later part of the guide. */
export function TabStub({
  active,
  title,
  note,
}: {
  active: TabKey;
  title: string;
  note: string;
}) {
  return (
    <Shell active={active}>
      <Panel eyebrow="Coming soon" title={title}>
        <p className="text-ink-3 text-sm">{note}</p>
      </Panel>
    </Shell>
  );
}
