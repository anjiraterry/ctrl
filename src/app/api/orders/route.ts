import { NextRequest, NextResponse } from "next/server";
import { getAuthUser, signGuestOrderToken, verifyGuestOrderToken } from "@/lib/auth";
import { getDeliveryFee, getEffectiveProductPrice, isDeliveryZoneCompatible } from "@/lib/price";
import { checkDistributedRateLimit, getClientIp } from "@/lib/rateLimit";
import { getSupabase } from "@/lib/supabase";
import { isValidEmail, isValidPhone, isValidUuid, normalizePhone } from "@/lib/validation";

interface OrderLineInput {
  product_id: string;
  quantity: number;
  selected_variant: string | null;
}

export async function GET(req: NextRequest) {
  const authUser = await getAuthUser(req);
  const { searchParams } = new URL(req.url);
  const rawGuestTokens = searchParams.get("guestTokens") || "";
  const verifiedGuestOrderIds = rawGuestTokens
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean)
    .map((entry) => {
      const [id, token] = entry.split(":");
      return { id: id?.trim() || "", token: token?.trim() || "" };
    })
    .filter(
      ({ id, token }) =>
        /^[0-9a-f-]{36}$/i.test(id) && verifyGuestOrderToken(id, token)
    )
    .map(({ id }) => id);

  if (!authUser && verifiedGuestOrderIds.length === 0) {
    return NextResponse.json([]);
  }

  try {
    const supabase = getSupabase();
    let orderList: Array<Record<string, unknown>> = [];

    if (authUser) {
      const { data: userOrders, error } = await supabase
        .from("orders")
        .select("*")
        .eq("user_id", authUser.userId)
        .order("order_date", { ascending: false });

      if (error) {
        return NextResponse.json({ error: "Failed to fetch orders" }, { status: 500 });
      }
      orderList = (userOrders ?? []) as Array<Record<string, unknown>>;

      const existingIds = new Set(orderList.map((o) => String(o.order_id)));

      // Only link guest orders by email if the user's email is verified
      const { data: userRecord } = await supabase
        .from("users")
        .select("email_verified")
        .eq("id", authUser.userId)
        .maybeSingle();

      if (userRecord?.email_verified) {
        const { data: emailOrders } = await supabase
          .from("orders")
          .select("*")
          .is("user_id", null)
          .eq("customer_email", authUser.email.trim().toLowerCase())
          .order("order_date", { ascending: false });

        for (const o of (emailOrders ?? []) as Array<Record<string, unknown>>) {
          if (!existingIds.has(String(o.order_id))) {
            orderList.push(o);
            existingIds.add(String(o.order_id));
          }
        }
      }

      if (verifiedGuestOrderIds.length > 0) {
        const { data: localOrders } = await supabase
          .from("orders")
          .select("*")
          .is("user_id", null)
          .in("order_id", verifiedGuestOrderIds)
          .order("order_date", { ascending: false });

        for (const o of (localOrders ?? []) as Array<Record<string, unknown>>) {
          if (!existingIds.has(String(o.order_id))) {
            orderList.push(o);
            existingIds.add(String(o.order_id));
          }
        }
      }
    } else {
      const { data: guestOrders, error } = await supabase
        .from("orders")
        .select("*")
        .is("user_id", null)
        .in("order_id", verifiedGuestOrderIds)
        .order("order_date", { ascending: false });

      if (error) {
        return NextResponse.json({ error: "Failed to fetch orders" }, { status: 500 });
      }
      orderList = (guestOrders ?? []) as Array<Record<string, unknown>>;
    }

    if (orderList.length === 0) {
      return NextResponse.json([]);
    }

    orderList.sort(
      (a, b) =>
        new Date(String(b.order_date || 0)).getTime() -
        new Date(String(a.order_date || 0)).getTime()
    );

    const orderIds = orderList.map((o) => String(o.order_id));
    const { data: orderItems } = await supabase
      .from("order_items")
      .select("*")
      .in("order_id", orderIds);

    const productIds = Array.from(
      new Set((orderItems ?? []).map((item) => String(item.product_id).toLowerCase()))
    );

    const { data: products } = productIds.length
      ? await supabase
          .from("products")
          .select("id, title, price, img, category_id, is_active")
          .in("id", productIds)
      : { data: [] };

    const categoryIds = Array.from(
      new Set((products ?? []).map((p) => p.category_id).filter(Boolean))
    );
    const { data: categories } = categoryIds.length
      ? await supabase.from("categories").select("id, name").in("id", categoryIds)
      : { data: [] };
    const categoryMap = new Map((categories ?? []).map((c) => [c.id, c]));

    const productMap = new Map(
      (products ?? []).map((p) => [
        String(p.id).toLowerCase(),
        {
          ...p,
          category: p.category_id ? categoryMap.get(p.category_id) ?? null : null,
        },
      ])
    );
    const itemsByOrder = new Map<string, Array<Record<string, unknown>>>();

    for (const item of orderItems ?? []) {
      const list = itemsByOrder.get(item.order_id) ?? [];
      list.push({
        ...item,
        product: productMap.get(String(item.product_id).toLowerCase()) ?? null,
      });
      itemsByOrder.set(item.order_id, list);
    }

    const enriched = orderList.map((order) => ({
      ...order,
      order_items: itemsByOrder.get(String(order.order_id)) ?? [],
    }));

    return NextResponse.json(enriched);
  } catch (error) {
    console.error("GET orders error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const rl = await checkDistributedRateLimit(`orders:create:${ip}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many order requests. Please wait a moment and try again." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  const authUser = await getAuthUser(req);

  try {
    const body = await req.json();
    const customer = (body.customer ?? {}) as Record<string, unknown>;
    const customerName = typeof customer.name === "string" ? customer.name.trim() : "";
    const customerEmail =
      typeof customer.email === "string" ? customer.email.trim().toLowerCase() : "";
    const customerPhone = normalizePhone(customer.phone_number) || "";
    const deliveryAddress =
      typeof customer.address === "string" ? customer.address.trim() : "";
    const deliveryCity = typeof customer.city === "string" ? customer.city.trim() : "";
    const deliveryState = typeof customer.state === "string" ? customer.state.trim() : "";
    const deliveryCountry =
      typeof customer.country === "string" ? customer.country.trim() : "";

    if (
      !customerName ||
      customerName.length > 150 ||
      !customerEmail ||
      !isValidEmail(customerEmail) ||
      !isValidPhone(customerPhone) ||
      !deliveryAddress ||
      deliveryAddress.length > 300 ||
      !deliveryCity ||
      deliveryCity.length > 100 ||
      !deliveryCountry ||
      deliveryCountry.length > 100
    ) {
      return NextResponse.json(
        {
          error:
            "Please complete all required delivery details with a valid email and phone number.",
        },
        { status: 400 }
      );
    }

    const rawItems: unknown[] = Array.isArray(body.items)
      ? body.items
      : Array.isArray(body.products)
      ? body.products
      : [];

    if (rawItems.length > 50) {
      return NextResponse.json(
        { error: "Orders cannot exceed 50 line items." },
        { status: 400 }
      );
    }

    // Aggregate duplicate (product_id, selected_variant) entries while checking total stock per product_id
    const aggregatedMap = new Map<string, OrderLineInput>();
    for (const raw of rawItems) {
      const record = raw as Record<string, unknown>;
      const productId = String(record.product_id ?? record.productId ?? record.id ?? "").trim();
      if (!productId || !isValidUuid(productId)) {
        return NextResponse.json({ error: "Invalid product ID in order items." }, { status: 400 });
      }
      const rawQty = Number(record.quantity ?? 1);
      if (!Number.isInteger(rawQty) || rawQty < 1 || rawQty > 99) {
        return NextResponse.json(
          { error: "Item quantities must be whole numbers between 1 and 99." },
          { status: 400 }
        );
      }
      const selectedVariant =
        typeof record.selected_variant === "string" && record.selected_variant.trim()
          ? record.selected_variant.trim().slice(0, 100)
          : null;
      const key = `${productId}::${selectedVariant ?? ""}`;
      const prev = aggregatedMap.get(key);
      const combinedQty = (prev?.quantity ?? 0) + rawQty;
      if (combinedQty > 99) {
        return NextResponse.json(
          { error: "Total quantity for a single item cannot exceed 99." },
          { status: 400 }
        );
      }
      aggregatedMap.set(key, {
        product_id: productId,
        selected_variant: selectedVariant,
        quantity: combinedQty,
      });
    }

    const items: OrderLineInput[] = Array.from(aggregatedMap.values());

    if (items.length === 0) {
      return NextResponse.json({ error: "Order must include at least one item." }, { status: 400 });
    }

    const supabase = getSupabase();
    const productIds = Array.from(new Set(items.map((i) => i.product_id)));
    const { data: dbProducts, error: prodError } = await supabase
      .from("products")
      .select("id, price, title, stock, is_active, allow_preorder, preorder_discount_percent")
      .in("id", productIds)
      .neq("is_active", false);

    if (prodError || !dbProducts || dbProducts.length === 0) {
      return NextResponse.json({ error: "Unable to resolve order products." }, { status: 400 });
    }

    const productMap = new Map(
      dbProducts.map((p) => {
        const pricing = getEffectiveProductPrice(p);
        return [p.id, { ...p, unitPrice: pricing.unitPrice, isPreorder: pricing.isPreorder }];
      })
    );
    let computedTotal = 0;
    let hasPreorderItem = false;

    const qtyByProduct = new Map<string, number>();
    for (const item of items) {
      qtyByProduct.set(item.product_id, (qtyByProduct.get(item.product_id) ?? 0) + item.quantity);
    }

    for (const item of items) {
      const prod = productMap.get(item.product_id);
      if (!prod) {
        return NextResponse.json(
          { error: `Invalid product_id: ${item.product_id}` },
          { status: 400 }
        );
      }
      const totalRequestedForProduct = qtyByProduct.get(item.product_id) ?? item.quantity;
      if (typeof prod.stock === "number") {
        if (prod.stock <= 0) {
          if (!prod.allow_preorder) {
            return NextResponse.json(
              { error: `${prod.title || "Product"} is currently out of stock.` },
              { status: 409 }
            );
          }
          if (!authUser) {
            return NextResponse.json(
              {
                error: `Please sign in or create an account to preorder ${prod.title || "this item"}.`,
              },
              { status: 401 }
            );
          }
          hasPreorderItem = true;
        } else if (totalRequestedForProduct > prod.stock) {
          return NextResponse.json(
            {
              error: `Only ${prod.stock} unit(s) of ${prod.title || "this item"} available.`,
            },
            { status: 409 }
          );
        }
      }
      computedTotal += prod.unitPrice * item.quantity;
    }

    let appliedCouponCode: string | null = null;
    let discountAmount = 0;
    const rawCoupon = typeof body.couponCode === "string" ? body.couponCode.trim().toUpperCase() : "";
    if (rawCoupon) {
      const { data: coupon } = await supabase
        .from("coupons")
        .select("*")
        .eq("code", rawCoupon)
        .maybeSingle();

      if (!coupon) {
        return NextResponse.json({ error: `Coupon "${rawCoupon}" is not valid.` }, { status: 400 });
      }
      if (!coupon.active) {
        return NextResponse.json({ error: `Coupon "${rawCoupon}" is no longer active.` }, { status: 400 });
      }
      if (coupon.expires_at && new Date(coupon.expires_at) < new Date()) {
        return NextResponse.json({ error: `Coupon "${rawCoupon}" has expired.` }, { status: 400 });
      }
      if (typeof coupon.max_uses === "number" && coupon.used_count >= coupon.max_uses) {
        return NextResponse.json(
          { error: `Coupon "${rawCoupon}" has reached its usage limit.` },
          { status: 400 }
        );
      }

      appliedCouponCode = coupon.code;
      discountAmount = Math.round((computedTotal * coupon.discount_percent) / 100);
      computedTotal = Math.max(0, computedTotal - discountAmount);
    }

    let deliveryFee = getDeliveryFee(
      typeof customer.state === "string" ? customer.state : null,
      typeof customer.country === "string" ? customer.country : null,
      typeof customer.city === "string" ? customer.city : null
    );
    const zoneId = Number(body.deliveryZoneId);
    if (body.deliveryZoneId !== undefined && body.deliveryZoneId !== null && body.deliveryZoneId !== "") {
      if (!Number.isFinite(zoneId) || zoneId <= 0) {
        return NextResponse.json({ error: "Invalid delivery zone." }, { status: 400 });
      }
      const { data: zone } = await supabase
        .from("delivery_zones")
        .select("zone_type, fee, is_active")
        .eq("id", zoneId)
        .maybeSingle();
      if (!zone || !zone.is_active || typeof zone.fee !== "number") {
        return NextResponse.json(
          { error: "Selected delivery zone is invalid or unavailable." },
          { status: 400 }
        );
      }
      if (
        !isDeliveryZoneCompatible(zone.zone_type, {
          state: deliveryState,
          country: deliveryCountry,
          city: deliveryCity,
        })
      ) {
        return NextResponse.json(
          {
            error:
              "Selected delivery zone does not match your delivery city, state, or country.",
          },
          { status: 400 }
        );
      }
      deliveryFee = zone.fee;
    } else {
      const { data: activeZones } = await supabase
        .from("delivery_zones")
        .select("zone_type, fee")
        .eq("is_active", true);
      const compatibleZones = (activeZones ?? []).filter((z) =>
        isDeliveryZoneCompatible(z.zone_type, {
          state: deliveryState,
          country: deliveryCountry,
          city: deliveryCity,
        })
      );
      if (compatibleZones.length > 0) {
        return NextResponse.json(
          { error: "Please select a delivery zone for your location." },
          { status: 400 }
        );
      }
    }
    computedTotal += deliveryFee;

    if (computedTotal < 100) {
      return NextResponse.json(
        { error: "Order total must be at least ₦100 to proceed with checkout." },
        { status: 400 }
      );
    }

    const orderInsertPayload: Record<string, unknown> = {
      user_id: authUser?.userId ?? null,
      total_amount: computedTotal,
      payment_status: "Pending",
      order_date: new Date().toISOString(),
      customer_name: customerName,
      customer_email: customerEmail,
      customer_phone: customerPhone,
      delivery_address: deliveryAddress,
      delivery_city: deliveryCity,
      delivery_state: deliveryState || null,
      delivery_country: deliveryCountry,
      coupon_code: appliedCouponCode,
      discount_amount: discountAmount,
      delivery_fee: deliveryFee,
      is_preorder: hasPreorderItem,
      clear_cart_on_settle: Boolean(authUser && body.clearCartOnSuccess),
    };

    let { data: orderResult, error: orderError } = await supabase
      .from("orders")
      .insert([orderInsertPayload])
      .select("order_id, total_amount, payment_status, order_date")
      .single();

    // Graceful fallback if optional columns aren't migrated yet
    if (
      orderError?.message?.includes("delivery_fee") ||
      orderError?.message?.includes("is_preorder") ||
      orderError?.message?.includes("clear_cart_on_settle")
    ) {
      delete orderInsertPayload.delivery_fee;
      delete orderInsertPayload.is_preorder;
      delete orderInsertPayload.clear_cart_on_settle;
      const retry = await supabase
        .from("orders")
        .insert([orderInsertPayload])
        .select("order_id, total_amount, payment_status, order_date")
        .single();
      orderResult = retry.data;
      orderError = retry.error;
    }

    if (orderError || !orderResult) {
      console.error("Create order error:", orderError);
      return NextResponse.json({ error: "Failed to create order" }, { status: 500 });
    }

    const orderId = orderResult.order_id;
    const txRef = `${orderId}_${Date.now()}`;

    // Store server-generated tx_ref on the order (best-effort if column exists)
    await supabase
      .from("orders")
      .update({ tx_ref: txRef })
      .eq("order_id", orderId)
      .then(() => undefined, () => undefined);

    const orderItemsPayload = items.map((item) => ({
      order_id: orderId,
      product_id: item.product_id,
      quantity: item.quantity,
      unit_price: productMap.get(item.product_id)?.unitPrice ?? 0,
      is_preorder: Boolean(productMap.get(item.product_id)?.isPreorder),
      selected_variant: item.selected_variant,
    }));

    let { error: itemsError } = await supabase.from("order_items").insert(orderItemsPayload);

    if (
      itemsError?.message?.includes("unit_price") ||
      itemsError?.message?.includes("is_preorder")
    ) {
      const fallbackItems = items.map((item) => ({
        order_id: orderId,
        product_id: item.product_id,
        quantity: item.quantity,
      }));
      const retryItems = await supabase.from("order_items").insert(fallbackItems);
      itemsError = retryItems.error;
    }

    if (itemsError) {
      console.error("Create order_items error:", itemsError);
      // Roll back the orphaned order header
      await supabase.from("orders").delete().eq("order_id", orderId);
      return NextResponse.json({ error: "Failed to add items to order" }, { status: 500 });
    }

    return NextResponse.json(
      {
        orderId,
        txRef,
        guestToken: authUser ? undefined : signGuestOrderToken(orderId),
        totalAmount: orderResult.total_amount,
        paymentStatus: orderResult.payment_status,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST order error:", error);
    return NextResponse.json({ error: "Failed to create order" }, { status: 500 });
  }
}
