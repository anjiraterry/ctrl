import { NextRequest, NextResponse } from "next/server";
import { AUTH_COOKIE_NAME, getAuthUser } from "@/lib/auth";
import { getSupabase } from "@/lib/supabase";

export async function POST(req: NextRequest) {
  const authUser = await getAuthUser(req);
  if (authUser) {
    try {
      const supabase = getSupabase();
      const { data } = await supabase
        .from("users")
        .select("token_version")
        .eq("id", authUser.userId)
        .maybeSingle();
      const nextVersion =
        typeof (data as { token_version?: unknown } | null)?.token_version === "number"
          ? (data as { token_version: number }).token_version + 1
          : 1;
      await supabase
        .from("users")
        .update({ token_version: nextVersion })
        .eq("id", authUser.userId);
    } catch {
      // Still clear cookie even if DB revocation fails
    }
  }

  const response = NextResponse.json({ message: "Logged out" });
  response.cookies.set(AUTH_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return response;
}
