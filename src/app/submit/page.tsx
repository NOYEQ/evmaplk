import type { Metadata } from "next";
import { SubmitStationForm } from "@/components/submit/SubmitStationForm";
import { getCanonicalSiteUrl } from "@/lib/base-path";

export const metadata: Metadata = {
  title: "Add an EV Charging Station",
  description:
    "Submit a missing public EV charger, hotel destination charger, or villa wall outlet in Sri Lanka to PowerEVLK.",
  alternates: {
    canonical: `${getCanonicalSiteUrl()}/submit`,
  },
};

export default function SubmitPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6 sm:py-8">
      <div className="mb-6">
        <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
          Community &amp; Hospitality Hosts
        </p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
          Submit a Missing Charging Station
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          Know a public fast charger, hotel Type 2 wallbox, or villa 13A outlet
          that welcomes EV drivers in Sri Lanka? Share the details below — no
          account required.
        </p>
      </div>

      <SubmitStationForm />
    </div>
  );
}
