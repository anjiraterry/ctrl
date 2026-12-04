import { NextRequest, NextResponse } from "next/server";
import { getAuthUser } from "@/lib/auth";
import { getSupabase } from "@/lib/supabase";
import { parsePositiveInt } from "@/lib/validation";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const authUser = await getAuthUser(req);
  if (!authUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const cartItemId = parsePositiveInt(id);
    if (!cartItemId) {
      return NextResponse.json({ error: "Invalid cart item ID" }, { status: 400 });
    }
    const body = await req.json();
    const quantity = Number.parseInt(String(body.quantity ?? 1), 10);

    if (!Number.isFinite(quantity) || quantity < 1) {
      return NextResponse.json({ error: "Quantity must be at least 1" }, { status: 400 });
    }

    const supabase = getSupabase();
    const { data: existingCartItem, error: fetchError } = await supabase
      .from("cart")
      .select("id, product_id")
      .eq("id", cartItemId)
      .eq("user_id", authUser.userId)
      .maybeSingle();

    if (fetchError) {
      return NextResponse.json({ error: "Failed to load cart item" }, { status: 500 });
    }
    if (!existingCartItem) {
      return NextResponse.json({ error: "Cart item not found" }, { status: 404 });
    }

    const { data: product } = await supabase
      .from("products")
      .select("stock, is_active, allow_preorder")
      .eq("id", existingCartItem.product_id)
      .maybeSingle();

    if (!product || product.is_active === false) {
      return NextResponse.json({ error: "Product is no longer available" }, { status: 409 });
    }
    const isOutOfStock = typeof product.stock === "number" && product.stock <= 0;
    const isPreorder = isOutOfStock && Boolean(product.allow_preorder);
    if (isOutOfStock && !isPreorder) {
      return NextResponse.json({ error: "Product is currently out of stock" }, { status: 409 });
    }

    const cappedQty =
      !isPreorder && typeof product.stock === "number"
        ? Math.min(99, Math.min(quantity, product.stock))
        : Math.min(99, quantity);

    const { data, error } = await supabase
      .from("cart")
      .update({ quantity: cappedQty, updated_at: new Date().toISOString() })
      .eq("id", cartItemId)
      .eq("user_id", authUser.userId)
      .select("*")
      .maybeSingle();

    if (error) {
      return NextResponse.json({ error: "Failed to update cart item" }, { status: 500 });
    }

    if (!data) {
      return NextResponse.json({ error: "Cart item not found" }, { status: 404 });
    }

    return NextResponse.json(data);
  } catch (error) {
    console.error("PATCH cart item error:", error);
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

  try {
    const { id } = await context.params;
    const cartItemId = parsePositiveInt(id);
    if (!cartItemId) {
      return NextResponse.json({ error: "Invalid cart item ID" }, { status: 400 });
    }
    const supabase = getSupabase();

    const { data, error } = await supabase
      .from("cart")
      .delete()
      .eq("id", cartItemId)
      .eq("user_id", authUser.userId)
      .select("*")
      .maybeSingle();

    if (error) {
      return NextResponse.json({ error: "Failed to remove item" }, { status: 500 });
    }

    if (!data) {
      return NextResponse.json({ error: "Cart item not found" }, { status: 404 });
    }

    return NextResponse.json({ message: "Item removed successfully", item: data });
  } catch (error) {
    console.error("DELETE cart item error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
