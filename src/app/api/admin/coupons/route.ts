import { NextRequest, NextResponse } from "next/server";
import { getAuthUser, isAdminEmail } from "@/lib/auth";
import { getSupabase } from "@/lib/supabase";
import { isValidUuid, parsePositiveInt } from "@/lib/validation";

export async function GET(req: NextRequest) {
  const authUser = await getAuthUser(req);
  if (!authUser) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!isAdminEmail(authUser.email)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const supabase = getSupabase();
  const { data, error } = await supabase
    .from("coupons")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data ?? []);
}

export async function POST(req: NextRequest) {
  const authUser = await getAuthUser(req);
  if (!authUser) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!isAdminEmail(authUser.email)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  try {
    const body = await req.json();
    const code = typeof body.code === "string" ? body.code.trim().toUpperCase() : "";
    const discountPercent = Number.parseInt(String(body.discount_percent ?? ""), 10);
    const hasMaxUses =
      body.max_uses !== undefined && body.max_uses !== "" && body.max_uses !== null;
    const maxUses = hasMaxUses ? parsePositiveInt(String(body.max_uses)) : null;
    if (hasMaxUses && maxUses === null) {
      return NextResponse.json(
        { error: "max_uses must be a whole number of at least 1." },
        { status: 400 }
      );
    }

    let expiresAt: string | null = null;
    if (body.expires_at !== undefined && body.expires_at !== "" && body.expires_at !== null) {
      const parsedDate = Date.parse(String(body.expires_at));
      if (Number.isNaN(parsedDate)) {
        return NextResponse.json({ error: "Invalid expires_at date." }, { status: 400 });
      }
      expiresAt = new Date(parsedDate).toISOString();
    }

    if (!code || Number.isNaN(discountPercent) || discountPercent < 1 || discountPercent > 100) {
      return NextResponse.json(
        { error: "Valid coupon code and discount (1–100%) are required" },
        { status: 400 }
      );
    }

    const supabase = getSupabase();
    const { data, error } = await supabase
      .from("coupons")
      .insert([
        {
          code,
          discount_percent: discountPercent,
          active: true,
          max_uses: maxUses,
          expires_at: expiresAt,
        },
      ])
      .select("*")
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json(data, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const authUser = await getAuthUser(req);
  if (!authUser) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!isAdminEmail(authUser.email)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id || !isValidUuid(id)) {
    return NextResponse.json({ error: "Valid coupon id is required" }, { status: 400 });
  }

  const supabase = getSupabase();
  const { error } = await supabase.from("coupons").delete().eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ message: "Coupon deleted" });
}
