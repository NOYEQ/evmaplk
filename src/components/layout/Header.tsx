"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Compass, MapPin, PlusCircle } from "lucide-react";
import { withBasePath } from "@/lib/base-path";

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
          className="flex min-h-[40px] items-center gap-2.5 rounded-lg pr-2 font-bold tracking-tight text-slate-900 dark:text-white"
        >
          <span className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-xl bg-white p-0.5 shadow-xs ring-1 ring-slate-200/80 dark:ring-slate-700">
            <Image
              src={withBasePath("/icons/icon-192.png")}
              alt=""
              width={32}
              height={32}
              unoptimized
              priority
              className="h-8 w-8 object-contain"
            />
          </span>
          <span className="flex flex-col leading-none">
            <span className="text-base font-bold tracking-tight sm:text-lg">
              PowerEV<span className="text-emerald-600 dark:text-emerald-400">LK</span>
            </span>
            <span className="mt-0.5 text-[10px] font-medium tracking-wide text-slate-400 dark:text-slate-500">
              Powered by Noyeq
            </span>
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
