import { NextResponse } from "next/server";
import { checkDatabaseHealth } from "@/lib/supabase/queries";

export const dynamic = "force-dynamic";

export async function GET() {
  const health = await checkDatabaseHealth();
  return NextResponse.json(
    {
      status: health.ok ? "ok" : "degraded",
      mode: health.mode,
      stationCount: health.stationCount ?? null,
      timestamp: new Date().toISOString(),
      ...(health.error ? { error: health.error } : {}),
    },
    {
      status: health.ok ? 200 : 503,
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate",
      },
    },
  );
}
