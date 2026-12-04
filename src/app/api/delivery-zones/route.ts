import { NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase";

export async function GET() {
  try {
    const supabase = getSupabase();
    const { data, error } = await supabase
      .from("delivery_zones")
      .select("*")
      .eq("is_active", true)
      .order("zone_type", { ascending: true })
      .order("name", { ascending: true });

    if (error) {
      return NextResponse.json({ error: "Failed to load delivery zones" }, { status: 500 });
    }

    return NextResponse.json({ zones: data ?? [] });
  } catch (err) {
    console.error("GET /api/delivery-zones error:", err);
    return NextResponse.json({ error: "Failed to load delivery zones" }, { status: 500 });
  }
}
