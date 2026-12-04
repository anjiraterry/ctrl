import crypto from "crypto";
import jwt from "jsonwebtoken";

export const AUTH_COOKIE_NAME = "pr3ssctrl_token";

export interface JwtPayload {
  userId: string;
  email: string;
  tokenVersion?: number;
}

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("Missing JWT_SECRET environment variable.");
  }
  return secret;
}

export function signAuthToken(payload: JwtPayload): string {
  return jwt.sign(payload, getJwtSecret(), { expiresIn: "24h" });
}

export function verifyAuthToken(token: string): JwtPayload | null {
  try {
    const decoded = jwt.verify(token, getJwtSecret());
    if (typeof decoded === "object" && decoded !== null && "userId" in decoded) {
      return decoded as JwtPayload;
    }
    return null;
  } catch {
    return null;
  }
}

export function isAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  const configured = (process.env.ADMIN_EMAILS || "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);

  if (configured.length === 0) {
    return false;
  }
  return configured.includes(email.toLowerCase());
}

export function hashOneTimeToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export function signGuestOrderToken(orderId: string): string {
  return crypto
    .createHmac("sha256", getJwtSecret())
    .update(`guest-order:${orderId}`)
    .digest("hex");
}

export function verifyGuestOrderToken(orderId: string, token: string): boolean {
  if (!orderId || !token) return false;
  try {
    const expected = signGuestOrderToken(orderId);
    const bufA = Buffer.from(token);
    const bufB = Buffer.from(expected);
    if (bufA.length !== bufB.length) return false;
    return crypto.timingSafeEqual(bufA, bufB);
  } catch {
    return false;
  }
}

export const USER_PUBLIC_COLUMNS =
  "id, username, email, phone_number, address, birthday, city, postal_code, country, state, gender, marketpref, email_verified, created_at";

export const PRODUCT_PUBLIC_COLUMNS =
  "id, title, old_price, price, stock, img, gallery, variants, category_id, subcategory, link, description, is_featured, is_trending, allow_preorder, preorder_discount_percent";
