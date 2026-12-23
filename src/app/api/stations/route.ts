import { NextResponse } from "next/server";
import { getAllVerifiedStations } from "@/lib/supabase/queries";

export async function GET() {
  try {
    const stations = await getAllVerifiedStations();
    return NextResponse.json(
      {
        stations,
        count: stations.length,
        generatedAt: new Date().toISOString(),
      },
      {
        status: 200,
        headers: {
          "Cache-Control":
            "public, s-maxage=60, stale-while-revalidate=300",
        },
      },
    );
  } catch (error) {
    console.error("[GET /api/stations]", error);
    return NextResponse.json(
      { error: "Unable to load charging stations right now." },
      { status: 500 },
    );
  }
}
