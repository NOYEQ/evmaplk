import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { verifyAdminSecret } from "@/lib/security";
import {
  listSubmissionsForAdmin,
  moderateSubmission,
} from "@/lib/supabase/queries";
import { adminModerateSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

function unauthorized() {
  return NextResponse.json(
    { error: "Unauthorized admin request." },
    {
      status: 401,
      headers: { "Cache-Control": "no-store" },
    },
  );
}

export async function GET(request: Request) {
  const secret = request.headers.get("x-admin-secret");
  if (!verifyAdminSecret(secret)) {
    return unauthorized();
  }

  try {
    const submissions = await listSubmissionsForAdmin();
    return NextResponse.json(
      { submissions },
      {
        status: 200,
        headers: { "Cache-Control": "no-store" },
      },
    );
  } catch (error) {
    console.error("[GET /api/admin/submissions]", error);
    return NextResponse.json(
      { error: "Failed to load submissions." },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    );
  }
}

export async function POST(request: Request) {
  const secret = request.headers.get("x-admin-secret");
  if (!verifyAdminSecret(secret)) {
    return unauthorized();
  }

  try {
    const rawBody = await request.json().catch(() => null);
    const parsed = adminModerateSchema.safeParse(rawBody);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid moderation request.",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400, headers: { "Cache-Control": "no-store" } },
      );
    }

    const result = await moderateSubmission(parsed.data);
    if (!result.ok) {
      return NextResponse.json(
        { error: result.error },
        { status: 400, headers: { "Cache-Control": "no-store" } },
      );
    }

    if (parsed.data.action === "approve") {
      revalidatePath("/");
      revalidatePath("/sitemap.xml");
    }

    return NextResponse.json(
      { ok: true, stationId: result.stationId ?? null },
      { status: 200, headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("[POST /api/admin/submissions]", error);
    return NextResponse.json(
      { error: "Failed to moderate submission." },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    );
  }
}
