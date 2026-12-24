"use client";

import { useState } from "react";
import { Check, Lock, RefreshCw, X } from "lucide-react";
import { withBasePath } from "@/lib/base-path";
import { CORRIDORS } from "@/lib/data/corridors";
import { slugify } from "@/lib/geo";
import { formatRelativeTime } from "@/lib/status";
import type { StationSubmission } from "@/types/station";

export function AdminModerationClient() {
  const [secret, setSecret] = useState("");
  const [authenticated, setAuthenticated] = useState(false);
  const [submissions, setSubmissions] = useState<StationSubmission[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Per-submission approval overrides
  const [slugMap, setSlugMap] = useState<Record<string, string>>({});
  const [corridorsMap, setCorridorsMap] = useState<Record<string, string[]>>({});
  const [is24Map, setIs24Map] = useState<Record<string, boolean>>({});

  async function loadSubmissions(adminSecret: string) {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(withBasePath("/api/admin/submissions"), {
        headers: { "x-admin-secret": adminSecret },
        cache: "no-store",
      });
      const data = (await res.json()) as {
        submissions?: StationSubmission[];
        error?: string;
      };
      if (!res.ok) {
        setAuthenticated(false);
        setError(data.error ?? "Invalid admin passphrase.");
        return;
      }
      const list = data.submissions ?? [];
      setSubmissions(list);
      setAuthenticated(true);

      const initialSlugs: Record<string, string> = {};
      for (const s of list) {
        initialSlugs[s.id] = slugify(`${s.city}-${s.name}`);
      }
      setSlugMap(initialSlugs);
    } catch {
      setError("Network error while connecting to moderation API.");
    } finally {
      setLoading(false);
    }
  }

  async function handleAction(
    submissionId: string,
    action: "approve" | "reject",
  ) {
    setBusyId(submissionId);
    setError(null);
    try {
      const res = await fetch(withBasePath("/api/admin/submissions"), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-admin-secret": secret,
        },
        body: JSON.stringify({
          submissionId,
          action,
          slug: action === "approve" ? slugMap[submissionId] : undefined,
          corridors:
            action === "approve" ? corridorsMap[submissionId] ?? [] : undefined,
          is24Hours:
            action === "approve" ? Boolean(is24Map[submissionId]) : undefined,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error ?? "Moderation action failed.");
        return;
      }
      await loadSubmissions(secret);
    } catch {
      setError("Network error while moderating submission.");
    } finally {
      setBusyId(null);
    }
  }

  function toggleCorridor(subId: string, corridorSlug: string) {
    setCorridorsMap((prev) => {
      const current = prev[subId] ?? [];
      const next = current.includes(corridorSlug)
        ? current.filter((c) => c !== corridorSlug)
        : [...current, corridorSlug];
      return { ...prev, [subId]: next };
    });
  }

  if (!authenticated) {
    return (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          loadSubmissions(secret);
        }}
        className="mx-auto max-w-md space-y-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900/70"
      >
        <div className="flex items-center gap-2 text-slate-900 dark:text-white">
          <Lock className="h-5 w-5 text-emerald-600" aria-hidden="true" />
          <h2 className="text-lg font-bold">Unlock Moderation Queue</h2>
        </div>
        <div>
          <label
            htmlFor="admin-secret-input"
            className="block text-sm font-medium text-slate-700 dark:text-slate-300"
          >
            Admin Passphrase (`ADMIN_SECRET`)
          </label>
          <input
            id="admin-secret-input"
            type="password"
            required
            value={secret}
            onChange={(e) => setSecret(e.target.value)}
            className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
          />
        </div>
        {error && (
          <p role="alert" className="text-xs font-medium text-rose-600">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={loading}
          className="min-h-[44px] w-full rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
        >
          {loading ? "Checking..." : "Open Moderation Queue"}
        </button>
      </form>
    );
  }

  const pending = submissions.filter((s) => s.review_status === "pending");
  const reviewed = submissions.filter((s) => s.review_status !== "pending");

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
          {pending.length} pending &middot; {reviewed.length} reviewed
        </p>
        <button
          type="button"
          onClick={() => loadSubmissions(secret)}
          disabled={loading}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 px-3 text-xs font-semibold hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          Refresh
        </button>
      </div>

      {error && (
        <p
          role="alert"
          className="rounded-xl bg-rose-50 px-4 py-2.5 text-sm font-medium text-rose-700 dark:bg-rose-950/60 dark:text-rose-300"
        >
          {error}
        </p>
      )}

      {pending.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500 dark:border-slate-800">
          No pending host submissions right now.
        </p>
      ) : (
        <ul className="space-y-4">
          {pending.map((sub) => (
            <li
              key={sub.id}
              className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900/70"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-900 dark:bg-amber-950 dark:text-amber-200">
                    Pending &middot; {formatRelativeTime(sub.created_at)}
                  </span>
                  <h3 className="mt-1.5 text-lg font-bold text-slate-900 dark:text-white">
                    {sub.name}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    {sub.network} &middot; {sub.city} &middot; {sub.address}
                  </p>
                </div>
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${sub.lat},${sub.lng}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-semibold text-emerald-700 underline dark:text-emerald-400"
                >
                  Verify pin ({sub.lat.toFixed(4)}, {sub.lng.toFixed(4)})
                </a>
              </div>

              <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-700 dark:bg-slate-950 dark:text-slate-300">
                <p>
                  <strong>Connectors:</strong> {sub.connector_summary}
                </p>
                {sub.contact_phone && (
                  <p className="mt-1">
                    <strong>Phone:</strong> {sub.contact_phone}
                  </p>
                )}
                {sub.notes && (
                  <p className="mt-1">
                    <strong>Notes:</strong> {sub.notes}
                  </p>
                )}
              </div>

              {/* Approval Metadata */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor={`slug-${sub.id}`}
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Station URL Slug
                  </label>
                  <input
                    id={`slug-${sub.id}`}
                    type="text"
                    value={slugMap[sub.id] ?? ""}
                    onChange={(e) =>
                      setSlugMap((prev) => ({
                        ...prev,
                        [sub.id]: e.target.value,
                      }))
                    }
                    className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-950"
                  />
                </div>
                <div className="flex items-end">
                  <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
                    <input
                      type="checkbox"
                      checked={Boolean(is24Map[sub.id])}
                      onChange={(e) =>
                        setIs24Map((prev) => ({
                          ...prev,
                          [sub.id]: e.target.checked,
                        }))
                      }
                      className="h-4 w-4 rounded border-slate-300 text-emerald-600"
                    />
                    Open 24/7
                  </label>
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Assign Corridors (optional)
                </p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {CORRIDORS.map((c) => {
                    const selected = (corridorsMap[sub.id] ?? []).includes(
                      c.slug,
                    );
                    return (
                      <button
                        key={c.slug}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => toggleCorridor(sub.id, c.slug)}
                        className={`rounded-full border px-2.5 py-1 text-xs font-medium ${
                          selected
                            ? "border-emerald-600 bg-emerald-600 text-white"
                            : "border-slate-300 text-slate-600 dark:border-slate-700 dark:text-slate-300"
                        }`}
                      >
                        {c.shortTitle}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  disabled={busyId === sub.id}
                  onClick={() => handleAction(sub.id, "approve")}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-emerald-600 px-4 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                >
                  <Check className="h-4 w-4" aria-hidden="true" />
                  Approve &amp; Publish
                </button>
                <button
                  type="button"
                  disabled={busyId === sub.id}
                  onClick={() => handleAction(sub.id, "reject")}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-rose-300 bg-rose-50 px-4 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-60 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                  Reject
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {reviewed.length > 0 && (
        <section className="pt-4">
          <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-slate-500">
            Recently Reviewed
          </h2>
          <ul className="space-y-2">
            {reviewed.map((sub) => (
              <li
                key={sub.id}
                className="flex items-center justify-between rounded-xl border border-slate-200 px-4 py-3 text-xs dark:border-slate-800"
              >
                <span>
                  <strong className="font-semibold text-slate-900 dark:text-white">
                    {sub.name}
                  </strong>{" "}
                  ({sub.city})
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 font-semibold capitalize ${
                    sub.review_status === "approved"
                      ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                      : "bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                  }`}
                >
                  {sub.review_status}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
