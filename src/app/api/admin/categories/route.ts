import { NextRequest, NextResponse } from "next/server";
import { getAuthUser, isAdminEmail } from "@/lib/auth";
import { getSupabase } from "@/lib/supabase";
import { slugifyCategory } from "@/lib/categories";

export async function GET(req: NextRequest) {
  const authUser = await getAuthUser(req);
  if (!authUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!isAdminEmail(authUser.email)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const parentParam = searchParams.get("parent")?.trim().toLowerCase();

    const supabase = getSupabase();
    const { data, error } = await supabase
      .from("categories")
      .select("*")
      .order("sort_order", { ascending: true })
      .order("id", { ascending: true });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const rows = data ?? [];
    if (parentParam) {
      const parent = rows.find(
        (c: { id: number; name: string; slug?: string | null; parent_id?: number | null }) =>
          !c.parent_id &&
          ((c.slug && c.slug.toLowerCase() === parentParam) ||
            c.name.trim().toLowerCase() === parentParam)
      );
      if (!parent) return NextResponse.json([]);
      return NextResponse.json(
        rows.filter((c: { parent_id?: number | null }) => c.parent_id === parent.id)
      );
    }

    return NextResponse.json(rows);
  } catch (error) {
    console.error("GET categories error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const authUser = await getAuthUser(req);
  if (!authUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!isAdminEmail(authUser.email)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const name = typeof body.name === "string" ? body.name.trim().toLowerCase() : "";
    if (!name) {
      return NextResponse.json({ error: "Category name is required" }, { status: 400 });
    }

    const slug =
      typeof body.slug === "string" && body.slug.trim()
        ? slugifyCategory(body.slug)
        : slugifyCategory(name);
    const parentId =
      body.parent_id !== undefined && body.parent_id !== null && body.parent_id !== ""
        ? Number.parseInt(String(body.parent_id), 10)
        : null;
    const sortOrder =
      body.sort_order !== undefined && body.sort_order !== null && body.sort_order !== ""
        ? Number.parseInt(String(body.sort_order), 10)
        : 0;

    const supabase = getSupabase();
    const payload: Record<string, unknown> = {
      name,
      slug,
      sort_order: Number.isNaN(sortOrder) ? 0 : sortOrder,
    };
    if (parentId && !Number.isNaN(parentId)) {
      payload.parent_id = parentId;
    }

    const { data, error } = await supabase
      .from("categories")
      .insert([payload])
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(data, { status: 201 });
  } catch (error) {
    console.error("POST category error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
