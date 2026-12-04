import { cookies } from "next/headers";
import { NextRequest } from "next/server";
import { verifyAuthToken, AUTH_COOKIE_NAME, JwtPayload } from "./auth-core";
import { getSupabase } from "./supabase";

export * from "./auth-core";

async function validateTokenVersion(payload: JwtPayload | null): Promise<JwtPayload | null> {
  if (!payload) return null;
  if (typeof payload.tokenVersion !== "number") return null;

  try {
    const supabase = getSupabase();
    const { data, error } = await supabase
      .from("users")
      .select("token_version")
      .eq("id", payload.userId)
      .maybeSingle();

    if (error || !data) {
      return null;
    }

    const dbVersion = typeof data.token_version === "number" ? data.token_version : 0;
    return dbVersion === payload.tokenVersion ? payload : null;
  } catch {
    return null;
  }
}

export async function getAuthUser(req?: NextRequest): Promise<JwtPayload | null> {
  if (req) {
    const authHeader = req.headers.get("authorization");
    if (authHeader?.startsWith("Bearer ")) {
      const token = authHeader.slice(7).trim();
      const verified = verifyAuthToken(token);
      if (verified) return validateTokenVersion(verified);
    }
    const cookieToken = req.cookies.get(AUTH_COOKIE_NAME)?.value;
    if (cookieToken) {
      return validateTokenVersion(verifyAuthToken(cookieToken));
    }
    return null;
  }

  const cookieStore = await cookies();
  const cookieToken = cookieStore.get(AUTH_COOKIE_NAME)?.value;
  if (!cookieToken) return null;
  return validateTokenVersion(verifyAuthToken(cookieToken));
}
