import { NextRequest, NextResponse } from "next/server";
import { getAuthUser, isAdminEmail } from "@/lib/auth";
import { getSupabase } from "@/lib/supabase";
import { slugifyCategory } from "@/lib/categories";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const authUser = await getAuthUser(req);
  if (!authUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!isAdminEmail(authUser.email)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const { id } = await context.params;
    const categoryId = Number.parseInt(id, 10);
    if (Number.isNaN(categoryId)) {
      return NextResponse.json({ error: "Invalid category ID" }, { status: 400 });
    }

    const body = await req.json();
    const updates: Record<string, unknown> = {};

    if (typeof body.name === "string" && body.name.trim()) {
      const cleanName = body.name.trim().toLowerCase();
      updates.name = cleanName;
      if (typeof body.slug !== "string" || !body.slug.trim()) {
        updates.slug = slugifyCategory(cleanName);
      }
    }

    if (typeof body.slug === "string" && body.slug.trim()) {
      updates.slug = slugifyCategory(body.slug);
    }

    if (body.parent_id !== undefined) {
      if (body.parent_id === null || body.parent_id === "") {
        updates.parent_id = null;
      } else {
        const parsedParent = Number.parseInt(String(body.parent_id), 10);
        if (Number.isNaN(parsedParent)) {
          return NextResponse.json({ error: "Invalid parent_id" }, { status: 400 });
        }
        if (parsedParent === categoryId) {
          return NextResponse.json(
            { error: "A category cannot be its own parent" },
            { status: 400 }
          );
        }
        updates.parent_id = parsedParent;
      }
    }

    if (body.sort_order !== undefined && body.sort_order !== "") {
      const parsedOrder = Number.parseInt(String(body.sort_order), 10);
      if (!Number.isNaN(parsedOrder)) {
        updates.sort_order = parsedOrder;
      }
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json({ error: "No valid fields to update" }, { status: 400 });
    }

    const supabase = getSupabase();
    const { data, error } = await supabase
      .from("categories")
      .update(updates)
      .eq("id", categoryId)
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(data);
  } catch (error) {
    console.error("PATCH category error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const authUser = await getAuthUser(req);
  if (!authUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!isAdminEmail(authUser.email)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const { id } = await context.params;
    const categoryId = Number.parseInt(id, 10);
    if (Number.isNaN(categoryId)) {
      return NextResponse.json({ error: "Invalid category ID" }, { status: 400 });
    }

    const supabase = getSupabase();

    const { count: childCount } = await supabase
      .from("categories")
      .select("id", { count: "exact", head: true })
      .eq("parent_id", categoryId);

    if ((childCount ?? 0) > 0) {
      return NextResponse.json(
        { error: "Move or delete subcategories before deleting this category" },
        { status: 400 }
      );
    }

    const { count: productCount } = await supabase
      .from("products")
      .select("id", { count: "exact", head: true })
      .eq("category_id", categoryId);

    if ((productCount ?? 0) > 0) {
      return NextResponse.json(
        { error: "Reassign products before deleting this category" },
        { status: 400 }
      );
    }

    const { error } = await supabase.from("categories").delete().eq("id", categoryId);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ message: "Category deleted" });
  } catch (error) {
    console.error("DELETE category error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
