"use client";

import { useEffect, useState, useCallback } from "react";
import { Panel } from "../Panel";
import type { UserProfile, WeightLog } from "@/lib/types";

type WeightLogEntry = { date: string; kg: number; lbs: number };

type ProfileFormState = {
  ft: string;
  inches: string;
  weight_lbs: string;
  age: string;
  sex: UserProfile["sex"];
  activity: UserProfile["activity"];
  goal: UserProfile["goal"];
  goal_rate: string;
};

const ACTIVITY_LABELS: Record<UserProfile["activity"], string> = {
  sedentary: "Sedentary",
  light: "Lightly Active",
  moderate: "Moderately Active",
  active: "Active",
  very_active: "Very Active",
};

const GOAL_LABELS: Record<UserProfile["goal"], string> = {
  lose: "Lose Weight",
  maintain: "Maintain",
  gain: "Gain Weight",
};

function formatDate(d: string): string {
  // d is YYYY-MM-DD; display as MMM D
  const [, m, day] = d.split("-");
  const months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  return `${months[parseInt(m, 10) - 1]} ${parseInt(day, 10)}`;
}

function cmToFtIn(cm: number): { ft: number; inches: number } {
  const totalInches = cm / 2.54;
  const ft = Math.floor(totalInches / 12);
  const inches = Math.round(totalInches % 12);
  return { ft, inches };
}

