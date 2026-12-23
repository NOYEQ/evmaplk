"use client";

import { useEffect, useRef } from "react";
import maplibregl from "maplibre-gl";
import { SRI_LANKA_CENTER } from "@/lib/geo";

const OPENFREEMAP_STYLE = "https://tiles.openfreemap.org/styles/liberty";

interface LocationPickerMapProps {
  lat: number | null;
  lng: number | null;
  onChange: (coords: { lat: number; lng: number }) => void;
}

export function LocationPickerMap({
  lat,
  lng,
  onChange,
}: LocationPickerMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markerRef = useRef<maplibregl.Marker | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    if (!containerRef.current) return;

    let map: maplibregl.Map;
    try {
      map = new maplibregl.Map({
        container: containerRef.current,
        style: OPENFREEMAP_STYLE,
        center:
          lat != null && lng != null
            ? [lng, lat]
            : [SRI_LANKA_CENTER.lng, SRI_LANKA_CENTER.lat],
        zoom: lat != null && lng != null ? 13 : 7.2,
        attributionControl: { compact: true },
      });
    } catch {
      return;
    }

    mapRef.current = map;
    map.addControl(
      new maplibregl.NavigationControl({ showCompass: false }),
      "top-right",
    );

    const placePin = (nextLat: number, nextLng: number) => {
      const roundedLat = Number(nextLat.toFixed(6));
      const roundedLng = Number(nextLng.toFixed(6));
      if (!markerRef.current) {
        markerRef.current = new maplibregl.Marker({
          color: "#059669",
          draggable: true,
        })
          .setLngLat([roundedLng, roundedLat])
          .addTo(map);

        markerRef.current.on("dragend", () => {
          const pos = markerRef.current?.getLngLat();
          if (pos) {
            onChangeRef.current({
              lat: Number(pos.lat.toFixed(6)),
              lng: Number(pos.lng.toFixed(6)),
            });
          }
        });
      } else {
        markerRef.current.setLngLat([roundedLng, roundedLat]);
      }
      onChangeRef.current({ lat: roundedLat, lng: roundedLng });
    };

    if (lat != null && lng != null) {
      placePin(lat, lng);
    }

    map.on("click", (e) => {
      placePin(e.lngLat.lat, e.lngLat.lng);
    });

    return () => {
      markerRef.current?.remove();
      markerRef.current = null;
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!mapRef.current || lat == null || lng == null) return;
    if (!markerRef.current) {
      markerRef.current = new maplibregl.Marker({
        color: "#059669",
        draggable: true,
      })
        .setLngLat([lng, lat])
        .addTo(mapRef.current);

      markerRef.current.on("dragend", () => {
        const pos = markerRef.current?.getLngLat();
        if (pos) {
          onChangeRef.current({
            lat: Number(pos.lat.toFixed(6)),
            lng: Number(pos.lng.toFixed(6)),
          });
        }
      });
    } else {
      markerRef.current.setLngLat([lng, lat]);
    }
    mapRef.current.easeTo({ center: [lng, lat], zoom: Math.max(mapRef.current.getZoom(), 13) });
  }, [lat, lng]);

  return (
    <div
      ref={containerRef}
      className="h-64 w-full overflow-hidden rounded-xl border border-slate-300 bg-slate-100 dark:border-slate-700 dark:bg-slate-900"
      aria-label="Tap map to drop charging station pin"
    />
  );
}
