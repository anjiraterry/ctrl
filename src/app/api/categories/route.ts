import { NextRequest, NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase";
import { Category } from "@/types";
import { getCategorySlug, getCategoryTree } from "@/lib/categories";

export async function GET(req: NextRequest) {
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
      return NextResponse.json({ error: "Failed to load categories" }, { status: 500 });
    }

    const categories = (data ?? []) as Category[];

    if (parentParam) {
      const parent = categories.find(
        (c) =>
          !c.parent_id &&
          (getCategorySlug(c) === parentParam || c.name.trim().toLowerCase() === parentParam)
      );

      if (!parent) {
        return NextResponse.json({ parent: null, categories: [] });
      }

      const subcategories = categories
        .filter((c) => c.parent_id === parent.id)
        .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0) || a.id - b.id);

      return NextResponse.json({ parent, categories: subcategories });
    }

    return NextResponse.json({
      categories,
      tree: getCategoryTree(categories),
    });
  } catch (error) {
    console.error("GET /api/categories error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
