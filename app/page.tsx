import { Shell } from "@/components/dashboard/Shell";
import { OperatorCard } from "@/components/dashboard/cards/OperatorCard";
import { SessionCard } from "@/components/dashboard/cards/SessionCard";
import { HabitTrackerCard } from "@/components/dashboard/cards/HabitTrackerCard";
import { CalendarCard } from "@/components/dashboard/cards/CalendarCard";
import { NutritionCard } from "@/components/dashboard/cards/NutritionCard";
import { GoalsCard } from "@/components/dashboard/cards/GoalsCard";
import { FinancePulseCard } from "@/components/dashboard/cards/FinancePulseCard";
import { WeightCard } from "@/components/dashboard/cards/WeightCard";

// Personal live data — never statically cache.
export const dynamic = "force-dynamic";

export default function Home() {
  return (
    <Shell active="home">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left rail */}
        <div className="flex flex-col gap-4 lg:col-span-3">
          <OperatorCard />
          <FinancePulseCard />
          <GoalsCard />
        </div>

        {/* Centre */}
        <div className="flex flex-col gap-4 lg:col-span-6">
          <SessionCard />
          <HabitTrackerCard />
          <CalendarCard />
        </div>

        {/* Right rail */}
        <div className="flex flex-col gap-4 lg:col-span-3">
          <NutritionCard />
          <WeightCard />
        </div>
      </div>
    </Shell>
  );
}
