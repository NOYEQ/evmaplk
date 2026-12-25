"use client";

import { usePathname } from "next/navigation";

export function Footer() {
  const pathname = usePathname();

  // Keep the main "/" interactive map full-viewport without vertical scroll overflow
  if (pathname === "/") {
    return null;
  }

  return (
    <footer className="mt-12 border-t border-slate-200/80 bg-white/80 py-6 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-950/80 dark:text-slate-400">
      <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-2 px-4 sm:flex-row sm:px-6">
        <p className="font-medium text-slate-600 dark:text-slate-300">
          PowerEVLK &middot;{" "}
          <span className="text-slate-500 dark:text-slate-400">
            Powered by Noyeq
          </span>
        </p>
        <p className="text-[11px] text-slate-400 dark:text-slate-500">
          Crowdsourced live EV charging reliability for Sri Lanka &middot; Base
          data via OpenStreetMap &amp; Open Charge Map
        </p>
      </div>
    </footer>
  );
}
