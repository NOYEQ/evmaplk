import { z } from "zod";

export const SRI_LANKA_BOUNDS = {
  minLat: 5.5,
  maxLat: 10.2,
  minLng: 79.2,
  maxLng: 82.2,
} as const;

export const checkInInputSchema = z.object({
  stationId: z.string().uuid("Invalid station identifier"),
  status: z.enum(["working", "queue", "offline", "blocked"]),
  note: z
    .string()
    .trim()
    .max(280, "Note must be 280 characters or fewer")
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined)),
  turnstileToken: z.string().trim().optional().default(""),
  website: z.string().max(0).optional().default(""),
  deviceId: z
    .string()
    .trim()
    .min(8)
    .max(128)
    .optional(),
});

export type CheckInInput = z.infer<typeof checkInInputSchema>;

export const submissionInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, "Station name must be at least 3 characters")
    .max(120, "Station name must be 120 characters or fewer"),
  network: z
    .string()
    .trim()
    .min(2, "Network or host type is required")
    .max(80)
    .default("Hospitality / Private"),
  city: z
    .string()
    .trim()
    .min(2, "City is required")
    .max(80),
  address: z
    .string()
    .trim()
    .min(5, "Please provide a street address or landmark")
    .max(240),
  lat: z
    .number({ invalid_type_error: "Latitude must be a number" })
    .min(SRI_LANKA_BOUNDS.minLat, "Latitude must be within Sri Lanka (5.5 to 10.2)")
    .max(SRI_LANKA_BOUNDS.maxLat, "Latitude must be within Sri Lanka (5.5 to 10.2)"),
  lng: z
    .number({ invalid_type_error: "Longitude must be a number" })
    .min(SRI_LANKA_BOUNDS.minLng, "Longitude must be within Sri Lanka (79.2 to 82.2)")
    .max(SRI_LANKA_BOUNDS.maxLng, "Longitude must be within Sri Lanka (79.2 to 82.2)"),
  connectorSummary: z
    .string()
    .trim()
    .min(3, "Please describe the available connectors (e.g., 1x Type 2 7kW)")
    .max(240),
  contactPhone: z
    .string()
    .trim()
    .max(24, "Phone number is too long")
    .regex(/^[+0-9\s()-]*$/, "Phone number contains invalid characters")
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined)),
  notes: z
    .string()
    .trim()
    .max(500, "Notes must be 500 characters or fewer")
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined)),
  turnstileToken: z.string().trim().optional().default(""),
  website: z.string().max(0).optional().default(""),
});

export type SubmissionInput = z.infer<typeof submissionInputSchema>;

export const adminModerateSchema = z.object({
  submissionId: z.string().min(3),
  action: z.enum(["approve", "reject"]),
  slug: z
    .string()
    .trim()
    .regex(/^[a-z0-9-]+$/, "Slug must contain only lowercase letters, numbers, and hyphens")
    .min(3)
    .max(120)
    .optional(),
  corridors: z.array(z.string().trim().min(1)).optional().default([]),
  is24Hours: z.boolean().optional().default(false),
});

export type AdminModerateInput = z.infer<typeof adminModerateSchema>;
