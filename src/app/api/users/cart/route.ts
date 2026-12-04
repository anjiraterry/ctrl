import { NextRequest, NextResponse } from "next/server";
import { getAuthUser } from "@/lib/auth";
import { getEffectiveProductPrice } from "@/lib/price";
import { getSupabase } from "@/lib/supabase";
import { isValidUuid } from "@/lib/validation";

export async function GET(req: NextRequest) {
  const authUser = await getAuthUser(req);
  if (!authUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const supabase = getSupabase();
    const { data: cartRows, error } = await supabase
      .from("cart")
      .select("*")
      .eq("user_id", authUser.userId)
      .order("id", { ascending: true });

    if (error) {
      return NextResponse.json({ error: "Failed to fetch cart items" }, { status: 500 });
    }

    const items = cartRows ?? [];
    if (items.length === 0) {
      return NextResponse.json([]);
    }

    // Join live product price, title, image, and stock so stale snapshots never mislead users
    const productIds = Array.from(new Set(items.map((i) => i.product_id).filter(Boolean)));
    const { data: products } = productIds.length
      ? await supabase
          .from("products")
          .select("id, title, price, img, stock, allow_preorder, preorder_discount_percent")
          .in("id", productIds)
          .neq("is_active", false)
      : { data: [] };

    const productMap = new Map((products ?? []).map((p) => [p.id, p]));
    const enriched = items
      .filter((item) => productMap.has(item.product_id))
      .map((item) => {
        const prod = productMap.get(item.product_id)!;
        const pricing = getEffectiveProductPrice(prod);
        return {
          ...item,
          title: prod.title ?? item.title,
          price: pricing.isPreorder ? String(pricing.unitPrice) : (prod.price ?? item.price),
          img: prod.img ?? item.img,
          stock: prod.stock,
          allow_preorder: Boolean(prod.allow_preorder),
          preorder_discount_percent: prod.preorder_discount_percent ?? 0,
          is_preorder: pricing.isPreorder,
        };
      });

    return NextResponse.json(enriched);
  } catch (error) {
    console.error("GET cart error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const authUser = await getAuthUser(req);
  if (!authUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const productId = typeof body.product_id === "string" ? body.product_id.trim() : "";
    const selectedVariant =
      typeof body.selected_variant === "string" && body.selected_variant.trim()
        ? body.selected_variant.trim().slice(0, 100)
        : null;
    const rawQty = Number(body.quantity ?? 1);
    if (!Number.isInteger(rawQty) || rawQty < 1 || rawQty > 99) {
      return NextResponse.json({ error: "Quantity must be between 1 and 99" }, { status: 400 });
    }
    const quantity = rawQty;

    if (!productId || !isValidUuid(productId)) {
      return NextResponse.json({ error: "Valid product_id is required" }, { status: 400 });
    }

    const supabase = getSupabase();

    // Look up authoritative product details
    const { data: product, error: productError } = await supabase
      .from("products")
      .select("id, title, price, img, stock, allow_preorder, preorder_discount_percent")
      .eq("id", productId)
      .neq("is_active", false)
      .maybeSingle();

    if (productError || !product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    const isOutOfStock = typeof product.stock === "number" && product.stock <= 0;
    const isPreorder = isOutOfStock && Boolean(product.allow_preorder);
    if (isOutOfStock && !isPreorder) {
      return NextResponse.json({ error: "This product is currently out of stock." }, { status: 409 });
    }
    const pricing = getEffectiveProductPrice(product);
    const effectivePriceStr = pricing.isPreorder ? String(pricing.unitPrice) : (product.price ?? "0");

    // Check if item (with same variant) already exists in this user's cart
    let existingQuery = supabase
      .from("cart")
      .select("*")
      .eq("user_id", authUser.userId)
      .eq("product_id", productId);
    existingQuery = selectedVariant
      ? existingQuery.eq("selected_variant", selectedVariant)
      : existingQuery.is("selected_variant", null);
    const { data: existingItem } = await existingQuery.maybeSingle();

    if (existingItem) {
      const nextQty = existingItem.quantity + quantity;
      const cappedQty =
        !isPreorder && typeof product.stock === "number"
          ? Math.min(nextQty, product.stock)
          : Math.min(99, nextQty);

      const { data: updated, error: updateError } = await supabase
        .from("cart")
        .update({
          quantity: cappedQty,
          price: effectivePriceStr,
          title: product.title ?? existingItem.title,
          img: product.img ?? existingItem.img,
          updated_at: new Date().toISOString(),
        })
        .eq("id", existingItem.id)
        .eq("user_id", authUser.userId)
        .select("*")
        .single();

      if (updateError) {
        return NextResponse.json({ error: "Failed to update cart item" }, { status: 500 });
      }
      return NextResponse.json(updated, { status: 200 });
    }

    const initialQty =
      !isPreorder && typeof product.stock === "number"
        ? Math.min(quantity, product.stock)
        : Math.min(99, quantity);

    const { data: inserted, error: insertError } = await supabase
      .from("cart")
      .insert([
        {
          user_id: authUser.userId,
          product_id: product.id,
          title: product.title,
          description: body.description ?? null,
          price: effectivePriceStr,
          img: product.img ?? null,
          quantity: initialQty,
          selected_variant: selectedVariant,
        },
      ])
      .select("*")
      .single();

    if (insertError) {
      // Handle concurrent insert race on cart_user_product_variant_unique
      if (insertError.code === "23505") {
        let retryQuery = supabase
          .from("cart")
          .select("*")
          .eq("user_id", authUser.userId)
          .eq("product_id", productId);
        retryQuery = selectedVariant
          ? retryQuery.eq("selected_variant", selectedVariant)
          : retryQuery.is("selected_variant", null);
        const { data: racedItem } = await retryQuery.maybeSingle();
        if (racedItem) {
          const nextQty = racedItem.quantity + quantity;
          const cappedQty =
            !isPreorder && typeof product.stock === "number"
              ? Math.min(nextQty, product.stock)
              : Math.min(99, nextQty);
          const { data: updatedRace, error: raceUpdateErr } = await supabase
            .from("cart")
            .update({
              quantity: cappedQty,
              price: effectivePriceStr,
              title: product.title ?? racedItem.title,
              img: product.img ?? racedItem.img,
              updated_at: new Date().toISOString(),
            })
            .eq("id", racedItem.id)
            .eq("user_id", authUser.userId)
            .select("*")
            .single();
          if (!raceUpdateErr && updatedRace) {
            return NextResponse.json(updatedRace, { status: 200 });
          }
        }
      }
      console.error("Cart insert error:", insertError);
      return NextResponse.json({ error: "Failed to add to cart" }, { status: 500 });
    }

    return NextResponse.json(inserted, { status: 201 });
  } catch (error) {
    console.error("POST cart error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const authUser = await getAuthUser(req);
  if (!authUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const supabase = getSupabase();
    const { error } = await supabase
      .from("cart")
      .delete()
      .eq("user_id", authUser.userId);

    if (error) {
      return NextResponse.json({ error: "Failed to clear cart" }, { status: 500 });
    }

    return NextResponse.json({ message: "Cart cleared successfully." });
  } catch (error) {
    console.error("Clear cart error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
