import { NextResponse } from "next/server";
import {
  getClientIp,
  hmacHash,
  isAllowedRequestOrigin,
  verifyTurnstileToken,
} from "@/lib/security";
import { createSubmissionRecord } from "@/lib/supabase/queries";
import { submissionInputSchema } from "@/lib/validation";

export async function POST(request: Request) {
  try {
    if (!isAllowedRequestOrigin(request)) {
      return NextResponse.json(
        { error: "Request origin is not allowed." },
        { status: 403 },
      );
    }

    const rawBody = await request.json().catch(() => null);
    const parsed = submissionInputSchema.safeParse(rawBody);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Please review the highlighted fields.",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 },
      );
    }

    const clientIp = getClientIp(request);
    const turnstile = await verifyTurnstileToken(
      parsed.data.turnstileToken,
      clientIp,
    );

    if (!turnstile.success) {
      return NextResponse.json(
        { error: turnstile.error ?? "Security check failed." },
        { status: 403 },
      );
    }

    const ipHash = hmacHash(clientIp, "ip");
    const result = await createSubmissionRecord({
      name: parsed.data.name,
      network: parsed.data.network,
      city: parsed.data.city,
      address: parsed.data.address,
      lat: parsed.data.lat,
      lng: parsed.data.lng,
      connectorSummary: parsed.data.connectorSummary,
      contactPhone: parsed.data.contactPhone,
      notes: parsed.data.notes,
      ipHash,
    });

    if (!result.ok) {
      if (result.error === "RATE_LIMITED_DAILY") {
        return NextResponse.json(
          {
            error:
              "Daily submission limit reached from your connection. Please try again tomorrow.",
          },
          { status: 429 },
        );
      }
      return NextResponse.json(
        { error: "Could not submit the station right now. Please try again." },
        { status: 500 },
      );
    }

    return NextResponse.json(
      {
        ok: true,
        id: result.id,
        message: "Thank you! Your charging station has been queued for verification.",
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("[POST /api/submissions]", error);
    return NextResponse.json(
      { error: "Unexpected error while submitting station." },
      { status: 500 },
    );
  }
}
