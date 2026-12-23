import { MapExplorer } from "@/components/map/MapExplorer";
import { getAllVerifiedStations } from "@/lib/supabase/queries";

export const revalidate = 60;

export default async function HomePage() {
  const stations = await getAllVerifiedStations();
  return <MapExplorer initialStations={stations} />;
}
