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
    const faqId = Number(id);
    if (!Number.isFinite(faqId)) {
      return NextResponse.json({ error: "Invalid FAQ id" }, { status: 400 });
    }

    const body = await req.json();
    const updates: Record<string, unknown> = {};
    if (body.category !== undefined) updates.category = String(body.category).trim();
    if (body.title !== undefined) updates.title = String(body.title).trim();
    if (body.content !== undefined) updates.content = String(body.content).trim();
    if (body.sort_order !== undefined && Number.isFinite(Number(body.sort_order))) {
      updates.sort_order = Number(body.sort_order);
    }

    const supabase = getSupabase();
    const { data, error } = await supabase
      .from("faqs")
      .update(updates)
      .eq("id", faqId)
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ faq: data });
  } catch (err) {
    console.error("PATCH /api/admin/faqs/[id] error:", err);
    return NextResponse.json({ error: "Failed to update FAQ" }, { status: 500 });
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
    const faqId = Number(id);
    if (!Number.isFinite(faqId)) {
      return NextResponse.json({ error: "Invalid FAQ id" }, { status: 400 });
    }

    const supabase = getSupabase();
    const { error } = await supabase.from("faqs").delete().eq("id", faqId);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ deleted: true });
  } catch (err) {
    console.error("DELETE /api/admin/faqs/[id] error:", err);
    return NextResponse.json({ error: "Failed to delete FAQ" }, { status: 500 });
  }
}
