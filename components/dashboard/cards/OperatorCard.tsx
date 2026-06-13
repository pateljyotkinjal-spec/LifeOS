import { Panel } from "../Panel";
import { operator } from "@/lib/config";
import { MapPin, Target } from "lucide-react";

export function OperatorCard() {
  return (
    <Panel eyebrow="Operator" title={operator.name}>
      <div className="space-y-3">
        <p className="text-ink-3 text-sm">{operator.role}</p>
        <div className="text-ink-3 flex items-center gap-2 text-sm">
          <MapPin className="text-ink-3 h-4 w-4 shrink-0" />
          <span>{operator.location}</span>
        </div>
        <div className="border-ink-2/60 mt-3 rounded-lg border p-3">
          <p className="text-ink-3 mb-1 flex items-center gap-1.5 text-[10px] font-medium tracking-[0.18em] uppercase">
            <Target className="h-3 w-3" /> Current focus
          </p>
          <p className="text-ink-4 text-sm font-medium">{operator.focus}</p>
        </div>
      </div>
    </Panel>
  );
}
