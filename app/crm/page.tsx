import { Shell } from "@/components/dashboard/Shell";
import { CrmBoard } from "@/components/crm/CrmBoard";
import { listTasks } from "@/lib/data/tasks";

export const dynamic = "force-dynamic";

export default async function CrmPage() {
  const initialTasks = await listTasks({ status: "open" });

  return (
    <Shell active="crm">
      <CrmBoard initialTasks={initialTasks} />
    </Shell>
  );
}
