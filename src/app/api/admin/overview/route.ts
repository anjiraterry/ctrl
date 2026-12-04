import { NextRequest, NextResponse } from "next/server";
import { getAuthUser, isAdminEmail, USER_PUBLIC_COLUMNS } from "@/lib/auth";
import { parsePrice } from "@/lib/price";
import { getSupabase } from "@/lib/supabase";

export async function GET(req: NextRequest) {
  const authUser = await getAuthUser(req);
  if (!authUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!isAdminEmail(authUser.email)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const supabase = getSupabase();

    const [ordersRes, orderItemsRes, productsRes, usersRes, categoriesRes] = await Promise.all([
      supabase.from("orders").select("*").order("order_date", { ascending: false }),
      supabase.from("order_items").select("*"),
      supabase.from("products").select("*").order("title", { ascending: true }),
      supabase.from("users").select(USER_PUBLIC_COLUMNS).order("created_at", { ascending: false }),
      supabase.from("categories").select("*").order("id", { ascending: true }),
    ]);

    if (
      ordersRes.error ||
      orderItemsRes.error ||
      productsRes.error ||
      usersRes.error ||
      categoriesRes.error
    ) {
      return NextResponse.json({ error: "Failed to load admin overview" }, { status: 500 });
    }

    const orders = ordersRes.data ?? [];
    const orderItems = orderItemsRes.data ?? [];
    const products = productsRes.data ?? [];
    const users = usersRes.data ?? [];
    const categories = categoriesRes.data ?? [];

    const productMap = new Map(products.map((p) => [p.id, p]));
    const itemsByOrder = new Map<string, Array<Record<string, unknown>>>();

    for (const item of orderItems) {
      const list = itemsByOrder.get(item.order_id) ?? [];
      const prod = productMap.get(item.product_id);
      list.push({
        ...item,
        product: prod
          ? { id: prod.id, title: prod.title, price: prod.price, img: prod.img }
          : null,
      });
      itemsByOrder.set(item.order_id, list);
    }

    const enrichedOrders = orders.map((order) => ({
      ...order,
      order_items: itemsByOrder.get(order.order_id) ?? [],
    }));

    const paidOrderIds = new Set(
      orders.filter((o) => o.payment_status === "Paid").map((o) => o.order_id)
    );
    const totalRevenue = orders
      .filter((o) => o.payment_status === "Paid")
      .reduce((sum, o) => sum + Number(o.total_amount || 0), 0);

    const totalCost = orderItems
      .filter((item) => paidOrderIds.has(item.order_id))
      .reduce((sum, item) => {
        const prod = productMap.get(item.product_id);
        const unitCost = prod?.cost_price ? parsePrice(prod.cost_price) : 0;
        return sum + unitCost * (item.quantity || 1);
      }, 0);

    const netProfit = totalRevenue - totalCost;
    const inventoryCapital = products.reduce((sum, p) => {
      const unitCost = p.cost_price ? parsePrice(p.cost_price) : 0;
      const qty = typeof p.stock === "number" ? p.stock : 0;
      return sum + unitCost * qty;
    }, 0);
    const projectedRetailValue = products.reduce((sum, p) => {
      const unitPrice = parsePrice(p.price);
      const qty = typeof p.stock === "number" ? p.stock : 0;
      return sum + unitPrice * qty;
    }, 0);

    return NextResponse.json({
      orders: enrichedOrders,
      products,
      users,
      categories,
      insights: {
        totalRevenue,
        totalCost,
        netProfit,
        inventoryCapital,
        projectedRetailValue,
        totalOrders: orders.length,
        paidOrders: orders.filter((o) => o.payment_status === "Paid").length,
        pendingOrders: orders.filter((o) => o.payment_status !== "Paid").length,
        totalProducts: products.length,
        lowStockProducts: products.filter((p) => typeof p.stock === "number" && p.stock <= 3).length,
        totalUsers: users.length,
      },
    });
  } catch (error) {
    console.error("Admin overview error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
