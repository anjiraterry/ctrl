import { NextRequest, NextResponse } from "next/server";
import { getAuthUser, isAdminEmail } from "@/lib/auth";
import { getSupabase } from "@/lib/supabase";

export async function GET(req: NextRequest) {
  try {
    const authUser = await getAuthUser(req);
    if (!authUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (!isAdminEmail(authUser.email)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const supabase = getSupabase();
    const { data, error } = await supabase
      .from("delivery_zones")
      .select("*")
      .order("zone_type", { ascending: true })
      .order("name", { ascending: true });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ zones: data ?? [] });
  } catch (err) {
    console.error("GET /api/admin/delivery-zones error:", err);
    return NextResponse.json({ error: "Failed to load delivery zones" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const authUser = await getAuthUser(req);
    if (!authUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (!isAdminEmail(authUser.email)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await req.json();
    const zone_type = ["abuja_area", "state", "international"].includes(body.zone_type)
      ? body.zone_type
      : "abuja_area";
    const name = String(body.name || "").trim();
    const fee = Number(body.fee);
    const is_active = body.is_active !== undefined ? Boolean(body.is_active) : true;

    if (!name || !Number.isFinite(fee) || fee < 0) {
      return NextResponse.json({ error: "Valid name and fee are required" }, { status: 400 });
    }

    const supabase = getSupabase();
    const { data, error } = await supabase
      .from("delivery_zones")
      .insert({ zone_type, name, fee: Math.round(fee), is_active })
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ zone: data }, { status: 201 });
  } catch (err) {
    console.error("POST /api/admin/delivery-zones error:", err);
    return NextResponse.json({ error: "Failed to create delivery zone" }, { status: 500 });
  }
}
