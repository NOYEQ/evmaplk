import { getStatusDisplay } from "@/lib/status";
import type { ConnectorType, Station } from "@/types/station";

export interface StationFilterState {
  search: string;
  connectors: ConnectorType[];
  dcFastOnly: boolean;
  only24Hours: boolean;
  workingNowOnly: boolean;
  network: string; // "all" or specific network name
}

export const DEFAULT_FILTERS: StationFilterState = {
  search: "",
  connectors: [],
  dcFastOnly: false,
  only24Hours: false,
  workingNowOnly: false,
  network: "all",
};

export function getMaxPowerKw(station: Station): number {
  if (!station.connectors.length) return 0;
  return Math.max(...station.connectors.map((c) => Number(c.power_kw) || 0));
}

export function hasDcFastConnector(station: Station): boolean {
  return station.connectors.some((c) => c.current_type === "DC");
}

export function filterStations(
  stations: Station[],
  filters: StationFilterState,
  now: Date = new Date(),
): Station[] {
  const query = filters.search.trim().toLowerCase();

  return stations.filter((station) => {
    if (query) {
      const searchable = [
        station.name,
        station.city,
        station.network,
        station.address,
        ...station.connectors.map((c) => c.type),
      ]
        .join(" ")
        .toLowerCase();
      if (!searchable.includes(query)) return false;
    }

    if (filters.network !== "all" && station.network !== filters.network) {
      return false;
    }

    if (filters.only24Hours && !station.is_24_hours) {
      return false;
    }

    if (filters.dcFastOnly && !hasDcFastConnector(station)) {
      return false;
    }

    if (filters.connectors.length > 0) {
      const stationTypes = new Set(station.connectors.map((c) => c.type));
      const matchesAny = filters.connectors.some((selected) =>
        stationTypes.has(selected),
      );
      if (!matchesAny) return false;
    }

    if (filters.workingNowOnly) {
      const display = getStatusDisplay(
        station.current_status,
        station.last_verified_at,
        now,
      );
      if (display.effectiveStatus !== "working") {
        return false;
      }
    }

    return true;
  });
}

export function countActiveFilters(filters: StationFilterState): number {
  let count = filters.connectors.length;
  if (filters.dcFastOnly) count += 1;
  if (filters.only24Hours) count += 1;
  if (filters.workingNowOnly) count += 1;
  if (filters.network !== "all") count += 1;
  return count;
}
