"use client";

import { useState } from "react";
import { CheckInForm } from "@/components/station/CheckInForm";
import { CheckInTimeline } from "@/components/station/CheckInTimeline";
import { StatusBadge } from "@/components/station/StatusBadge";
import type { CheckIn, StationStatus } from "@/types/station";

interface StationLiveSectionProps {
  stationId: string;
  stationName: string;
  initialStatus: StationStatus;
  initialVerifiedAt: string | null;
  initialCheckIns: CheckIn[];
}

export function StationLiveSection({
  stationId,
  stationName,
  initialStatus,
  initialVerifiedAt,
  initialCheckIns,
}: StationLiveSectionProps) {
  const [status, setStatus] = useState<StationStatus>(initialStatus);
  const [verifiedAt, setVerifiedAt] = useState<string | null>(initialVerifiedAt);
  const [checkIns, setCheckIns] = useState<CheckIn[]>(initialCheckIns);

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900/70">
        <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Current Crowdsourced Status
        </h2>
        <div className="mt-3">
          <StatusBadge status={status} lastVerifiedAt={verifiedAt} />
        </div>
        <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
          Statuses stay high confidence for 4 hours, show as muted up to 24
          hours, and reset to unverified after 24 hours.
        </p>
      </div>

      <CheckInForm
        stationId={stationId}
        stationName={stationName}
        onSuccess={({ checkIn, status: nextStatus, verifiedAt: nextAt }) => {
          setStatus(nextStatus);
          setVerifiedAt(nextAt);
          setCheckIns((prev) => [checkIn, ...prev]);
        }}
      />

      <section>
        <h2 className="mb-3 text-base font-bold text-slate-900 dark:text-white">
          Recent Driver Check-Ins (30 Days)
        </h2>
        <CheckInTimeline checkIns={checkIns} />
      </section>
    </div>
  );
}