export function WeightCard() {
  const [logs, setLogs] = useState<WeightLogEntry[]>([]);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [tdee, setTdee] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  // Log weight input
  const [weightInput, setWeightInput] = useState("");
  const [logging, setLogging] = useState(false);

  // Profile form
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [form, setForm] = useState<ProfileFormState>({
    ft: "",
    inches: "",
    weight_lbs: "",
    age: "",
    sex: "male",
    activity: "moderate",
    goal: "maintain",
    goal_rate: "0.5",
  });

  const loadData = useCallback(async () => {
    try {
      const [weightRes, profileRes] = await Promise.all([
        fetch("/api/weight?days=30"),
        fetch("/api/profile"),
      ]);
      const weightData = (await weightRes.json()) as { logs: WeightLogEntry[] };
      const profileData = (await profileRes.json()) as {
        profile: UserProfile | null;
        tdee: number | null;
      };
      setLogs(weightData.logs ?? []);
      setProfile(profileData.profile);
      setTdee(profileData.tdee);

      if (profileData.profile) {
        const { ft, inches } = cmToFtIn(profileData.profile.height_cm);
        setForm({
          ft: String(ft),
          inches: String(inches),
          weight_lbs: String(
            Math.round(profileData.profile.weight_kg * 2.20462 * 10) / 10,
          ),
          age: String(profileData.profile.age),
          sex: profileData.profile.sex,
          activity: profileData.profile.activity,
          goal: profileData.profile.goal,
          goal_rate: String(profileData.profile.goal_rate),
        });
      }
    } catch (e) {
      console.error("[WeightCard] load failed:", e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleLogWeight(e: React.FormEvent) {
    e.preventDefault();
    const lbs = parseFloat(weightInput);
    if (!lbs || lbs <= 0 || logging) return;
    setLogging(true);
    try {
      const res = await fetch("/api/weight", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lbs }),
      });
      if (res.ok) {
        const entry = (await res.json()) as WeightLogEntry;
        setLogs((prev) => {
          // Replace today's entry if exists, otherwise prepend
          const today = entry.date;
          const filtered = prev.filter((l) => l.date !== today);
          return [entry, ...filtered];
        });
        // Update profile's weight_kg to the latest logged weight
        if (profile) {
          setProfile({ ...profile, weight_kg: entry.kg });
        }
        setWeightInput("");
      }
    } catch (e) {
      console.error("[WeightCard] log weight failed:", e);
    } finally {
      setLogging(false);
    }
  }

  function validateForm(): string | null {
    const ft = parseFloat(form.ft);
    const inches = parseFloat(form.inches);
    const weightLbs = parseFloat(form.weight_lbs);
    const age = parseFloat(form.age);
    if (!ft || ft < 1 || ft > 8) return "Enter a valid height (feet)";
    if (inches < 0 || inches > 11) return "Inches must be 0–11";
    if (!weightLbs || weightLbs < 50 || weightLbs > 1000) return "Enter a valid weight (lbs)";
    if (!age || age < 10 || age > 120) return "Enter a valid age";
    if (profile?.goal !== "maintain" && !["0.25","0.5","1.0"].includes(form.goal_rate)) {
      return "Select a valid goal rate";
    }
    return null;
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    const err = validateForm();
    if (err) { setFormError(err); return; }

    const ft = parseFloat(form.ft);
    const inchesVal = parseFloat(form.inches) || 0;
    const height_cm = Math.round((ft * 12 + inchesVal) * 2.54);
    const weight_lbs = parseFloat(form.weight_lbs);
    const weight_kg = Math.round((weight_lbs / 2.20462) * 100) / 100;

    const profilePayload: UserProfile = {
      height_cm,
      weight_kg,
      age: parseInt(form.age, 10),
      sex: form.sex,
      activity: form.activity,
      goal: form.goal,
      goal_rate: (parseFloat(form.goal_rate) || 0.5) as UserProfile["goal_rate"],
    };

    setSaving(true);
    try {
      const res = await fetch("/api/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profile: profilePayload }),
      });
      if (res.ok) {
        const data = (await res.json()) as { profile: UserProfile; tdee: number };
        setProfile(data.profile);
        setTdee(data.tdee);
        setShowForm(false);
      } else {
        const err = await res.json().catch(() => ({})) as { error?: string };
        setFormError(err.error ?? "Save failed");
      }
    } catch (e) {
      console.error("[WeightCard] save profile failed:", e);
      setFormError("Save failed");
    } finally {
      setSaving(false);
    }
  }

  const currentWeight = logs[0] ?? null;
  const trendLogs = logs.slice(0, 7);

  const profileSummary = profile
    ? (() => {
        const { ft, inches } = cmToFtIn(profile.height_cm);
        const heightStr = `${ft}'${inches}"`;
        const actLabel = ACTIVITY_LABELS[profile.activity];
        const goalLabel =
          profile.goal === "maintain"
            ? "Maintaining"
            : profile.goal === "lose"
              ? `Losing ${profile.goal_rate} lb/wk`
              : `Gaining ${profile.goal_rate} lb/wk`;
        return `${heightStr} · ${profile.age}yo · ${actLabel} · ${goalLabel}`;
      })()
    : null;

  return (
    <Panel eyebrow="Body" title="Weight & Goals">
      {/* Current weight display */}
      <div className="mb-4">
        {loading ? (
          <div className="bg-ink-2/60 h-8 w-24 animate-pulse rounded" />
        ) : currentWeight ? (
          <div className="flex items-baseline gap-2">
            <span className="nums text-ink-4 text-2xl font-semibold">
              {currentWeight.lbs}
              <span className="text-ink-3 ml-0.5 text-sm font-normal">lbs</span>
            </span>
            <span className="nums text-ink-3 text-xs">
              {currentWeight.kg} kg
            </span>
          </div>
        ) : (
          <p className="text-ink-3 text-sm">No weight logged yet</p>
        )}

        {/* TDEE target */}
        {tdee && (
          <p className="text-accent nums mt-1 text-xs font-medium">
            Daily target: {tdee.toLocaleString()} kcal
          </p>
        )}
      </div>

      {/* Log weight form */}
      <form onSubmit={handleLogWeight} className="mb-4">
        <div className="border-ink-2/60 bg-ink-1/40 flex items-center gap-2 rounded-lg border px-2 py-1.5">
          <input
            type="number"
            min={50}
            max={1000}
            step={0.1}
            value={weightInput}
            onChange={(e) => setWeightInput(e.target.value)}
            placeholder="Log weight (lbs)…"
            disabled={logging}
            className="min-w-0 flex-1 bg-transparent text-xs text-ink-4 placeholder:text-ink-3 focus:outline-none disabled:opacity-60 nums"
          />
          {logging && (
            <span className="border-ink-3 h-3 w-3 animate-spin rounded-full border border-t-transparent" />
          )}
          <button
            type="submit"
            disabled={!weightInput.trim() || logging}
            className="text-accent text-xs font-medium disabled:opacity-40"
          >
            Log
          </button>
        </div>
      </form>

      {/* 7-day trend list */}
      {trendLogs.length > 0 && (
        <div className="mb-4">
          <p className="text-ink-3 mb-1.5 text-[10px] font-medium tracking-[0.18em] uppercase">
            Recent
          </p>
          <ul className="space-y-0.5">
            {trendLogs.map((entry) => (
              <li
                key={entry.date}
                className="flex items-center justify-between px-1 py-0.5"
              >
                <span className="text-ink-3 text-xs">{formatDate(entry.date)}</span>
                <span className="nums text-ink-4 text-xs">
                  {entry.lbs} lbs
                  <span className="text-ink-3 ml-1 text-[10px]">
                    ({entry.kg} kg)
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Divider */}
      <div className="border-ink-2/60 mb-4 border-t" />

      {/* Profile section */}
      <div>
        <div className="mb-2 flex items-center justify-between">
          <p className="text-ink-3 text-[10px] font-medium tracking-[0.18em] uppercase">
            Profile
          </p>
          {profile && !showForm && (
            <button
              onClick={() => setShowForm(true)}
              className="text-ink-3 hover:text-ink-4 text-[10px] transition-colors"
            >
              Edit
            </button>
          )}
        </div>

        {loading ? (
          <div className="space-y-1.5">
            <div className="bg-ink-2/60 h-3 w-full animate-pulse rounded" />
            <div className="bg-ink-2/60 h-3 w-3/4 animate-pulse rounded" />
          </div>
        ) : !profile || showForm ? (
          /* Profile setup/edit form */
          <form onSubmit={handleSaveProfile} className="space-y-2.5">
            {/* Height */}
            <div>
              <label className="text-ink-3 mb-1 block text-[10px] uppercase tracking-wide">
                Height
              </label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <input
                    type="number"
                    min={1}
                    max={8}
                    placeholder="ft"
                    value={form.ft}
                    onChange={(e) => setForm((f) => ({ ...f, ft: e.target.value }))}
                    className="bg-ink-0 border-ink-2/60 text-ink-4 nums w-full rounded border px-2 py-1 text-xs focus:outline-none"
                  />
                  <span className="text-ink-3 absolute right-1.5 top-1/2 -translate-y-1/2 text-[10px]">ft</span>
                </div>
                <div className="relative flex-1">
                  <input
                    type="number"
                    min={0}
                    max={11}
                    placeholder="in"
                    value={form.inches}
                    onChange={(e) => setForm((f) => ({ ...f, inches: e.target.value }))}
                    className="bg-ink-0 border-ink-2/60 text-ink-4 nums w-full rounded border px-2 py-1 text-xs focus:outline-none"
                  />
                  <span className="text-ink-3 absolute right-1.5 top-1/2 -translate-y-1/2 text-[10px]">in</span>
                </div>
              </div>
            </div>

            {/* Weight */}
            <div>
              <label className="text-ink-3 mb-1 block text-[10px] uppercase tracking-wide">
                Starting Weight
              </label>
              <div className="relative">
                <input
                  type="number"
                  min={50}
                  max={1000}
                  step={0.1}
                  placeholder="lbs"
                  value={form.weight_lbs}
                  onChange={(e) => setForm((f) => ({ ...f, weight_lbs: e.target.value }))}
                  className="bg-ink-0 border-ink-2/60 text-ink-4 nums w-full rounded border px-2 py-1 text-xs focus:outline-none"
                />
                <span className="text-ink-3 absolute right-1.5 top-1/2 -translate-y-1/2 text-[10px]">lbs</span>
              </div>
            </div>

            {/* Age */}
            <div>
              <label className="text-ink-3 mb-1 block text-[10px] uppercase tracking-wide">
                Age
              </label>
              <input
                type="number"
                min={10}
                max={120}
                placeholder="years"
                value={form.age}
                onChange={(e) => setForm((f) => ({ ...f, age: e.target.value }))}
                className="bg-ink-0 border-ink-2/60 text-ink-4 nums w-full rounded border px-2 py-1 text-xs focus:outline-none"
              />
            </div>

            {/* Sex */}
            <div>
              <label className="text-ink-3 mb-1 block text-[10px] uppercase tracking-wide">
                Sex
              </label>
              <select
                value={form.sex}
                onChange={(e) =>
                  setForm((f) => ({ ...f, sex: e.target.value as UserProfile["sex"] }))
                }
                className="bg-ink-0 border-ink-2/60 text-ink-4 w-full rounded border px-2 py-1 text-xs focus:outline-none"
              >
                <option value="male">Male</option>
                <option value="female">Female</option>
              </select>
            </div>

            {/* Activity */}
            <div>
              <label className="text-ink-3 mb-1 block text-[10px] uppercase tracking-wide">
                Activity Level
              </label>
              <select
                value={form.activity}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    activity: e.target.value as UserProfile["activity"],
                  }))
                }
                className="bg-ink-0 border-ink-2/60 text-ink-4 w-full rounded border px-2 py-1 text-xs focus:outline-none"
              >
                {Object.entries(ACTIVITY_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </div>

            {/* Goal */}
            <div>
              <label className="text-ink-3 mb-1 block text-[10px] uppercase tracking-wide">
                Goal
              </label>
              <select
                value={form.goal}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    goal: e.target.value as UserProfile["goal"],
                  }))
                }
                className="bg-ink-0 border-ink-2/60 text-ink-4 w-full rounded border px-2 py-1 text-xs focus:outline-none"
              >
                {Object.entries(GOAL_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </div>

            {/* Goal rate (only for lose/gain) */}
            {form.goal !== "maintain" && (
              <div>
                <label className="text-ink-3 mb-1 block text-[10px] uppercase tracking-wide">
                  Rate
                </label>
                <select
                  value={form.goal_rate}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, goal_rate: e.target.value }))
                  }
                  className="bg-ink-0 border-ink-2/60 text-ink-4 w-full rounded border px-2 py-1 text-xs focus:outline-none"
                >
                  <option value="0.25">0.25 lb/week (slow)</option>
                  <option value="0.5">0.5 lb/week (moderate)</option>
                  <option value="1.0">1 lb/week (aggressive)</option>
                </select>
              </div>
            )}

            {formError && (
              <p className="text-danger text-xs">{formError}</p>
            )}

            <div className="flex gap-2">
              <button
                type="submit"
                disabled={saving}
                className="bg-accent text-accent-fg rounded px-3 py-1 text-[10px] font-medium disabled:opacity-50"
              >
                {saving ? "Saving…" : "Save Profile"}
              </button>
              {profile && (
                <button
                  type="button"
                  onClick={() => { setShowForm(false); setFormError(null); }}
                  className="text-ink-3 hover:text-ink-4 rounded px-3 py-1 text-[10px] transition-colors"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        ) : (
          /* Profile summary */
          <p className="text-ink-3 text-xs leading-relaxed">{profileSummary}</p>
        )}
      </div>
    </Panel>
  );
}
