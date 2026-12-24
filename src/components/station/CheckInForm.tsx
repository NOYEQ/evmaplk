"use client";

import { useId, useState } from "react";
import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  Clock,
  Send,
} from "lucide-react";
import { TurnstileWidget } from "@/components/security/TurnstileWidget";
import { withBasePath } from "@/lib/base-path";
import { getOrCreateDeviceId } from "@/lib/device-id";
import type { CheckIn, StationStatus } from "@/types/station";

type ReportableStatus = Exclude<StationStatus, "unknown">;

interface CheckInFormProps {
  stationId: string;
  stationName: string;
  onSuccess?: (result: {
    checkIn: CheckIn;
    status: ReportableStatus;
    verifiedAt: string;
  }) => void;
}

const STATUS_OPTIONS: Array<{
  value: ReportableStatus;
  label: string;
  activeClass: string;
  icon: typeof CheckCircle2;
}> = [
  {
    value: "working",
    label: "Working",
    activeClass:
      "border-emerald-600 bg-emerald-600 text-white shadow-xs",
    icon: CheckCircle2,
  },
  {
    value: "queue",
    label: "Queue",
    activeClass:
      "border-amber-500 bg-amber-500 text-slate-950 shadow-xs",
    icon: Clock,
  },
  {
    value: "offline",
    label: "Offline",
    activeClass:
      "border-rose-600 bg-rose-600 text-white shadow-xs",
    icon: AlertTriangle,
  },
  {
    value: "blocked",
    label: "Blocked",
    activeClass:
      "border-rose-700 bg-rose-700 text-white shadow-xs",
    icon: Ban,
  },
];

export function CheckInForm({
  stationId,
  stationName,
  onSuccess,
}: CheckInFormProps) {
  const noteId = useId();
  const [status, setStatus] = useState<ReportableStatus>("working");
  const [note, setNote] = useState("");
  const [website, setWebsite] = useState("");
  const [turnstileToken, setTurnstileToken] = useState("");
  const [resetSignal, setResetSignal] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setSubmitting(true);

    try {
      const deviceId = getOrCreateDeviceId();
      const response = await fetch(withBasePath("/api/check-ins"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          stationId,
          status,
          note: note.trim() || undefined,
          website,
          turnstileToken,
          deviceId: deviceId || undefined,
        }),
      });

      const data = (await response.json()) as {
        ok?: boolean;
        error?: string;
        checkInId?: string;
        status?: ReportableStatus;
        verifiedAt?: string;
      };

      if (!response.ok || !data.ok) {
        setError(data.error ?? "Could not submit check-in. Please try again.");
        setResetSignal((n) => n + 1);
        return;
      }

      const verifiedAt = data.verifiedAt ?? new Date().toISOString();
      const createdCheckIn: CheckIn = {
        id: data.checkInId ?? `local-${Date.now()}`,
        station_id: stationId,
        status: data.status ?? status,
        note: note.trim() || null,
        created_at: verifiedAt,
      };

      setNote("");
      setSuccessMsg("Thanks! Live status updated for other drivers.");
      setResetSignal((n) => n + 1);
      onSuccess?.({
        checkIn: createdCheckIn,
        status: data.status ?? status,
        verifiedAt,
      });
    } catch {
      setError("Network error — check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-900/70"
      aria-label={`Update live status for ${stationName}`}
    >
      <fieldset>
        <legend className="text-sm font-semibold text-slate-900 dark:text-white">
          How is this charger right now?
        </legend>
        <div className="mt-2.5 grid grid-cols-2 gap-2">
          {STATUS_OPTIONS.map((opt) => {
            const Icon = opt.icon;
            const selected = status === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                aria-pressed={selected}
                onClick={() => setStatus(opt.value)}
                className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-sm font-semibold transition-colors ${
                  selected
                    ? opt.activeClass
                    : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-800"
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                {opt.label}
              </button>
            );
          })}
        </div>
      </fieldset>

      <div>
        <div className="flex items-center justify-between">
          <label
            htmlFor={noteId}
            className="text-xs font-medium text-slate-700 dark:text-slate-300"
          >
            Short driver note (optional)
          </label>
          <span className="text-xs text-slate-400">
            {note.length}/280
          </span>
        </div>
        <textarea
          id={noteId}
          rows={2}
          maxLength={280}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="e.g., CCS2 bay 1 pulling 50kW, no queue"
          className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
        />
      </div>

      <TurnstileWidget onVerify={setTurnstileToken} resetSignal={resetSignal} />

      {/* Honeypot field to catch automated bots silently */}
      <input
        type="text"
        name="website"
        value={website}
        onChange={(e) => setWebsite(e.target.value)}
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        className="hidden"
      />

      {error && (
        <p
          role="alert"
          className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:bg-rose-950/60 dark:text-rose-300"
        >
          {error}
        </p>
      )}

      {successMsg && (
        <p
          role="status"
          aria-live="polite"
          className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
        >
          {successMsg}
        </p>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-emerald-700 disabled:opacity-60"
      >
        <Send className="h-4 w-4" aria-hidden="true" />
        {submitting ? "Submitting update..." : "Post Live Check-In"}
      </button>
    </form>
  );
}
