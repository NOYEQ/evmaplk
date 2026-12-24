"use client";

import { useId, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { CheckCircle2, LocateFixed, MapPin, Send } from "lucide-react";
import { TurnstileWidget } from "@/components/security/TurnstileWidget";
import { withBasePath } from "@/lib/base-path";

const LocationPickerMap = dynamic(
  () =>
    import("@/components/submit/LocationPickerMap").then(
      (mod) => mod.LocationPickerMap,
    ),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-64 items-center justify-center rounded-xl border border-slate-200 bg-slate-100 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900">
        Loading map pin picker...
      </div>
    ),
  },
);

const CONNECTOR_PRESETS = [
  "1x CCS2 (50kW)",
  "1x CHAdeMO (50kW)",
  "1x Type 2 (7.4kW)",
  "1x GB/T (60kW)",
  "2x 13A Wall Outlet (3.3kW)",
  "E-Bike / 3-Wheeler Socket",
];

export function SubmitStationForm() {
  const baseId = useId();
  const [name, setName] = useState("");
  const [network, setNetwork] = useState("Hospitality / Private");
  const [city, setCity] = useState("");
  const [address, setAddress] = useState("");
  const [lat, setLat] = useState<string>("");
  const [lng, setLng] = useState<string>("");
  const [connectorSummary, setConnectorSummary] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [website, setWebsite] = useState("");
  const [turnstileToken, setTurnstileToken] = useState("");
  const [resetSignal, setResetSignal] = useState(0);

  const [locating, setLocating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  const parsedLat = lat.trim() ? Number(lat) : null;
  const parsedLng = lng.trim() ? Number(lng) : null;
  const validMapLat =
    parsedLat != null && Number.isFinite(parsedLat) ? parsedLat : null;
  const validMapLng =
    parsedLng != null && Number.isFinite(parsedLng) ? parsedLng : null;

  function appendConnectorPreset(preset: string) {
    setConnectorSummary((prev) =>
      prev.trim() ? `${prev.trim()}, ${preset}` : preset,
    );
  }

  function handleUseGps() {
    if (!("geolocation" in navigator)) {
      setError("Geolocation is not supported in your browser.");
      return;
    }
    setLocating(true);
    setError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLat(pos.coords.latitude.toFixed(6));
        setLng(pos.coords.longitude.toFixed(6));
        setLocating(false);
      },
      () => {
        setError("Could not read GPS location. Tap the map to place the pin instead.");
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 8000 },
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (validMapLat == null || validMapLng == null) {
      setError("Please tap the map or enter latitude & longitude coordinates.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch(withBasePath("/api/submissions"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          network,
          city,
          address,
          lat: validMapLat,
          lng: validMapLng,
          connectorSummary,
          contactPhone: contactPhone.trim() || undefined,
          notes: notes.trim() || undefined,
          website,
          turnstileToken,
        }),
      });

      const data = (await response.json()) as {
        ok?: boolean;
        id?: string;
        error?: string;
        details?: Record<string, string[]>;
      };

      if (!response.ok || !data.ok) {
        const firstFieldError = data.details
          ? Object.values(data.details).flat()[0]
          : null;
        setError(
          firstFieldError ||
            data.error ||
            "Could not submit station. Please check your inputs.",
        );
        setResetSignal((n) => n + 1);
        return;
      }

      setSubmittedId(data.id ?? "submitted");
    } catch {
      setError("Network error while submitting. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (submittedId) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-6 text-center dark:border-emerald-900 dark:bg-emerald-950/40"
      >
        <CheckCircle2
          className="mx-auto h-10 w-10 text-emerald-600 dark:text-emerald-400"
          aria-hidden="true"
        />
        <h2 className="mt-3 text-xl font-bold text-slate-900 dark:text-white">
          Station Submitted for Verification
        </h2>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
          Thank you for helping Sri Lanka&apos;s EV community! We&apos;ll verify
          the pin and connectors and publish it on PowerEVLK shortly.
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center rounded-xl bg-emerald-600 px-5 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            Back to Map
          </Link>
          <button
            type="button"
            onClick={() => {
              setSubmittedId(null);
              setName("");
              setAddress("");
              setConnectorSummary("");
              setNotes("");
            }}
            className="inline-flex min-h-[44px] items-center rounded-xl border border-slate-300 bg-white px-5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            Submit Another Station
          </button>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900/70"
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor={`${baseId}-name`}
            className="block text-sm font-semibold text-slate-800 dark:text-slate-200"
          >
            Station / Villa / Hotel Name *
          </label>
          <input
            id={`${baseId}-name`}
            type="text"
            required
            minLength={3}
            maxLength={120}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Ella Tea Garden Villa Charger"
            className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
          />
        </div>

        <div>
          <label
            htmlFor={`${baseId}-network`}
            className="block text-sm font-semibold text-slate-800 dark:text-slate-200"
          >
            Network / Host Type *
          </label>
          <input
            id={`${baseId}-network`}
            type="text"
            required
            maxLength={80}
            value={network}
            onChange={(e) => setNetwork(e.target.value)}
            placeholder="chargeNET, Volt Charge, LECO, Hospitality..."
            className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor={`${baseId}-city`}
            className="block text-sm font-semibold text-slate-800 dark:text-slate-200"
          >
            City / Town *
          </label>
          <input
            id={`${baseId}-city`}
            type="text"
            required
            maxLength={80}
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="e.g. Kandy, Galle, Ella"
            className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
          />
        </div>

        <div>
          <label
            htmlFor={`${baseId}-phone`}
            className="block text-sm font-semibold text-slate-800 dark:text-slate-200"
          >
            Host Contact Phone (optional)
          </label>
          <input
            id={`${baseId}-phone`}
            type="tel"
            autoComplete="tel"
            value={contactPhone}
            onChange={(e) => setContactPhone(e.target.value)}
            placeholder="+94 77 123 4567"
            className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
          />
        </div>
      </div>

      <div>
        <label
          htmlFor={`${baseId}-address`}
          className="block text-sm font-semibold text-slate-800 dark:text-slate-200"
        >
          Street Address or Landmark *
        </label>
        <input
          id={`${baseId}-address`}
          type="text"
          required
          minLength={5}
          maxLength={240}
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          placeholder="e.g. No. 42 Peradeniya Road, next to fuel station"
          className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
        />
      </div>

      {/* Location Picker */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="flex items-center gap-1.5 text-sm font-semibold text-slate-800 dark:text-slate-200">
            <MapPin className="h-4 w-4 text-emerald-600" aria-hidden="true" />
            Pin Exact Location on Map *
          </p>
          <button
            type="button"
            onClick={handleUseGps}
            disabled={locating}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
          >
            <LocateFixed className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
            {locating ? "Reading GPS..." : "Use My Current Location"}
          </button>
        </div>

        <p className="text-xs text-slate-500 dark:text-slate-400">
          Tap anywhere in Sri Lanka to drop the pin (you can drag the pin to
          fine-tune it), or type coordinates manually below.
        </p>

        <LocationPickerMap
          lat={validMapLat}
          lng={validMapLng}
          onChange={({ lat: nextLat, lng: nextLng }) => {
            setLat(String(nextLat));
            setLng(String(nextLng));
          }}
        />

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label
              htmlFor={`${baseId}-lat`}
              className="block text-xs font-medium text-slate-600 dark:text-slate-400"
            >
              Latitude (5.5 – 10.2)
            </label>
            <input
              id={`${baseId}-lat`}
              type="number"
              step="any"
              required
              min={5.5}
              max={10.2}
              value={lat}
              onChange={(e) => setLat(e.target.value)}
              placeholder="6.9271"
              className="mt-1 h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
          <div>
            <label
              htmlFor={`${baseId}-lng`}
              className="block text-xs font-medium text-slate-600 dark:text-slate-400"
            >
              Longitude (79.2 – 82.2)
            </label>
            <input
              id={`${baseId}-lng`}
              type="number"
              step="any"
              required
              min={79.2}
              max={82.2}
              value={lng}
              onChange={(e) => setLng(e.target.value)}
              placeholder="79.8612"
              className="mt-1 h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
        </div>
      </div>

      {/* Connectors */}
      <div>
        <label
          htmlFor={`${baseId}-connectors`}
          className="block text-sm font-semibold text-slate-800 dark:text-slate-200"
        >
          Connectors &amp; Power *
        </label>
        <p
          id={`${baseId}-connectors-hint`}
          className="mt-0.5 text-xs text-slate-500 dark:text-slate-400"
        >
          Tap quick presets or describe the chargers (e.g., 1x Type 2 7.4kW, 2x
          13A Wall Outlet).
        </p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {CONNECTOR_PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => appendConnectorPreset(preset)}
              className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-emerald-400 hover:text-emerald-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
            >
              + {preset}
            </button>
          ))}
        </div>
        <input
          id={`${baseId}-connectors`}
          type="text"
          required
          minLength={3}
          maxLength={240}
          aria-describedby={`${baseId}-connectors-hint`}
          value={connectorSummary}
          onChange={(e) => setConnectorSummary(e.target.value)}
          placeholder="e.g. 1x Type 2 (7.4kW), 2x 13A Wall Outlet (3.3kW)"
          className="mt-2 h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
        />
      </div>

      {/* Notes */}
      <div>
        <label
          htmlFor={`${baseId}-notes`}
          className="block text-sm font-semibold text-slate-800 dark:text-slate-200"
        >
          Access Hours, Parking &amp; Pricing Notes (optional)
        </label>
        <textarea
          id={`${baseId}-notes`}
          rows={3}
          maxLength={500}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="e.g. Open 24/7, free for restaurant guests, call guard at gate after 10pm"
          className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
        />
      </div>

      <TurnstileWidget onVerify={setTurnstileToken} resetSignal={resetSignal} />

      {/* Honeypot field to catch automated bots silently */}
      <input
        type="text"
        name="website"
        value={website}
        onChange={(e) => setWebsite(e.target.value)}
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        className="hidden"
      />

      {error && (
        <p
          role="alert"
          className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-700 dark:bg-rose-950/60 dark:text-rose-300"
        >
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-60"
      >
        <Send className="h-4 w-4" aria-hidden="true" />
        {submitting ? "Submitting Station..." : "Submit Station for Review"}
      </button>
    </form>
  );
}
