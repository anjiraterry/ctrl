import { NextRequest, NextResponse } from "next/server";
import { getAuthUser, isAdminEmail } from "@/lib/auth";
import { escapeHtml, getSiteUrl, sendEmail } from "@/lib/email";
import { parsePrice } from "@/lib/price";
import { getSupabase } from "@/lib/supabase";
import { isValidUuid, parsePositiveInt } from "@/lib/validation";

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
    if (!isValidUuid(id)) {
      return NextResponse.json({ error: "Invalid product ID" }, { status: 400 });
    }
    const body = await req.json();

    const baseUpdate: Record<string, unknown> = {};
    if (typeof body.title === "string") {
      const cleanTitle = body.title.trim();
      if (!cleanTitle) {
        return NextResponse.json({ error: "Product title cannot be empty." }, { status: 400 });
      }
      baseUpdate.title = cleanTitle;
    }
    if (body.price !== undefined) {
      const cleanPrice = String(body.price).trim();
      if (!cleanPrice || parsePrice(cleanPrice) <= 0) {
        return NextResponse.json(
          { error: "Product price must be a positive number." },
          { status: 400 }
        );
      }
      baseUpdate.price = cleanPrice;
    }
    if (body.old_price !== undefined) {
      baseUpdate.old_price = body.old_price ? String(body.old_price).trim() : null;
    }
    if (body.stock !== undefined) {
      if (body.stock === "" || body.stock === null) {
        baseUpdate.stock = null;
      } else {
        const parsedStock = Number.parseInt(String(body.stock), 10);
        if (!Number.isFinite(parsedStock) || parsedStock < 0) {
          return NextResponse.json({ error: "Stock cannot be negative." }, { status: 400 });
        }
        baseUpdate.stock = parsedStock;
      }
    }
    if (body.img !== undefined) baseUpdate.img = body.img ? String(body.img).trim() : null;
    if (body.category_id !== undefined) {
      if (body.category_id === "" || body.category_id === null) {
        baseUpdate.category_id = null;
      } else {
        const parsedCat = parsePositiveInt(String(body.category_id));
        if (!parsedCat) {
          return NextResponse.json({ error: "Invalid category_id." }, { status: 400 });
        }
        baseUpdate.category_id = parsedCat;
      }
    }
    if (typeof body.link === "string") baseUpdate.link = body.link.trim();

    const extendedUpdate: Record<string, unknown> = { ...baseUpdate };
    if (body.cost_price !== undefined) {
      extendedUpdate.cost_price = body.cost_price ? String(body.cost_price).trim() : null;
    }
    if (body.subcategory !== undefined) {
      extendedUpdate.subcategory =
        typeof body.subcategory === "string" && body.subcategory.trim()
          ? body.subcategory.trim().toLowerCase()
          : null;
    }
    if (body.description !== undefined) {
      extendedUpdate.description = body.description ? String(body.description).trim() : null;
    }
    if (typeof body.is_featured === "boolean") {
      extendedUpdate.is_featured = body.is_featured;
    }
    if (typeof body.is_trending === "boolean") {
      extendedUpdate.is_trending = body.is_trending;
    }
    if (typeof body.is_active === "boolean") {
      extendedUpdate.is_active = body.is_active;
    }
    if (typeof body.allow_preorder === "boolean") {
      extendedUpdate.allow_preorder = body.allow_preorder;
    }
    if (Array.isArray(body.gallery)) {
      extendedUpdate.gallery = body.gallery
        .map((u: unknown) => (typeof u === "string" ? u.trim() : ""))
        .filter(Boolean);
    }
    if (Array.isArray(body.variants)) {
      extendedUpdate.variants = body.variants;
    }
    if (body.preorder_discount_percent !== undefined) {
      const parsedPct =
        body.preorder_discount_percent === "" || body.preorder_discount_percent === null
          ? 0
          : Number.parseInt(String(body.preorder_discount_percent), 10);
      if (!Number.isFinite(parsedPct) || parsedPct < 0 || parsedPct > 90) {
        return NextResponse.json(
          { error: "Preorder discount must be between 0 and 90%." },
          { status: 400 }
        );
      }
      extendedUpdate.preorder_discount_percent = parsedPct;
    }

    const supabase = getSupabase();
    const { data: prevProduct } = await supabase
      .from("products")
      .select("stock, title")
      .eq("id", id)
      .maybeSingle();

    const { data, error } = await supabase
      .from("products")
      .update(extendedUpdate)
      .eq("id", id)
      .select("*")
      .maybeSingle();

    if (error) {
      if (
        (error.message?.includes("is_featured") ||
          error.message?.includes("is_trending") ||
          error.message?.includes("description")) &&
        Object.keys(baseUpdate).length > 0
      ) {
        const { data: fallbackData, error: fallbackError } = await supabase
          .from("products")
          .update(baseUpdate)
          .eq("id", id)
          .select("*")
          .maybeSingle();

        if (fallbackError) {
          return NextResponse.json({ error: fallbackError.message }, { status: 500 });
        }
        return NextResponse.json({
          product: fallbackData,
          warning:
            "Updated core fields, but featured/trending/description columns require running web/supabase_migration.sql.",
        });
      }
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    if (!data) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    // Trigger restock notifications if stock went from <= 0 to > 0
    if (
      prevProduct &&
      typeof prevProduct.stock === "number" &&
      prevProduct.stock <= 0 &&
      typeof data.stock === "number" &&
      data.stock > 0
    ) {
      const { data: watchers } = await supabase
        .from("restock_watches")
        .select("*")
        .eq("product_id", id)
        .eq("notified", false);

      if (watchers && watchers.length > 0) {
        const userWatchers = watchers.filter((w) => Boolean(w.user_id));
        if (userWatchers.length > 0) {
          await supabase.from("notifications").insert(
            userWatchers.map((w) => ({
              user_id: w.user_id,
              email: w.email,
              title: "Back in Stock!",
              message: `${data.title || prevProduct.title} is back in stock.`,
              link: `/product/${id}`,
            }))
          );
        }
        await supabase
          .from("restock_watches")
          .update({ notified: true })
          .eq("product_id", id)
          .eq("notified", false);

        const productTitle = data.title || prevProduct.title || "Item";
        const productUrl = `${getSiteUrl()}/product/${encodeURIComponent(id)}`;
        await Promise.allSettled(
          watchers
            .filter((w) => Boolean(w.email))
            .map((w) =>
              sendEmail({
                to: w.email,
                subject: `${productTitle} is Back in Stock — PR3SSCTRL`,
                html: `<p>Good news!</p>
                <p><strong>${escapeHtml(productTitle)}</strong> is back in stock at PR3SSCTRL.</p>
                <p><a href="${productUrl}">View Product</a></p>
                <p>— PR3SSCTRL</p>`,
              })
            )
        );
      }
    }

    return NextResponse.json({ product: data });
  } catch (error) {
    console.error("PATCH admin product error:", error);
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
    if (!isValidUuid(id)) {
      return NextResponse.json({ error: "Invalid product ID" }, { status: 400 });
    }
    const supabase = getSupabase();

    // Preserve historical order integrity: archive instead of deleting if product appears in order_items
    const { count: orderItemCount } = await supabase
      .from("order_items")
      .select("order_item_id", { count: "exact", head: true })
      .eq("product_id", id);

    if ((orderItemCount ?? 0) > 0) {
      const { data: archived, error: archiveError } = await supabase
        .from("products")
        .update({ stock: 0, is_active: false })
        .eq("id", id)
        .select("id")
        .maybeSingle();

      if (archiveError) {
        return NextResponse.json(
          {
            error:
              "Cannot delete a product with historical orders; mark it out of stock instead.",
          },
          { status: 409 }
        );
      }
      if (!archived) {
        return NextResponse.json({ error: "Product not found" }, { status: 404 });
      }
      return NextResponse.json({
        message: "Product archived (set to 0 stock) to preserve order history.",
        id: archived.id,
        archived: true,
      });
    }

    const { data, error } = await supabase
      .from("products")
      .delete()
      .eq("id", id)
      .select("id")
      .maybeSingle();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    if (!data) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    return NextResponse.json({ message: "Product deleted", id: data.id });
  } catch (error) {
    console.error("DELETE admin product error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
