"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import maplibregl from "maplibre-gl";
import { SRI_LANKA_CENTER } from "@/lib/geo";
import { getStatusDisplay } from "@/lib/status";
import type { Station } from "@/types/station";

const OPENFREEMAP_STYLE = "https://tiles.openfreemap.org/styles/liberty";

interface EvMapProps {
  stations: Station[];
  selectedStationId: string | null;
  userLocation: { lat: number; lng: number } | null;
  onSelectStation: (station: Station) => void;
  onSwitchToList: () => void;
}

export function EvMap({
  stations,
  selectedStationId,
  userLocation,
  onSelectStation,
  onSwitchToList,
}: EvMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const userMarkerRef = useRef<maplibregl.Marker | null>(null);
  const stationsRef = useRef<Station[]>(stations);
  const onSelectRef = useRef(onSelectStation);
  const [mapReady, setMapReady] = useState(false);
  const [mapError, setMapError] = useState<string | null>(null);

  stationsRef.current = stations;
  onSelectRef.current = onSelectStation;

  const geojson = useMemo<GeoJSON.FeatureCollection<GeoJSON.Point>>(() => {
    return {
      type: "FeatureCollection",
      features: stations.map((station) => {
        const display = getStatusDisplay(
          station.current_status,
          station.last_verified_at,
        );
        const maxKw = station.connectors.length
          ? Math.max(...station.connectors.map((c) => Number(c.power_kw) || 0))
          : 0;

        return {
          type: "Feature",
          geometry: {
            type: "Point",
            coordinates: [station.lng, station.lat],
          },
          properties: {
            id: station.id,
            name: station.name,
            pinColor: display.pinColor,
            maxKw: maxKw > 0 ? `${Math.round(maxKw)}` : "",
            isSelected: station.id === selectedStationId ? 1 : 0,
          },
        };
      }),
    };
  }, [stations, selectedStationId]);

  useEffect(() => {
    if (!containerRef.current) return;

    let map: maplibregl.Map;
    try {
      map = new maplibregl.Map({
        container: containerRef.current,
        style: OPENFREEMAP_STYLE,
        center: [SRI_LANKA_CENTER.lng, SRI_LANKA_CENTER.lat],
        zoom: SRI_LANKA_CENTER.zoom,
        minZoom: 6,
        maxZoom: 18,
        attributionControl: { compact: true },
      });
    } catch {
      setMapError("Interactive WebGL map is unavailable in this browser.");
      return;
    }

    mapRef.current = map;
    map.addControl(
      new maplibregl.NavigationControl({ showCompass: false }),
      "bottom-right",
    );

    map.on("load", () => {
      if (!map.getSource("stations")) {
        map.addSource("stations", {
          type: "geojson",
          data: { type: "FeatureCollection", features: [] },
          cluster: true,
          clusterMaxZoom: 11,
          clusterRadius: 42,
        });

        // Cluster bubbles
        map.addLayer({
          id: "station-clusters",
          type: "circle",
          source: "stations",
          filter: ["has", "point_count"],
          paint: {
            "circle-color": "#059669",
            "circle-radius": [
              "step",
              ["get", "point_count"],
              18,
              5,
              22,
              15,
              26,
            ],
            "circle-stroke-width": 2.5,
            "circle-stroke-color": "#ffffff",
          },
        });

        map.addLayer({
          id: "station-cluster-count",
          type: "symbol",
          source: "stations",
          filter: ["has", "point_count"],
          layout: {
            "text-field": "{point_count_abbreviated}",
            "text-size": 12,
            "text-font": ["Noto Sans Bold"],
          },
          paint: {
            "text-color": "#ffffff",
          },
        });

        // Individual station pins
        map.addLayer({
          id: "station-points",
          type: "circle",
          source: "stations",
          filter: ["!", ["has", "point_count"]],
          paint: {
            "circle-color": ["get", "pinColor"],
            "circle-radius": [
              "case",
              ["==", ["get", "isSelected"], 1],
              13,
              9.5,
            ],
            "circle-stroke-width": [
              "case",
              ["==", ["get", "isSelected"], 1],
              3.5,
              2.5,
            ],
            "circle-stroke-color": "#ffffff",
          },
        });

        // Click cluster to zoom in
        map.on("click", "station-clusters", async (e) => {
          const features = map.queryRenderedFeatures(e.point, {
            layers: ["station-clusters"],
          });
          const clusterId = features[0]?.properties?.cluster_id;
          const source = map.getSource("stations") as maplibregl.GeoJSONSource | undefined;
          if (!source || clusterId == null) return;
          try {
            const zoom = await source.getClusterExpansionZoom(clusterId);
            const coords = (features[0].geometry as GeoJSON.Point).coordinates as [
              number,
              number,
            ];
            map.easeTo({ center: coords, zoom });
          } catch {
            // Ignore cluster zoom race
          }
        });

        // Click individual station pin
        map.on("click", "station-points", (e) => {
          const id = e.features?.[0]?.properties?.id as string | undefined;
          if (!id) return;
          const matched = stationsRef.current.find((s) => s.id === id);
          if (matched) {
            onSelectRef.current(matched);
          }
        });

        for (const layerId of ["station-clusters", "station-points"]) {
          map.on("mouseenter", layerId, () => {
            map.getCanvas().style.cursor = "pointer";
          });
          map.on("mouseleave", layerId, () => {
            map.getCanvas().style.cursor = "";
          });
        }
      }

      setMapReady(true);
    });

    map.on("error", () => {
      // Only show fallback error if the map never even loaded its style
      if (!map.loaded()) {
        setMapError("Map tiles could not load (offline or blocked network).");
      }
    });

    return () => {
      userMarkerRef.current?.remove();
      userMarkerRef.current = null;
      map.remove();
      mapRef.current = null;
      setMapReady(false);
    };
  }, []);

  // Sync GeoJSON data whenever stations or selection change
  useEffect(() => {
    if (!mapReady || !mapRef.current) return;
    const source = mapRef.current.getSource("stations") as
      | maplibregl.GeoJSONSource
      | undefined;
    source?.setData(geojson);
  }, [geojson, mapReady]);

  // Smoothly fly to selected station
  useEffect(() => {
    if (!mapReady || !mapRef.current || !selectedStationId) return;
    const target = stations.find((s) => s.id === selectedStationId);
    if (!target) return;

    mapRef.current.easeTo({
      center: [target.lng, target.lat],
      zoom: Math.max(mapRef.current.getZoom(), 12.5),
      duration: 500,
    });
  }, [selectedStationId, stations, mapReady]);

  // Show user GPS marker & center
  useEffect(() => {
    if (!mapReady || !mapRef.current || !userLocation) return;

    if (!userMarkerRef.current) {
      const el = document.createElement("div");
      el.className =
        "h-4 w-4 rounded-full border-2 border-white bg-sky-500 shadow-md ring-4 ring-sky-500/25";
      userMarkerRef.current = new maplibregl.Marker({ element: el })
        .setLngLat([userLocation.lng, userLocation.lat])
        .addTo(mapRef.current);
    } else {
      userMarkerRef.current.setLngLat([userLocation.lng, userLocation.lat]);
    }

    mapRef.current.easeTo({
      center: [userLocation.lng, userLocation.lat],
      zoom: 11.5,
      duration: 600,
    });
  }, [userLocation, mapReady]);

  return (
    <div className="relative h-full w-full bg-slate-100 dark:bg-slate-900">
      <div
        ref={containerRef}
        className="h-full w-full"
        aria-label="Interactive Sri Lanka EV charging stations map"
      />

      {mapError && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-slate-100/95 p-6 text-center dark:bg-slate-950/95">
          <p className="max-w-sm text-sm font-medium text-slate-700 dark:text-slate-300">
            {mapError}
          </p>
          <button
            type="button"
            onClick={onSwitchToList}
            className="mt-4 min-h-[44px] rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            Open Offline Station List
          </button>
        </div>
      )}

      {/* Compact legend bottom-left */}
      <div
        aria-label="Pin status legend"
        className="pointer-events-none absolute bottom-3 left-3 z-10 hidden items-center gap-3 rounded-xl border border-slate-200/80 bg-white/90 px-3 py-1.5 text-xs font-medium text-slate-700 shadow-sm backdrop-blur-md sm:flex dark:border-slate-800 dark:bg-slate-950/90 dark:text-slate-300"
      >
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" />
          Working
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
          Queue
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-rose-600" />
          Offline / Blocked
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-slate-500" />
          Unverified (&gt;24h)
        </span>
      </div>
    </div>
  );
}
