/**
 * Static Life OS configuration. Edit these values to personalise the dashboard.
 * The Operator card reads from here (Part 5.1 — "renders from a config file").
 */

export const operator = {
  name: "Jyot",
  location: "—",
  role: "Builder",
  focus: "Ship Life OS v1",
} as const;

export type TabKey =
  | "home"
  | "crm"
  | "brain"
  | "finance"
  | "journal"
  | "health";

/** The canonical ordered list of daily habits tracked in HabitTrackerCard. */
export const habits: string[] = [
  "Workout",
  "Read 20m",
  "No sugar",
  "Deep work 2h",
  "Walk 8k steps",
  "Sleep by 11",
];

export const tabs: { key: TabKey; label: string; href: string }[] = [
  { key: "home", label: "Home", href: "/" },
  { key: "crm", label: "CRM", href: "/crm" },
  { key: "brain", label: "Brain", href: "/brain" },
  { key: "finance", label: "Finance", href: "/finance" },
  { key: "journal", label: "Journal", href: "/journal" },
  { key: "health", label: "Health", href: "/health" },
];
