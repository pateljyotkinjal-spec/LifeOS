import { TabStub } from "@/components/dashboard/TabStub";

export default function FinancePage() {
  return (
    <TabStub
      active="finance"
      title="Finance"
      note="AI-extracted net worth from your Google Sheet, with daily snapshots — built in Part 5.8."
    />
  );
}
