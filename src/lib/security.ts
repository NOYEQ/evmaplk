import crypto from "node:crypto";

const TURNSTILE_VERIFY_URL =
  "https://challenges.cloudflare.com/turnstile/v0/siteverify";

export function getClientIp(request: Request): string {
  const cfIp = request.headers.get("cf-connecting-ip");
  if (cfIp) return cfIp.trim();

  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }

  const realIp = request.headers.get("x-real-ip");
  if (realIp) return realIp.trim();

  return "127.0.0.1";
}

export function hmacHash(value: string, scope: "ip" | "device"): string {
  const secret =
    process.env.IP_HASH_SECRET ||
    (process.env.NODE_ENV !== "production" ? "evmaplk-dev-only-secret" : "");

  if (!secret) {
    throw new Error("IP_HASH_SECRET must be set in production");
  }

  return crypto
    .createHmac("sha256", secret)
    .update(`${scope}:${value}`)
    .digest("hex");
}

export async function verifyTurnstileToken(
  token: string,
  remoteIp: string,
): Promise<{ success: boolean; error?: string }> {
  const secretKey = process.env.TURNSTILE_SECRET_KEY;

  if (!secretKey) {
    if (process.env.NODE_ENV !== "production") {
      return { success: true };
    }
    return {
      success: false,
      error: "Spam protection is not configured on the server.",
    };
  }

  if (!token) {
    return {
      success: false,
      error: "Please complete the verification check and try again.",
    };
  }

  try {
    const body = new URLSearchParams({
      secret: secretKey,
      response: token,
      remoteip: remoteIp,
    });

    const response = await fetch(TURNSTILE_VERIFY_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
      cache: "no-store",
    });

    if (!response.ok) {
      return {
        success: false,
        error: "Verification service temporarily unavailable.",
      };
    }

    const result = (await response.json()) as { success?: boolean };
    if (!result.success) {
      return {
        success: false,
        error: "Verification expired or failed. Please try again.",
      };
    }

    return { success: true };
  } catch {
    return {
      success: false,
      error: "Could not verify security challenge.",
    };
  }
}

export function verifyAdminSecret(provided: string | null | undefined): boolean {
  const configured = process.env.ADMIN_SECRET;
  if (!configured || !provided) return false;

  const a = Buffer.from(provided, "utf8");
  const b = Buffer.from(configured, "utf8");
  if (a.length !== b.length) return false;

  return crypto.timingSafeEqual(a, b);
}
