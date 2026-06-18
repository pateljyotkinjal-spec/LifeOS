/** Shared domain types for Life OS. Mirror the columns in 0001_init.sql. */

export type Urgency = "today" | "this_week" | "this_month" | "someday";

export const URGENCIES: Urgency[] = [
  "today",
  "this_week",
  "this_month",
  "someday",
];

export const URGENCY_LABELS: Record<Urgency, string> = {
  today: "Today",
  this_week: "This Week",
  this_month: "This Month",
  someday: "Someday",
};

export type Task = {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  urgency: Urgency;
  key: boolean;
  priority_score: number;
  time_estimate_min: number | null;
  tags: string[];
  due_date: string | null;
  owner: string | null;
  entity_id: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
};

/** AI classification of an inbound capture. */
export type CaptureKind = "task" | "note" | "journal" | "decision";

export type Classification = {
  kind: CaptureKind;
  urgency: Urgency;
  entity_id: string | null;
  tags: string[];
  summary: string;
};

// --- daily_logs.notes JSON shapes -----------------------------------------

export type HabitState = { done: string[]; total: number };

export type Meal = {
  id: string;
  t: string; // ISO time captured
  n: string; // name
  kcal: number;
  p: number;
  c: number;
  f: number;
  estimated: boolean;
};

export type GoalItem = { id: string; text: string; done: boolean };

export type FinanceCategory = { name: string; value: number };

export type FinanceSnapshot = {
  net_worth: number;
  currency: string;
  as_of: string;
  categories: FinanceCategory[];
  notes?: string;
};

export type UserProfile = {
  height_cm: number;
  weight_kg: number;
  age: number;
  sex: "male" | "female";
  activity: "sedentary" | "light" | "moderate" | "active" | "very_active";
  goal: "lose" | "maintain" | "gain";
  goal_rate: 0.25 | 0.5 | 1.0;
};

export type WeightLog = {
  kg: number;
  lbs: number;
};

export type DailyNotes = {
  habits?: HabitState;
  nutrition?: { meals: Meal[] };
  goals_week_items?: GoalItem[];
  goals_month_items?: GoalItem[];
  finance?: FinanceSnapshot;
  weight?: WeightLog;
  /** Used on sentinel date "2000-01-03" to store UserProfile. */
  profile?: UserProfile;
};

// --- memory layer (Part 6) ------------------------------------------------

/** One row returned by the match_memory_chunks RPC. */
export type MemorySearchResult = {
  id: string;
  source_type: string;
  source_id: string | null;
  text: string;
  similarity: number;
  created_at: string;
};

/** Grouped summary used in the Brain tab side panel. */
export type MemorySourceSummary = {
  source_type: string;
  count: number;
  last_created_at: string;
};
