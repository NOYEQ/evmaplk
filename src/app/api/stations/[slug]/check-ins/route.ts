import { NextResponse } from "next/server";
import { getRecentCheckIns, getStationBySlug } from "@/lib/supabase/queries";

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> },
) {
  try {
    const { slug } = await context.params;
    const station = await getStationBySlug(slug);

    if (!station) {
      return NextResponse.json(
        { error: "Station not found." },
        { status: 404 },
      );
    }

    const checkIns = await getRecentCheckIns(station.id, 20);
    return NextResponse.json(
      {
        stationId: station.id,
        slug: station.slug,
        currentStatus: station.current_status,
        lastVerifiedAt: station.last_verified_at,
        checkIns,
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "public, s-maxage=15, stale-while-revalidate=60",
        },
      },
    );
  } catch (error) {
    console.error("[GET /api/stations/[slug]/check-ins]", error);
    return NextResponse.json(
      { error: "Unable to load recent check-ins." },
      { status: 500 },
    );
  }
}
