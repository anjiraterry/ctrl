import { NextRequest, NextResponse } from "next/server";
import { PRODUCT_PUBLIC_COLUMNS } from "@/lib/auth";
import { getSupabase } from "@/lib/supabase";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const supabase = getSupabase();

    const isUuid =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);

    const query = supabase
      .from("products")
      .select(PRODUCT_PUBLIC_COLUMNS)
      .neq("is_active", false);
    const { data: product, error } = isUuid
      ? await query.eq("id", id).maybeSingle()
      : await query.eq("link", id).limit(1).maybeSingle();

    if (error) {
      return NextResponse.json({ error: "Error fetching product" }, { status: 500 });
    }

    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    let category = null;
    if (product.category_id) {
      const { data: cat } = await supabase
        .from("categories")
        .select("*")
        .eq("id", product.category_id)
        .maybeSingle();
      if (cat) {
        let parent = null;
        if (cat.parent_id) {
          const { data: parentCat } = await supabase
            .from("categories")
            .select("*")
            .eq("id", cat.parent_id)
            .maybeSingle();
          parent = parentCat ?? null;
        }
        category = { ...cat, parent };
      }
    }

    return NextResponse.json({ ...product, category });
  } catch (error) {
    console.error("GET product error:", error);
    return NextResponse.json({ error: "Error fetching product" }, { status: 500 });
  }
}
