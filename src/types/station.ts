export type ConnectorType =
  | "CCS2"
  | "CHAdeMO"
  | "Type 2"
  | "GB/T"
  | "Wall Outlet (3.3kW)"
  | "E-Bike / 3-Wheeler";

export type StationStatus =
  | "working"
  | "queue"
  | "offline"
  | "blocked"
  | "unknown";

export type CurrentType = "AC" | "DC";

export interface StationConnector {
  id: string;
  type: ConnectorType;
  power_kw: number;
  port_count: number;
  current_type: CurrentType;
}

export interface StationMetadata {
  amenities?: string[];
  parkingNotes?: string;
  phone?: string;
  pricingNote?: string;
  operatorApp?: string;
  connectorSummaryRaw?: string;
  source?: string;
  sourceRef?: string;
}

export interface Station {
  id: string;
  slug: string;
  name: string;
  network: string;
  city: string;
  city_slug: string;
  corridors: string[];
  address: string;
  lat: number;
  lng: number;
  google_maps_url: string | null;
  is_24_hours: boolean;
  current_status: StationStatus;
  last_verified_at: string | null;
  metadata: StationMetadata;
  connectors: StationConnector[];
}

export interface CheckIn {
  id: string;
  station_id: string;
  status: StationStatus;
  note: string | null;
  created_at: string;
}

export interface StationSubmission {
  id: string;
  name: string;
  network: string;
  city: string;
  address: string;
  lat: number;
  lng: number;
  connector_summary: string;
  contact_phone: string | null;
  notes: string | null;
  review_status: "pending" | "approved" | "rejected";
  reviewed_at: string | null;
  created_at: string;
}

export const ALL_CONNECTOR_TYPES: ConnectorType[] = [
  "CCS2",
  "CHAdeMO",
  "Type 2",
  "GB/T",
  "Wall Outlet (3.3kW)",
  "E-Bike / 3-Wheeler",
];

export const CHECK_IN_STATUSES: Exclude<StationStatus, "unknown">[] = [
  "working",
  "queue",
  "offline",
  "blocked",
];
