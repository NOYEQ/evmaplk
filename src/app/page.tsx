import { MapExplorer } from "@/components/map/MapExplorer";
import { getAllVerifiedStations } from "@/lib/supabase/queries";

export const revalidate = 60;

export default async function HomePage() {
  let stations: Awaited<ReturnType<typeof getAllVerifiedStations>> = [];
  try {
    stations = await getAllVerifiedStations();
  } catch (error) {
    console.error("[HomePage] Failed to load stations:", error);
  }
  return <MapExplorer initialStations={stations} />;
}
