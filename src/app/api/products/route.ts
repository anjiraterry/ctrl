import { NextRequest, NextResponse } from "next/server";
import { PRODUCT_PUBLIC_COLUMNS } from "@/lib/auth";
import { getSupabase } from "@/lib/supabase";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const category = searchParams.get("category")?.trim().toLowerCase();
    const search = searchParams.get("search")?.trim().toLowerCase();

    const supabase = getSupabase();

    if (category && category !== "all" && category !== "new-arrival" && category !== "new arrival") {
      const { data: allCats, error: categoryError } = await supabase
        .from("categories")
        .select("*");

      if (categoryError) {
        return NextResponse.json({ error: "Error fetching categories" }, { status: 500 });
      }

      const categories = (allCats ?? []) as Array<{ id: number; name: string; slug?: string | null; parent_id?: number | null }>;
      const matched = categories.find(
        (c) =>
          c.slug?.toLowerCase() === category ||
          c.name.trim().toLowerCase() === category
      );

      if (!matched) {
        let subQuery = supabase
          .from("products")
          .select(PRODUCT_PUBLIC_COLUMNS)
          .neq("is_active", false)
          .ilike("subcategory", category);

        if (search) {
          subQuery = subQuery.ilike("title", `%${search}%`);
        }

        const { data: subData, error: subError } = await subQuery;
        if (subError) {
          return NextResponse.json({ error: "Error fetching products" }, { status: 500 });
        }
        return NextResponse.json(subData ?? []);
      }

      // Include child category IDs if this is a parent category
      const targetIds = [
        matched.id,
        ...categories.filter((c) => c.parent_id === matched.id).map((c) => c.id),
      ];

      let query = supabase
        .from("products")
        .select(PRODUCT_PUBLIC_COLUMNS)
        .neq("is_active", false)
        .in("category_id", targetIds);

      if (search) {
        query = query.ilike("title", `%${search}%`);
      }

      const { data, error } = await query;
      if (error) {
        return NextResponse.json({ error: "Error fetching products" }, { status: 500 });
      }
      return NextResponse.json(data ?? []);
    }

    let query = supabase
      .from("products")
      .select(PRODUCT_PUBLIC_COLUMNS)
      .neq("is_active", false);
    if (search) {
      query = query.ilike("title", `%${search}%`);
    }

    const { data, error } = await query;
    if (error) {
      return NextResponse.json({ error: "Error fetching products" }, { status: 500 });
    }

    return NextResponse.json(data ?? []);
  } catch (error) {
    console.error("GET products error:", error);
    return NextResponse.json({ error: "Error fetching products" }, { status: 500 });
  }
}
