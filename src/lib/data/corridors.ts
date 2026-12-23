export interface CorridorDefinition {
  slug: string;
  title: string;
  shortTitle: string;
  routeSummary: string;
  distanceKm: number;
  elevationNote: string;
  description: string;
}

export const CORRIDORS: CorridorDefinition[] = [
  {
    slug: "colombo-kandy",
    title: "Colombo to Kandy EV Charging Corridor",
    shortTitle: "Colombo – Kandy (A1)",
    routeSummary: "Colombo → Battaramulla → Kegalle → Peradeniya → Kandy",
    distanceKm: 116,
    elevationNote: "Steady climb through Kadugannawa (~500m elevation gain); plan a 15–20% battery buffer.",
    description:
      "Fast and AC charging stops along the A1 highway connecting Colombo and Kandy, including Kegalle mid-route backups before the Kadugannawa climb.",
  },
  {
    slug: "southern-expressway",
    title: "Southern Expressway (E01) EV Charging Corridor",
    shortTitle: "Southern Expressway (E01)",
    routeSummary: "Colombo → Welipenna Service Area → Galle → Matara",
    distanceKm: 152,
    elevationNote: "Flat high-speed highway (100 km/h); aerodynamic drag increases consumption vs city driving.",
    description:
      "Verified DC fast chargers along the E01 Southern Expressway including the Welipenna service arcade and interchange hubs in Galle and Matara.",
  },
  {
    slug: "colombo-galle",
    title: "Colombo to Galle Coastal (A2) EV Corridor",
    shortTitle: "Colombo – Galle (A2)",
    routeSummary: "Colombo → Panadura → Galle → Unawatuna → Matara",
    distanceKm: 126,
    elevationNote: "Flat coastal road with frequent town traffic; regenerative braking maximizes range.",
    description:
      "Public fast chargers and hospitality destination chargers along the scenic A2 Galle Road coastal stretch.",
  },
  {
    slug: "kandy-nuwara-eliya",
    title: "Kandy to Nuwara Eliya Hill-Country EV Corridor",
    shortTitle: "Kandy – Nuwara Eliya (A5)",
    routeSummary: "Kandy → Peradeniya → Ramboda → Nuwara Eliya",
    distanceKm: 77,
    elevationNote: "Steep ~1,400m ascent via Ramboda Pass. Charge to 80%+ in Kandy; downhill return recovers substantial regen.",
    description:
      "Hill-country charging points between Kandy and Nuwara Eliya, including Ramboda destination chargers and Gregory Lake fast charging.",
  },
  {
    slug: "colombo-negombo-airport",
    title: "Colombo – BIA Airport & Negombo Corridor",
    shortTitle: "Colombo – BIA / Negombo",
    routeSummary: "Colombo → Katunayake (BIA) → Negombo",
    distanceKm: 38,
    elevationNote: "Flat E03 Airport Expressway corridor; ideal for quick 15-minute top-ups during airport pickups.",
    description:
      "24/7 fast charging hubs serving Bandaranaike International Airport (CMB), Katunayake, and Negombo.",
  },
  {
    slug: "colombo-dambulla-anuradhapura",
    title: "Colombo – Kurunegala – Dambulla – Anuradhapura Corridor",
    shortTitle: "Cultural Triangle (E04/A9)",
    routeSummary: "Colombo → Kurunegala → Dambulla → Anuradhapura",
    distanceKm: 205,
    elevationNote: "Long dry-zone stretches with wider charger spacing north of Dambulla; always verify status before leaving Kurunegala.",
    description:
      "Cross-island charging route via the Central Expressway to Kurunegala, Dambulla, Sigiriya, and Anuradhapura.",
  },
];

export function getCorridorBySlug(slug: string): CorridorDefinition | undefined {
  return CORRIDORS.find((c) => c.slug === slug);
}
