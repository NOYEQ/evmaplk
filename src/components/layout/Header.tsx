"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Compass, MapPin, PlusCircle, Zap } from "lucide-react";

const NAV_LINKS = [
  { href: "/", label: "Map", icon: MapPin },
  { href: "/corridor/colombo-kandy", label: "Corridors", icon: Compass },
  { href: "/submit", label: "Add Station", icon: PlusCircle },
];

export function Header() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur-md dark:border-slate-800 dark:bg-slate-950/95">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-3 px-3 sm:px-5">
        <Link
          href="/"
          className="flex min-h-[40px] items-center gap-2 rounded-lg pr-2 font-bold tracking-tight text-slate-900 dark:text-white"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600 text-white shadow-sm">
            <Zap className="h-4.5 w-4.5" aria-hidden="true" />
          </span>
          <span className="text-base sm:text-lg">
            EVMap<span className="text-emerald-600 dark:text-emerald-400">LK</span>
          </span>
        </Link>

        <nav aria-label="Primary" className="flex items-center gap-1 sm:gap-2">
          {NAV_LINKS.map((item) => {
            const Icon = item.icon;
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(
                    item.href.startsWith("/corridor") ? "/corridor" : item.href,
                  );

            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium transition-colors sm:px-3 ${
                  isActive
                    ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/80 dark:hover:text-white"
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
