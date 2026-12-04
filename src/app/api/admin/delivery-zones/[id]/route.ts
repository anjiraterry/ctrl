import { NextRequest, NextResponse } from "next/server";
import { getAuthUser, isAdminEmail } from "@/lib/auth";
import { getSupabase } from "@/lib/supabase";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authUser = await getAuthUser(req);
    if (!authUser || !isAdminEmail(authUser.email)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { id } = await params;
    const zoneId = Number(id);
    if (!Number.isFinite(zoneId)) {
      return NextResponse.json({ error: "Invalid zone id" }, { status: 400 });
    }

    const body = await req.json();
    const updates: Record<string, unknown> = {};
    if (["abuja_area", "state", "international"].includes(body.zone_type)) {
      updates.zone_type = body.zone_type;
    }
    if (body.name !== undefined) updates.name = String(body.name).trim();
    if (body.fee !== undefined && Number.isFinite(Number(body.fee))) {
      updates.fee = Math.round(Number(body.fee));
    }
    if (body.is_active !== undefined) updates.is_active = Boolean(body.is_active);

    const supabase = getSupabase();
    const { data, error } = await supabase
      .from("delivery_zones")
      .update(updates)
      .eq("id", zoneId)
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ zone: data });
  } catch (err) {
    console.error("PATCH /api/admin/delivery-zones/[id] error:", err);
    return NextResponse.json({ error: "Failed to update delivery zone" }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authUser = await getAuthUser(req);
    if (!authUser || !isAdminEmail(authUser.email)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { id } = await params;
    const zoneId = Number(id);
    if (!Number.isFinite(zoneId)) {
      return NextResponse.json({ error: "Invalid zone id" }, { status: 400 });
    }

    const supabase = getSupabase();
    const { error } = await supabase.from("delivery_zones").delete().eq("id", zoneId);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ deleted: true });
  } catch (err) {
    console.error("DELETE /api/admin/delivery-zones/[id] error:", err);
    return NextResponse.json({ error: "Failed to delete delivery zone" }, { status: 500 });
  }
}
