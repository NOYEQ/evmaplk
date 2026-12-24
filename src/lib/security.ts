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
    (process.env.NODE_ENV !== "production" ? "powerevlk-dev-only-secret" : "");

  if (!secret) {
    throw new Error("IP_HASH_SECRET must be set in production");
  }

  return crypto
    .createHmac("sha256", secret)
    .update(`${scope}:${value}`)
    .digest("hex");
}

/**
 * Lightweight same-origin check to block cross-site automated POSTs when
 * Cloudflare Turnstile is not yet configured.
 */
export function isAllowedRequestOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true; // Non-browser / same-origin requests without Origin header

  try {
    const originHost = new URL(origin).host.toLowerCase();
    const requestHost = (
      request.headers.get("x-forwarded-host") ||
      request.headers.get("host") ||
      ""
    )
      .split(",")[0]
      ?.trim()
      .toLowerCase();

    if (requestHost && originHost === requestHost) return true;

    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;
    if (siteUrl) {
      const siteHost = new URL(siteUrl).host.toLowerCase();
      if (originHost === siteHost || originHost.endsWith(`.${siteHost}`)) {
        return true;
      }
    }

    if (
      originHost.startsWith("localhost:") ||
      originHost === "localhost" ||
      originHost.endsWith(".vercel.app")
    ) {
      return true;
    }

    return false;
  } catch {
    return false;
  }
}

export async function verifyTurnstileToken(
  token: string,
  remoteIp: string,
): Promise<{ success: boolean; error?: string }> {
  const secretKey = process.env.TURNSTILE_SECRET_KEY;

  // If Cloudflare Turnstile keys are not configured yet, gracefully fall back
  // to built-in honeypot + same-origin + HMAC device/IP rate-limit protection.
  if (!secretKey) {
    return { success: true };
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
