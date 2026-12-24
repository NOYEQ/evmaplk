"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { MapFilters } from "@/components/map/MapFilters";
import { StationListView } from "@/components/map/StationListView";
import { StationDrawer } from "@/components/station/StationDrawer";
import { withBasePath } from "@/lib/base-path";
import {
  DEFAULT_FILTERS,
  filterStations,
  type StationFilterState,
} from "@/lib/filters";
import { haversineDistanceKm } from "@/lib/geo";
import type { Station, StationStatus } from "@/types/station";

const EvMap = dynamic(
  () => import("@/components/map/EvMap").then((mod) => mod.EvMap),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center bg-slate-100 text-sm text-slate-500 dark:bg-slate-900 dark:text-slate-400">
        Loading Sri Lanka EV map...
      </div>
    ),
  },
);

const CACHE_KEY = "powerevlk_stations_cache_v1";

interface MapExplorerProps {
  initialStations: Station[];
}

export function MapExplorer({ initialStations }: MapExplorerProps) {
  const [stations, setStations] = useState<Station[]>(initialStations);
  const [filters, setFilters] = useState<StationFilterState>(DEFAULT_FILTERS);
  const [viewMode, setViewMode] = useState<"map" | "list">("map");
  const [selectedStationId, setSelectedStationId] = useState<string | null>(
    null,
  );
  const [userLocation, setUserLocation] = useState<{
    lat: number;
    lng: number;
  } | null>(null);
  const [locating, setLocating] = useState(false);
  const [locationNotice, setLocationNotice] = useState<string | null>(null);

  // Sync fresh stations from /api/stations & keep localStorage cache warm for offline use
  useEffect(() => {
    try {
      if (initialStations.length > 0) {
        window.localStorage.setItem(CACHE_KEY, JSON.stringify(initialStations));
      }
    } catch {
      // Ignore storage quota issues
    }

    fetch(withBasePath("/api/stations"))
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { stations?: Station[] } | null) => {
        if (data?.stations && data.stations.length > 0) {
          setStations(data.stations);
          try {
            window.localStorage.setItem(CACHE_KEY, JSON.stringify(data.stations));
          } catch {
            // Ignore storage quota issues
          }
        }
      })
      .catch(() => {
        // Offline fallback: restore from localStorage if initialStations were empty
        if (initialStations.length === 0) {
          try {
            const cached = window.localStorage.getItem(CACHE_KEY);
            if (cached) {
              setStations(JSON.parse(cached) as Station[]);
            }
          } catch {
            // Ignore parse errors
          }
        }
      });
  }, [initialStations]);

  const networks = useMemo(() => {
    return Array.from(new Set(stations.map((s) => s.network))).sort((a, b) =>
      a.localeCompare(b),
    );
  }, [stations]);

  const filteredStations = useMemo(
    () => filterStations(stations, filters),
    [stations, filters],
  );

  const stationsWithDistance = useMemo(() => {
    const items = filteredStations.map((station) => ({
      station,
      distanceKm: userLocation
        ? haversineDistanceKm(
            userLocation.lat,
            userLocation.lng,
            station.lat,
            station.lng,
          )
        : null,
    }));

    if (userLocation) {
      items.sort(
        (a, b) =>
          (a.distanceKm ?? Number.POSITIVE_INFINITY) -
          (b.distanceKm ?? Number.POSITIVE_INFINITY),
      );
    }

    return items;
  }, [filteredStations, userLocation]);

  const selectedStation = useMemo(
    () => stations.find((s) => s.id === selectedStationId) ?? null,
    [stations, selectedStationId],
  );

  const selectedDistanceKm = useMemo(() => {
    if (!selectedStation || !userLocation) return null;
    return haversineDistanceKm(
      userLocation.lat,
      userLocation.lng,
      selectedStation.lat,
      selectedStation.lng,
    );
  }, [selectedStation, userLocation]);

  const handleLocateMe = useCallback(() => {
    if (!("geolocation" in navigator)) {
      setLocationNotice("Geolocation is not supported in this browser.");
      return;
    }

    setLocating(true);
    setLocationNotice(null);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserLocation({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
        setLocating(false);
      },
      () => {
        setLocationNotice(
          "Could not access your location. Check browser location permissions.",
        );
        setLocating(false);
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 60_000 },
    );
  }, []);

  const handleStationUpdated = useCallback(
    (stationId: string, status: StationStatus, verifiedAt: string) => {
      setStations((prev) =>
        prev.map((s) =>
          s.id === stationId
            ? { ...s, current_status: status, last_verified_at: verifiedAt }
            : s,
        ),
      );
    },
    [],
  );

  return (
    <div className="flex h-[calc(100svh-3.5rem)] flex-col overflow-hidden">
      <h1 className="visually-hidden">
        PowerEVLK — Sri Lanka EV Charging Stations Map &amp; Live Reliability
      </h1>

      <MapFilters
        filters={filters}
        networks={networks}
        resultCount={filteredStations.length}
        totalCount={stations.length}
        viewMode={viewMode}
        locating={locating}
        onChange={setFilters}
        onViewModeChange={setViewMode}
        onLocateMe={handleLocateMe}
      />

      {locationNotice && (
        <div
          role="status"
          aria-live="polite"
          className="border-b border-amber-200 bg-amber-50 px-4 py-1.5 text-center text-xs font-medium text-amber-900 dark:border-amber-900 dark:bg-amber-950/60 dark:text-amber-200"
        >
          {locationNotice}
        </div>
      )}

      <div className="relative flex-1 overflow-hidden">
        {viewMode === "map" ? (
          <EvMap
            stations={filteredStations}
            selectedStationId={selectedStationId}
            userLocation={userLocation}
            onSelectStation={(s) => setSelectedStationId(s.id)}
            onSwitchToList={() => setViewMode("list")}
          />
        ) : (
          <div className="h-full overflow-y-auto bg-slate-50 dark:bg-slate-950">
            <StationListView
              stations={stationsWithDistance}
              onSelectStation={(s) => setSelectedStationId(s.id)}
            />
          </div>
        )}
      </div>

      <StationDrawer
        station={selectedStation}
        distanceKm={selectedDistanceKm}
        onClose={() => setSelectedStationId(null)}
        onStationUpdated={handleStationUpdated}
      />
    </div>
  );
}
