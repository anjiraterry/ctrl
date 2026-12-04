import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getAuthUser, isAdminEmail } from "@/lib/auth";
import { parsePrice } from "@/lib/price";
import { getSupabase } from "@/lib/supabase";
import { parsePositiveInt } from "@/lib/validation";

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
    const title = typeof body.title === "string" ? body.title.trim() : "";
    const price = body.price !== undefined ? String(body.price).trim() : "";
    const oldPrice = body.old_price ? String(body.old_price).trim() : null;
    const stock =
      body.stock !== undefined && body.stock !== "" && body.stock !== null
        ? Number.parseInt(String(body.stock), 10)
        : null;
    const img = typeof body.img === "string" ? body.img.trim() : null;
    const categoryId =
      body.category_id !== undefined && body.category_id !== "" && body.category_id !== null
        ? parsePositiveInt(String(body.category_id))
        : null;
    if (
      body.category_id !== undefined &&
      body.category_id !== "" &&
      body.category_id !== null &&
      categoryId === null
    ) {
      return NextResponse.json({ error: "Invalid category_id." }, { status: 400 });
    }
    const link =
      typeof body.link === "string" && body.link.trim()
        ? body.link.trim().toLowerCase().replace(/\s+/g, "-")
        : title.toLowerCase().replace(/[^a-z0-9]+/g, "-");

    if (!title || !price || parsePrice(price) <= 0) {
      return NextResponse.json(
        { error: "Title and a positive numeric price are required." },
        { status: 400 }
      );
    }
    if (stock !== null && (!Number.isFinite(stock) || stock < 0)) {
      return NextResponse.json({ error: "Stock cannot be negative." }, { status: 400 });
    }

    const basePayload = {
      id: crypto.randomUUID(),
      title,
      price,
      old_price: oldPrice,
      stock: Number.isFinite(stock) ? stock : null,
      img,
      category_id: Number.isFinite(categoryId) ? categoryId : null,
      link,
    };

    const rawPreorderPct =
      body.preorder_discount_percent !== undefined &&
      body.preorder_discount_percent !== "" &&
      body.preorder_discount_percent !== null
        ? Number.parseInt(String(body.preorder_discount_percent), 10)
        : 0;
    if (!Number.isFinite(rawPreorderPct) || rawPreorderPct < 0 || rawPreorderPct > 90) {
      return NextResponse.json(
        { error: "Preorder discount must be between 0 and 90%." },
        { status: 400 }
      );
    }

    const extendedPayload = {
      ...basePayload,
      cost_price: body.cost_price ? String(body.cost_price).trim() : null,
      subcategory:
        typeof body.subcategory === "string" && body.subcategory.trim()
          ? body.subcategory.trim().toLowerCase()
          : null,
      description: typeof body.description === "string" ? body.description.trim() : null,
      is_featured: Boolean(body.is_featured),
      is_trending: Boolean(body.is_trending),
      allow_preorder: Boolean(body.allow_preorder),
      preorder_discount_percent: rawPreorderPct,
      ...(Array.isArray(body.gallery)
        ? {
            gallery: body.gallery
              .map((u: unknown) => (typeof u === "string" ? u.trim() : ""))
              .filter(Boolean),
          }
        : {}),
      ...(Array.isArray(body.variants) ? { variants: body.variants } : {}),
    };

    const supabase = getSupabase();
    const { data, error } = await supabase
      .from("products")
      .insert([extendedPayload])
      .select("*")
      .single();

    if (error) {
      // Fallback if optional columns (is_featured, is_trending, description) are not migrated yet
      if (
        error.message?.includes("is_featured") ||
        error.message?.includes("is_trending") ||
        error.message?.includes("description")
      ) {
        const { data: fallbackData, error: fallbackError } = await supabase
          .from("products")
          .insert([basePayload])
          .select("*")
          .single();

        if (fallbackError) {
          return NextResponse.json({ error: fallbackError.message }, { status: 500 });
        }
        return NextResponse.json(
          {
            product: fallbackData,
            warning:
              "Product created, but featured/trending/description columns require running web/supabase_migration.sql.",
          },
          { status: 201 }
        );
      }
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ product: data }, { status: 201 });
  } catch (error) {
    console.error("POST admin product error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
