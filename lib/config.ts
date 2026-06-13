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

export const tabs: { key: TabKey; label: string; href: string }[] = [
  { key: "home", label: "Home", href: "/" },
  { key: "crm", label: "CRM", href: "/crm" },
  { key: "brain", label: "Brain", href: "/brain" },
  { key: "finance", label: "Finance", href: "/finance" },
  { key: "journal", label: "Journal", href: "/journal" },
  { key: "health", label: "Health", href: "/health" },
];
