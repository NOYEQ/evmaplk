"use client";

import { useId } from "react";
import {
  Clock,
  List,
  LocateFixed,
  Map as MapIcon,
  RotateCcw,
  Search,
  Zap,
} from "lucide-react";
import {
  countActiveFilters,
  DEFAULT_FILTERS,
  type StationFilterState,
} from "@/lib/filters";
import { ALL_CONNECTOR_TYPES, type ConnectorType } from "@/types/station";

interface MapFiltersProps {
  filters: StationFilterState;
  networks: string[];
  resultCount: number;
  totalCount: number;
  viewMode: "map" | "list";
  locating: boolean;
  onChange: (next: StationFilterState) => void;
  onViewModeChange: (mode: "map" | "list") => void;
  onLocateMe: () => void;
}

export function MapFilters({
  filters,
  networks,
  resultCount,
  totalCount,
  viewMode,
  locating,
  onChange,
  onViewModeChange,
  onLocateMe,
}: MapFiltersProps) {
  const searchId = useId();
  const networkId = useId();
  const activeFilterCount = countActiveFilters(filters);

  function toggleConnector(type: ConnectorType) {
    const exists = filters.connectors.includes(type);
    const connectors = exists
      ? filters.connectors.filter((c) => c !== type)
      : [...filters.connectors, type];
    onChange({ ...filters, connectors });
  }

  return (
    <section
      aria-label="Filter charging stations"
      className="border-b border-slate-200 bg-white/95 px-3 py-2.5 backdrop-blur-md sm:px-5 dark:border-slate-800 dark:bg-slate-950/95"
    >
      <div className="mx-auto max-w-7xl space-y-2.5">
        {/* Top Row: Search + Near Me + Map/List Toggle */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[200px] flex-1">
            <label htmlFor={searchId} className="visually-hidden">
              Search stations by city, name, or network
            </label>
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              id={searchId}
              type="search"
              value={filters.search}
              onChange={(e) => onChange({ ...filters, search: e.target.value })}
              placeholder="Search city, station, or network (e.g. Kandy, chargeNET)..."
              className="h-11 w-full rounded-xl border border-slate-300 bg-slate-50 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:focus:bg-slate-950"
            />
          </div>

          <button
            type="button"
            onClick={onLocateMe}
            disabled={locating}
            className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <LocateFixed
              className={`h-4 w-4 text-emerald-600 dark:text-emerald-400 ${
                locating ? "animate-pulse" : ""
              }`}
              aria-hidden="true"
            />
            <span className="hidden sm:inline">
              {locating ? "Locating..." : "Near Me"}
            </span>
          </button>

          <div
            role="group"
            aria-label="Display mode"
            className="inline-flex h-11 rounded-xl border border-slate-300 bg-slate-100 p-1 dark:border-slate-700 dark:bg-slate-900"
          >
            <button
              type="button"
              aria-pressed={viewMode === "map"}
              onClick={() => onViewModeChange("map")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors sm:text-sm ${
                viewMode === "map"
                  ? "bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white"
                  : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
              }`}
            >
              <MapIcon className="h-4 w-4" aria-hidden="true" />
              Map
            </button>
            <button
              type="button"
              aria-pressed={viewMode === "list"}
              onClick={() => onViewModeChange("list")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors sm:text-sm ${
                viewMode === "list"
                  ? "bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white"
                  : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
              }`}
            >
              <List className="h-4 w-4" aria-hidden="true" />
              List
            </button>
          </div>
        </div>

        {/* Bottom Row: Horizontal Filter Chips */}
        <div className="flex items-center gap-2 overflow-x-auto pb-0.5 no-scrollbar">
          {/* Quick Toggle Chips */}
          <button
            type="button"
            aria-pressed={filters.workingNowOnly}
            onClick={() =>
              onChange({ ...filters, workingNowOnly: !filters.workingNowOnly })
            }
            className={`inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition-colors ${
              filters.workingNowOnly
                ? "border-emerald-600 bg-emerald-600 text-white"
                : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                filters.workingNowOnly ? "bg-white" : "bg-emerald-500"
              }`}
              aria-hidden="true"
            />
            Working Now
          </button>

          <button
            type="button"
            aria-pressed={filters.dcFastOnly}
            onClick={() =>
              onChange({ ...filters, dcFastOnly: !filters.dcFastOnly })
            }
            className={`inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-full border px-3 text-xs font-semibold transition-colors ${
              filters.dcFastOnly
                ? "border-emerald-600 bg-emerald-600 text-white"
                : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            }`}
          >
            <Zap className="h-3.5 w-3.5" aria-hidden="true" />
            DC Fast
          </button>

          <button
            type="button"
            aria-pressed={filters.only24Hours}
            onClick={() =>
              onChange({ ...filters, only24Hours: !filters.only24Hours })
            }
            className={`inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-full border px-3 text-xs font-semibold transition-colors ${
              filters.only24Hours
                ? "border-emerald-600 bg-emerald-600 text-white"
                : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            }`}
          >
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            24/7
          </button>

          <span
            className="h-5 w-px shrink-0 bg-slate-200 dark:bg-slate-800"
            aria-hidden="true"
          />

          {/* Connector Chips */}
          {ALL_CONNECTOR_TYPES.map((type) => {
            const active = filters.connectors.includes(type);
            return (
              <button
                key={type}
                type="button"
                aria-pressed={active}
                onClick={() => toggleConnector(type)}
                className={`inline-flex min-h-[36px] shrink-0 items-center rounded-full border px-3 text-xs font-semibold transition-colors ${
                  active
                    ? "border-slate-900 bg-slate-900 text-white dark:border-white dark:bg-white dark:text-slate-950"
                    : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                }`}
              >
                {type}
              </button>
            );
          })}

          {/* Network Selector */}
          <div className="shrink-0">
            <label htmlFor={networkId} className="visually-hidden">
              Filter by charging network
            </label>
            <select
              id={networkId}
              value={filters.network}
              onChange={(e) =>
                onChange({ ...filters, network: e.target.value })
              }
              className="h-9 rounded-full border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              <option value="all">All Networks</option>
              {networks.map((net) => (
                <option key={net} value={net}>
                  {net}
                </option>
              ))}
            </select>
          </div>

          {activeFilterCount > 0 && (
            <button
              type="button"
              onClick={() =>
                onChange({ ...DEFAULT_FILTERS, search: filters.search })
              }
              className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-full px-2.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/50"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset ({activeFilterCount})
            </button>
          )}

          <span
            aria-live="polite"
            className="ml-auto shrink-0 pl-2 text-xs font-medium text-slate-500 dark:text-slate-400"
          >
            {resultCount} of {totalCount} stations
          </span>
        </div>
      </div>
    </section>
  );
}
