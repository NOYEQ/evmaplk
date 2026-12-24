import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import {
  getClientIp,
  hmacHash,
  isAllowedRequestOrigin,
  verifyTurnstileToken,
} from "@/lib/security";
import { submitCheckInRecord } from "@/lib/supabase/queries";
import { checkInInputSchema } from "@/lib/validation";

export async function POST(request: Request) {
  try {
    if (!isAllowedRequestOrigin(request)) {
      return NextResponse.json(
        { error: "Request origin is not allowed." },
        { status: 403 },
      );
    }

    const rawBody = await request.json().catch(() => null);
    const parsed = checkInInputSchema.safeParse(rawBody);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Please check your status report fields.",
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
    const deviceHash = parsed.data.deviceId
      ? hmacHash(parsed.data.deviceId, "device")
      : undefined;

    const result = await submitCheckInRecord({
      stationId: parsed.data.stationId,
      status: parsed.data.status,
      note: parsed.data.note,
      ipHash,
      deviceHash,
    });

    if (!result.ok) {
      if (result.error === "STATION_NOT_FOUND") {
        return NextResponse.json(
          { error: "This charging station could not be found." },
          { status: 404 },
        );
      }
      if (
        result.error === "RATE_LIMITED_DEVICE" ||
        result.error === "RATE_LIMITED_IP"
      ) {
        return NextResponse.json(
          {
            error:
              "You already reported a status for this station recently. Please wait an hour before submitting another update.",
          },
          { status: 429 },
        );
      }
      return NextResponse.json(
        { error: "Could not save your status report. Please try again." },
        { status: 500 },
      );
    }

    revalidatePath(`/stations/${result.stationSlug}`);

    return NextResponse.json(
      {
        ok: true,
        checkInId: result.checkInId,
        stationSlug: result.stationSlug,
        status: result.status,
        verifiedAt: result.verifiedAt,
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("[POST /api/check-ins]", error);
    return NextResponse.json(
      { error: "Unexpected error while submitting check-in." },
      { status: 500 },
    );
  }
}
