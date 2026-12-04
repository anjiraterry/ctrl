import { NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase";

const REQUIRED_ENV_KEYS = [
  "SUPABASE_URL",
  "SUPABASE_SERVICE_ROLE_KEY",
  "JWT_SECRET",
  "FLUTTERWAVE_SECRET_KEY",
  "FLUTTERWAVE_WEBHOOK_HASH",
  "ADMIN_EMAILS",
] as const;

export async function GET() {
  const missingEnv = REQUIRED_ENV_KEYS.filter((k) => !process.env[k]?.trim());
  let dbHealthy = false;

  try {
    const supabase = getSupabase();
    const { error } = await supabase.from("categories").select("id").limit(1);
    dbHealthy = !error;
  } catch {
    dbHealthy = false;
  }

  const healthy = dbHealthy && missingEnv.length === 0;
  return NextResponse.json(
    {
      status: healthy ? "ok" : "degraded",
      database: dbHealthy ? "connected" : "unreachable",
      envConfigured: missingEnv.length === 0,
    },
    { status: healthy ? 200 : 503 }
  );
}
