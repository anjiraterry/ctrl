"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Pencil, Plus, Trash2, X } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { formatNaira, parsePrice } from "@/lib/price";
import { paginateItems } from "@/lib/pagination";
import { adminService } from "@/services/adminService";
import { Category, Order, Product, UserProfile } from "@/types";
import Pagination from "@/components/ui/Pagination";
import AdminFaqsTab from "@/components/sections/AdminFaqsTab";
import AdminDeliveryTab from "@/components/sections/AdminDeliveryTab";

interface AdminOverview {
  orders: Order[];
  products: Product[];
  users: UserProfile[];
  categories: Category[];
  insights: {
    totalRevenue: number;
    totalCost: number;
    netProfit: number;
    inventoryCapital: number;
    projectedRetailValue: number;
    totalOrders: number;
    paidOrders: number;
    pendingOrders: number;
    totalProducts: number;
    lowStockProducts: number;
    totalUsers: number;
  };
}

const TABS = ["Orders", "Inventory", "Earnings", "Coupons", "FAQs", "Delivery", "Users", "Transactions", "Insights"] as const;
type TabName = (typeof TABS)[number];

const DELIVERY_STATUSES = [
  "Pending",
  "Processing",
  "Shipped",
  "Delivered",
  "Cancelled",
] as const;

interface ProductFormState {
  id?: string;
  title: string;
  category_id: string;
  subcategory: string;
  price: string;
  old_price: string;
  cost_price: string;
  stock: string;
  img: string;
  galleryText: string;
  variantsText: string;
  description: string;
  is_featured: boolean;
  is_trending: boolean;
  allow_preorder: boolean;
  preorder_discount_percent: string;
  is_active: boolean;
}

const EMPTY_PRODUCT_FORM: ProductFormState = {
  title: "",
  category_id: "",
  subcategory: "",
  price: "",
  old_price: "",
  cost_price: "",
  stock: "10",
  img: "/img/pc2.png",
  galleryText: "",
  variantsText: "",
  description: "",
  is_featured: false,
  is_trending: false,
  allow_preorder: false,
  preorder_discount_percent: "0",
  is_active: true,
};

export default function DashboardPage() {
  const { user, authLoading, setIsAuthOpen, showToast } = useStore();
  const [selectedTab, setSelectedTab] = useState<TabName>("Orders");
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Inventory filters & modals
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [newCategoryName, setNewCategoryName] = useState("");
  const [newCategoryParentId, setNewCategoryParentId] = useState<string>("");
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [categoryForm, setCategoryForm] = useState<{
    id: number;
    name: string;
    slug: string;
    parent_id: string;
    sort_order: string;
  } | null>(null);
  const [savingCategory, setSavingCategory] = useState(false);
  const [coupons, setCoupons] = useState<
    Array<{
      id: string;
      code: string;
      discount_percent: number;
      active: boolean;
      max_uses: number | null;
      used_count: number;
      expires_at: string | null;
    }>
  >([]);
  const [couponCode, setCouponCode] = useState("");
  const [couponDiscount, setCouponDiscount] = useState("10");
  const [couponMaxUses, setCouponMaxUses] = useState("");
  const [savingCoupon, setSavingCoupon] = useState(false);
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [productForm, setProductForm] = useState<ProductFormState>(EMPTY_PRODUCT_FORM);
  const [savingProduct, setSavingProduct] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  // Order edits state keyed by order_id
  const [orderEdits, setOrderEdits] = useState<
    Record<string, { delivery_status: string; payment_status: string; tracking_number: string }>
  >({});
  const [savingOrderId, setSavingOrderId] = useState<string | null>(null);
  const [cleaningOrders, setCleaningOrders] = useState(false);
  const [ordersPage, setOrdersPage] = useState(1);
  const [inventoryPage, setInventoryPage] = useState(1);
  const [usersPage, setUsersPage] = useState(1);
  const [transactionsPage, setTransactionsPage] = useState(1);

  const loadOverview = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/overview", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to load dashboard");
      }
      const typed = data as AdminOverview;
      setOverview(typed);

      const initialEdits: Record<
        string,
        { delivery_status: string; payment_status: string; tracking_number: string }
      > = {};
      for (const o of typed.orders) {
        initialEdits[o.order_id] = {
          delivery_status: o.delivery_status || "Pending",
          payment_status: o.payment_status || "Pending",
          tracking_number: o.tracking_number || "",
        };
      }
      setOrderEdits(initialEdits);
      const couponsRes = await fetch("/api/admin/coupons", { cache: "no-store" });
      if (couponsRes.ok) {
        const cData = await couponsRes.json();
        if (Array.isArray(cData)) setCoupons(cData);
      }
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load dashboard");
    }
  }, []);

  useEffect(() => {
    if (authLoading || !user || !user.isAdmin) return;
    let cancelled = false;
    const init = async () => {
      if (!cancelled) {
        await loadOverview();
      }
    };
    void init();
    return () => {
      cancelled = true;
    };
  }, [user, authLoading, loadOverview]);

  const handleSaveOrder = async (orderId: string) => {
    const edit = orderEdits[orderId];
    if (!edit) return;
    const existingOrder = overview?.orders.find((o) => o.order_id === orderId);
    if (
      edit.payment_status === "Refunded" &&
      existingOrder?.payment_status !== "Refunded" &&
      !window.confirm(
        "Mark this order as Refunded? PR3SSCTRL does not automatically trigger a Flutterwave refund — confirm you have already refunded the customer in your Flutterwave dashboard."
      )
    ) {
      return;
    }
    setSavingOrderId(orderId);
    try {
      const res = await fetch(`/api/admin/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(edit),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Failed to update order", "error");
        return;
      }
      showToast("Order updated");
      await loadOverview();
    } catch {
      showToast("Network error updating order", "error");
    } finally {
      setSavingOrderId(null);
    }
  };

  const openCreateProduct = () => {
    setProductForm({
      ...EMPTY_PRODUCT_FORM,
      category_id: overview?.categories[0]?.id ? String(overview.categories[0].id) : "",
    });
    setProductModalOpen(true);
  };

  const openEditProduct = (product: Product) => {
    setProductForm({
      id: product.id,
      title: product.title,
      category_id: product.category_id ? String(product.category_id) : "",
      subcategory: product.subcategory || "",
      price: product.price || "",
      old_price: product.old_price || "",
      cost_price: product.cost_price || "",
      stock: product.stock !== null && product.stock !== undefined ? String(product.stock) : "",
      img: product.img || "",
      galleryText: Array.isArray(product.gallery) ? product.gallery.join("\n") : "",
      variantsText: Array.isArray(product.variants)
        ? product.variants
            .flatMap((v) =>
              typeof v === "string" ? [v] : Array.isArray(v?.options) ? v.options : []
            )
            .join(", ")
        : "",
      description: product.description || "",
      is_featured: Boolean(product.is_featured),
      is_trending: Boolean(product.is_trending),
      allow_preorder: Boolean(product.allow_preorder),
      preorder_discount_percent:
        product.preorder_discount_percent !== null &&
        product.preorder_discount_percent !== undefined
          ? String(product.preorder_discount_percent)
          : "0",
      is_active: product.is_active !== false,
    });
    setProductModalOpen(true);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!productForm.title.trim() || !productForm.price.trim()) {
      showToast("Title and price are required", "error");
      return;
    }

    setSavingProduct(true);
    try {
      const isEdit = Boolean(productForm.id);
      const url = isEdit ? `/api/admin/products/${productForm.id}` : "/api/admin/products";
      const method = isEdit ? "PATCH" : "POST";

      const payload = {
        ...productForm,
        gallery: productForm.galleryText
          .split(/[\n,]+/)
          .map((s) => s.trim())
          .filter(Boolean),
        variants: productForm.variantsText
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
      };

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Failed to save product", "error");
        return;
      }

      showToast(data.warning || (isEdit ? "Product updated" : "Product created"));
      setProductModalOpen(false);
      await loadOverview();
    } catch {
      showToast("Error saving product", "error");
    } finally {
      setSavingProduct(false);
    }
  };

  const handleToggleProductFlag = async (
    product: Product,
    field: "is_featured" | "is_trending"
  ) => {
    try {
      const res = await fetch(`/api/admin/products/${product.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [field]: !product[field] }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Failed to update flag", "error");
        return;
      }
      if (data.warning) {
        showToast(data.warning, "error");
      } else {
        showToast("Product updated");
      }
      await loadOverview();
    } catch {
      showToast("Error updating product", "error");
    }
  };

  const handleDeleteProduct = async (product: Product) => {
    if (!window.confirm(`Delete "${product.title}"? This cannot be undone.`)) {
      return;
    }
    try {
      const res = await fetch(`/api/admin/products/${product.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Failed to delete product", "error");
        return;
      }
      showToast(data.message || "Product deleted");
      await loadOverview();
    } catch {
      showToast("Error deleting product", "error");
    }
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCategoryName.trim()) return;
    try {
      const res = await fetch("/api/admin/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newCategoryName.trim(),
          parent_id: newCategoryParentId ? Number(newCategoryParentId) : null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Failed to create category", "error");
        return;
      }
      setNewCategoryName("");
      setNewCategoryParentId("");
      showToast(`Category "${data.name}" added`);
      await loadOverview();
    } catch {
      showToast("Error creating category", "error");
    }
  };

  const openEditCategory = (cat: Category) => {
    setCategoryForm({
      id: cat.id,
      name: cat.name,
      slug: cat.slug || "",
      parent_id: cat.parent_id ? String(cat.parent_id) : "",
      sort_order: String(cat.sort_order ?? 0),
    });
    setCategoryModalOpen(true);
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!categoryForm || !categoryForm.name.trim()) return;
    setSavingCategory(true);
    try {
      const res = await fetch(`/api/admin/categories/${categoryForm.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: categoryForm.name.trim(),
          slug: categoryForm.slug.trim() || undefined,
          parent_id: categoryForm.parent_id ? Number(categoryForm.parent_id) : null,
          sort_order: categoryForm.sort_order ? Number(categoryForm.sort_order) : 0,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Failed to update category", "error");
        return;
      }
      showToast(`Updated category "${data.name}"`);
      setCategoryModalOpen(false);
      setCategoryForm(null);
      await loadOverview();
    } catch {
      showToast("Error updating category", "error");
    } finally {
      setSavingCategory(false);
    }
  };

  const handleDeleteCategory = async (cat: Category) => {
    if (!window.confirm(`Delete "${cat.name}"?`)) return;
    try {
      const res = await fetch(`/api/admin/categories/${cat.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Failed to delete category", "error");
        return;
      }
      showToast(`Deleted "${cat.name}"`);
      if (categoryFilter === String(cat.id)) {
        setCategoryFilter("all");
      }
      await loadOverview();
    } catch {
      showToast("Error deleting category", "error");
    }
  };

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponCode.trim()) return;
    setSavingCoupon(true);
    try {
      const res = await fetch("/api/admin/coupons", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: couponCode.trim().toUpperCase(),
          discount_percent: Number(couponDiscount),
          max_uses: couponMaxUses ? Number(couponMaxUses) : null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Failed to create coupon", "error");
        return;
      }
      setCouponCode("");
      setCouponDiscount("10");
      setCouponMaxUses("");
      showToast(`Coupon ${data.code} created`);
      await loadOverview();
    } catch {
      showToast("Error creating coupon", "error");
    } finally {
      setSavingCoupon(false);
    }
  };

  const handleDeleteCoupon = async (id: string, code: string) => {
    if (!window.confirm(`Delete coupon ${code}?`)) return;
    try {
      const res = await fetch(`/api/admin/coupons?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        showToast(`Deleted coupon ${code}`);
        await loadOverview();
      }
    } catch {
      showToast("Error deleting coupon", "error");
    }
  };

  if (authLoading || (user?.isAdmin && !overview && !error)) {
    return (
      <div className="w-full max-w-[1600px] mx-auto min-h-[calc(100svh-76px)] sm:min-h-[calc(100svh-90px)] px-4 sm:px-6 lg:px-10 py-16 text-sm text-neutral-500">
        Loading dashboard...
      </div>
    );
  }

  if (!user || !user.isAdmin) {
    return (
      <div className="w-full max-w-[1600px] mx-auto min-h-[calc(100svh-76px)] sm:min-h-[calc(100svh-90px)] px-4 sm:px-6 lg:px-10 py-20 flex flex-col items-center justify-center text-center space-y-4">
        <h1 className="font-retro text-2xl">403 — Access Restricted</h1>
        <p className="text-sm text-neutral-600">
          {!user
            ? "Please sign in with an admin account to access this page."
            : "You do not have permission to view this page."}
        </p>
        {!user && (
          <button
            type="button"
            onClick={() => setIsAuthOpen(true)}
            className="px-6 py-2.5 bg-[#0066FF] hover:bg-[#0052CC] text-white font-semibold text-sm cursor-pointer"
          >
            LOGIN
          </button>
        )}
      </div>
    );
  }

  if (error || !overview) {
    return (
      <div className="w-full max-w-[1600px] mx-auto min-h-[calc(100svh-76px)] sm:min-h-[calc(100svh-90px)] px-4 sm:px-6 lg:px-10 py-20 flex flex-col items-center justify-center text-center space-y-3">
        <h1 className="font-retro text-2xl">Admin Dashboard</h1>
        <p className="text-sm text-red-600">{error || "Unable to load admin data."}</p>
      </div>
    );
  }

  const userMap = new Map(overview.users.map((u) => [u.id, u]));
  const categoryById = new Map(overview.categories.map((c) => [c.id, c]));
  const sortedCategories = [...overview.categories].sort(
    (a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0) || a.id - b.id
  );
  const topLevelCategories = sortedCategories.filter((c) => !c.parent_id);
  const subcategoriesByParent = new Map<number, Category[]>();
  for (const cat of sortedCategories) {
    if (cat.parent_id) {
      const list = subcategoriesByParent.get(cat.parent_id) ?? [];
      list.push(cat);
      subcategoriesByParent.set(cat.parent_id, list);
    }
  }

  const getCategoryLabel = (categoryId: number | null, subcategory?: string | null) => {
    if (!categoryId) return "-";
    const cat = categoryById.get(categoryId);
    if (!cat) return "-";
    if (subcategory) {
      return `${cat.name} / ${subcategory}`;
    }
    if (cat.parent_id) {
      const parent = categoryById.get(cat.parent_id);
      if (parent) return `${parent.name} / ${cat.name}`;
    }
    return cat.name;
  };

  const filteredProducts =
    categoryFilter === "all"
      ? overview.products
      : overview.products.filter((p) => {
          const selectedId = Number(categoryFilter);
          if (p.category_id === selectedId) return true;
          const childIds = (subcategoriesByParent.get(selectedId) ?? []).map((c) => c.id);
          return p.category_id !== null && childIds.includes(p.category_id);
        });

  return (
    <div className="w-full max-w-[1600px] mx-auto min-h-[calc(100svh-76px)] sm:min-h-[calc(100svh-90px)] px-4 sm:px-6 lg:px-10 py-10 flex flex-col md:flex-row gap-8">
      <aside className="md:w-52 flex md:flex-col gap-3 flex-wrap border-b md:border-b-0 md:border-r border-neutral-200 pb-4 md:pb-0 md:pr-6">
        <h1 className="font-retro text-lg mb-2 hidden md:block">ADMIN</h1>
        {TABS.map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setSelectedTab(tab)}
            className={`text-left px-3 py-2 text-sm cursor-pointer transition-colors ${
              selectedTab === tab
                ? "bg-[#0066FF] text-white font-bold"
                : "text-neutral-600 hover:bg-neutral-100"
            }`}
          >
            {tab}
          </button>
        ))}
      </aside>

      <div className="flex-1 overflow-x-auto">
        {selectedTab === "Orders" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-retro text-xl">Manage &amp; Track Orders</h2>
              <button
                type="button"
                disabled={cleaningOrders}
                onClick={async () => {
                  if (
                    !window.confirm(
                      "Cancel all unpaid Pending orders older than 48 hours?"
                    )
                  ) {
                    return;
                  }
                  setCleaningOrders(true);
                  try {
                    const res = await adminService.cleanupStaleOrders(48);
                    showToast(
                      res.expiredCount > 0
                        ? `Expired ${res.expiredCount} stale pending order(s).`
                        : "No stale pending orders found."
                    );
                    if (res.expiredCount > 0) await loadOverview();
                  } catch (err) {
                    showToast(
                      err instanceof Error ? err.message : "Failed to clean up orders",
                      "error"
                    );
                  } finally {
                    setCleaningOrders(false);
                  }
                }}
                className="px-3 py-1.5 border border-neutral-300 hover:border-black text-xs font-mono uppercase cursor-pointer disabled:opacity-50"
              >
                {cleaningOrders ? "Expiring..." : "Expire Stale Pending (>48h)"}
              </button>
            </div>
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-neutral-300 text-neutral-500">
                  <th className="py-3 pr-4">Order</th>
                  <th className="py-3 pr-4">Customer</th>
                  <th className="py-3 pr-4">Items</th>
                  <th className="py-3 pr-4">Total</th>
                  <th className="py-3 pr-4">Payment</th>
                  <th className="py-3 pr-4">Delivery Status</th>
                  <th className="py-3 pr-4">Tracking #</th>
                  <th className="py-3">Action</th>
                </tr>
              </thead>
              <tbody>
                {overview.orders.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-8 text-neutral-500">
                      No orders yet.
                    </td>
                  </tr>
                ) : (
                  paginateItems(overview.orders, ordersPage, 15).items.map((order) => {
                    const customer = order.user_id ? userMap.get(order.user_id) : undefined;
                    const edit = orderEdits[order.order_id] || {
                      delivery_status: order.delivery_status || "Pending",
                      payment_status: order.payment_status || "Pending",
                      tracking_number: order.tracking_number || "",
                    };

                    return (
                      <tr key={order.order_id} className="border-b border-neutral-100 align-top">
                        <td className="py-3 pr-4 font-mono text-xs">
                          <div>{order.order_id.slice(0, 8)}...</div>
                          <div className="text-neutral-400">
                            {new Date(order.order_date).toLocaleDateString()}
                          </div>
                        </td>
                        <td className="py-3 pr-4">
                          <div className="font-medium">
                            {order.customer_name ||
                              customer?.username ||
                              (order.user_id ? order.user_id.slice(0, 8) : "Guest")}
                          </div>
                          <div className="text-xs text-neutral-500">
                            {order.customer_email || customer?.email || ""}
                          </div>
                        </td>
                        <td className="py-3 pr-4 text-xs text-neutral-600 max-w-[200px]">
                          {(order.order_items ?? []).map((item) => (
                            <div key={item.order_item_id}>
                              {item.quantity}x {item.product?.title || item.product_id.slice(0, 6)}
                            </div>
                          ))}
                        </td>
                        <td className="py-3 pr-4 font-semibold whitespace-nowrap">
                          {formatNaira(order.total_amount)}
                        </td>
                        <td className="py-3 pr-4">
                          <select
                            value={edit.payment_status}
                            onChange={(e) =>
                              setOrderEdits((prev) => ({
                                ...prev,
                                [order.order_id]: { ...edit, payment_status: e.target.value },
                              }))
                            }
                            className="border border-neutral-300 px-2 py-1 text-xs bg-white"
                          >
                            <option value="Pending">Pending</option>
                            <option value="Paid">Paid</option>
                            <option value="Paid_Oversold">Paid (Oversold)</option>
                            <option value="Refunded">Refunded</option>
                            <option value="Failed">Failed</option>
                          </select>
                          {order.is_preorder && (
                            <span className="mt-1 inline-block px-1.5 py-0.5 text-[10px] font-mono uppercase bg-[#0066FF]/10 text-[#0052CC]">
                              Preorder
                            </span>
                          )}
                        </td>
                        <td className="py-3 pr-4">
                          <select
                            value={edit.delivery_status}
                            onChange={(e) =>
                              setOrderEdits((prev) => ({
                                ...prev,
                                [order.order_id]: { ...edit, delivery_status: e.target.value },
                              }))
                            }
                            className="border border-neutral-300 px-2 py-1 text-xs bg-white"
                          >
                            {DELIVERY_STATUSES.map((s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="py-3 pr-4">
                          <input
                            type="text"
                            value={edit.tracking_number}
                            onChange={(e) =>
                              setOrderEdits((prev) => ({
                                ...prev,
                                [order.order_id]: { ...edit, tracking_number: e.target.value },
                              }))
                            }
                            placeholder="TRK-..."
                            className="border border-neutral-300 px-2 py-1 text-xs w-28"
                          />
                        </td>
                        <td className="py-3">
                          <button
                            type="button"
                            disabled={savingOrderId === order.order_id}
                            onClick={() => handleSaveOrder(order.order_id)}
                            className="px-3 py-1 bg-[#0066FF] hover:bg-[#0052CC] text-white text-xs font-semibold cursor-pointer"
                          >
                            {savingOrderId === order.order_id ? "..." : "Save"}
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
            {(() => {
              const paged = paginateItems(overview.orders, ordersPage, 15);
              return (
                <Pagination
                  currentPage={paged.page}
                  totalPages={paged.totalPages}
                  totalItems={paged.totalItems}
                  pageSize={paged.pageSize}
                  onPageChange={setOrdersPage}
                />
              );
            })()}
          </div>
        )}

        {selectedTab === "Inventory" && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h2 className="font-retro text-xl">Inventory & Sections (CRUD)</h2>
              <button
                type="button"
                onClick={openCreateProduct}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0066FF] hover:bg-[#0052CC] text-white text-xs font-bold cursor-pointer"
              >
                <Plus className="w-4 h-4" /> ADD PRODUCT
              </button>
            </div>

            {/* Categories & Subcategories Manager */}
            <div className="bg-neutral-50 p-4 border border-neutral-200 space-y-4">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-neutral-200 pb-3">
                <div>
                  <h3 className="font-semibold text-sm uppercase tracking-wider text-neutral-800">
                    Categories &amp; Subcategories
                  </h3>
                  <p className="text-xs text-neutral-500">
                    Filter inventory or add/edit top-level categories and nested subcategories (e.g. Jewelry &rarr; Grillz, Rings, Chains, Earrings).
                  </p>
                </div>

                <form onSubmit={handleAddCategory} className="flex flex-wrap items-center gap-2">
                  <select
                    value={newCategoryParentId}
                    onChange={(e) => setNewCategoryParentId(e.target.value)}
                    aria-label="Parent category"
                    className="px-2.5 py-1.5 text-xs border border-neutral-300 bg-white"
                  >
                    <option value="">Top-level category</option>
                    {topLevelCategories.map((c) => (
                      <option key={c.id} value={c.id}>
                        Under {c.name}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={newCategoryName}
                    onChange={(e) => setNewCategoryName(e.target.value)}
                    placeholder="New category / subcategory"
                    className="px-2.5 py-1.5 text-xs border border-neutral-300 bg-white"
                  />
                  <button
                    type="submit"
                    className="px-3 py-1.5 bg-neutral-900 hover:bg-black text-white text-xs font-semibold cursor-pointer"
                  >
                    + Add
                  </button>
                </form>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCategoryFilter("all")}
                  className={`px-3 py-1 text-xs font-semibold cursor-pointer ${
                    categoryFilter === "all"
                      ? "bg-[#0066FF] text-white"
                      : "bg-white border border-neutral-300 text-neutral-700"
                  }`}
                >
                  All ({overview.products.length})
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {topLevelCategories.map((parent) => {
                  const subs = subcategoriesByParent.get(parent.id) ?? [];
                  const subIds = subs.map((s) => s.id);
                  const totalCount = overview.products.filter(
                    (p) => p.category_id === parent.id || (p.category_id !== null && subIds.includes(p.category_id))
                  ).length;

                  return (
                    <div key={parent.id} className="bg-white border border-neutral-200 p-3 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => setCategoryFilter(String(parent.id))}
                          className={`text-xs font-bold uppercase tracking-wider cursor-pointer ${
                            categoryFilter === String(parent.id)
                              ? "text-[#0066FF]"
                              : "text-neutral-900 hover:text-[#0066FF]"
                          }`}
                        >
                          {parent.name} ({totalCount})
                        </button>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditCategory(parent)}
                            title={`Edit ${parent.name}`}
                            className="p-1 text-neutral-500 hover:text-[#0066FF] cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteCategory(parent)}
                            title={`Delete ${parent.name}`}
                            className="p-1 text-neutral-500 hover:text-red-600 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {subs.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5 pt-1 border-t border-neutral-100">
                          {subs.map((sub) => {
                            const count = overview.products.filter(
                              (p) => p.category_id === sub.id
                            ).length;
                            return (
                              <div
                                key={sub.id}
                                className={`inline-flex items-center gap-1 border px-2 py-0.5 text-[11px] uppercase ${
                                  categoryFilter === String(sub.id)
                                    ? "bg-[#0066FF] text-white border-[#0066FF]"
                                    : "bg-neutral-50 text-neutral-700 border-neutral-200"
                                }`}
                              >
                                <button
                                  type="button"
                                  onClick={() => setCategoryFilter(String(sub.id))}
                                  className="cursor-pointer font-medium"
                                >
                                  {sub.name} ({count})
                                </button>
                                <button
                                  type="button"
                                  onClick={() => openEditCategory(sub)}
                                  title={`Edit ${sub.name}`}
                                  className="opacity-70 hover:opacity-100 cursor-pointer"
                                >
                                  <Pencil className="w-2.5 h-2.5" />
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <p className="text-[11px] text-neutral-400 pt-1 border-t border-neutral-100">
                          No subcategories
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-neutral-300 text-neutral-500">
                  <th className="py-3 pr-4">Product</th>
                  <th className="py-3 pr-4">Section</th>
                  <th className="py-3 pr-4">Stock</th>
                  <th className="py-3 pr-4">Price</th>
                  <th className="py-3 pr-4">Our Pick</th>
                  <th className="py-3 pr-4">Trending</th>
                  <th className="py-3">Actions</th>
                </tr>
              </thead>
              <tbody>
                {paginateItems(filteredProducts, inventoryPage, 15).items.map((product) => (
                  <tr key={product.id} className="border-b border-neutral-100">
                    <td className="py-3 pr-4">
                      <div className="flex items-center gap-3">
                        <img
                          src={product.img || "/img/pc2.png"}
                          alt={product.title}
                          className="w-10 h-10 object-cover bg-neutral-50 border border-neutral-100"
                        />
                        <span className="uppercase font-medium">{product.title}</span>
                      </div>
                    </td>
                    <td className="py-3 pr-4 capitalize">
                      {getCategoryLabel(product.category_id, product.subcategory)}
                    </td>
                    <td className="py-3 pr-4">{product.stock ?? "—"}</td>
                    <td className="py-3 pr-4 font-semibold">{formatNaira(product.price)}</td>
                    <td className="py-3 pr-4">
                      <button
                        type="button"
                        onClick={() => handleToggleProductFlag(product, "is_featured")}
                        className={`px-2 py-0.5 text-xs font-semibold cursor-pointer ${
                          product.is_featured
                            ? "bg-[#0066FF] text-white"
                            : "bg-neutral-100 text-neutral-600"
                        }`}
                      >
                        {product.is_featured ? "Yes" : "No"}
                      </button>
                    </td>
                    <td className="py-3 pr-4">
                      <button
                        type="button"
                        onClick={() => handleToggleProductFlag(product, "is_trending")}
                        className={`px-2 py-0.5 text-xs font-semibold cursor-pointer ${
                          product.is_trending
                            ? "bg-[#0066FF] text-white"
                            : "bg-neutral-100 text-neutral-600"
                        }`}
                      >
                        {product.is_trending ? "Yes" : "No"}
                      </button>
                    </td>
                    <td className="py-3">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEditProduct(product)}
                          className="p-1.5 text-neutral-700 hover:text-[#0066FF] cursor-pointer"
                          title="Edit product"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteProduct(product)}
                          className="p-1.5 text-neutral-500 hover:text-red-600 cursor-pointer"
                          title="Delete product"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {(() => {
              const paged = paginateItems(filteredProducts, inventoryPage, 15);
              return (
                <Pagination
                  currentPage={paged.page}
                  totalPages={paged.totalPages}
                  totalItems={paged.totalItems}
                  pageSize={paged.pageSize}
                  onPageChange={setInventoryPage}
                />
              );
            })()}
          </div>
        )}

        {selectedTab === "Earnings" && (
          <div className="space-y-6">
            <div>
              <h2 className="font-retro text-xl">Earnings, Profit &amp; Capital</h2>
              <p className="text-xs text-neutral-500 mt-1">
                Calculated from verified Paid orders and product cost prices (private to admin).
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              <div className="border border-neutral-200 p-4">
                <div className="text-xs text-neutral-500">TOTAL REVENUE</div>
                <div className="font-retro text-xl text-[#0066FF] mt-1">
                  {formatNaira(overview.insights.totalRevenue)}
                </div>
              </div>
              <div className="border border-neutral-200 p-4">
                <div className="text-xs text-neutral-500">COST OF GOODS SOLD</div>
                <div className="font-retro text-xl mt-1">
                  {formatNaira(overview.insights.totalCost)}
                </div>
              </div>
              <div className="border border-neutral-200 p-4">
                <div className="text-xs text-neutral-500">NET PROFIT</div>
                <div className="font-retro text-xl text-green-700 mt-1">
                  {formatNaira(overview.insights.netProfit)}
                </div>
              </div>
              <div className="border border-neutral-200 p-4">
                <div className="text-xs text-neutral-500">INVENTORY CAPITAL</div>
                <div className="font-retro text-xl mt-1">
                  {formatNaira(overview.insights.inventoryCapital)}
                </div>
              </div>
              <div className="border border-neutral-200 p-4">
                <div className="text-xs text-neutral-500">RETAIL STOCK VALUE</div>
                <div className="font-retro text-xl mt-1">
                  {formatNaira(overview.insights.projectedRetailValue)}
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-neutral-300 text-neutral-500">
                    <th className="py-3 pr-4">Product</th>
                    <th className="py-3 pr-4">Cost Price</th>
                    <th className="py-3 pr-4">Selling Price</th>
                    <th className="py-3 pr-4">Unit Profit</th>
                    <th className="py-3">Stock</th>
                  </tr>
                </thead>
                <tbody>
                  {overview.products.map((p) => {
                    const sell = parsePrice(p.price);
                    const cost = p.cost_price ? parsePrice(p.cost_price) : 0;
                    const unitProfit = p.cost_price ? sell - cost : null;
                    return (
                      <tr key={p.id} className="border-b border-neutral-100">
                        <td className="py-2.5 pr-4 uppercase font-medium">{p.title}</td>
                        <td className="py-2.5 pr-4">
                          {p.cost_price ? formatNaira(cost) : <span className="text-neutral-400">Not set</span>}
                        </td>
                        <td className="py-2.5 pr-4 font-semibold">{formatNaira(sell)}</td>
                        <td className="py-2.5 pr-4 font-semibold text-green-700">
                          {unitProfit !== null ? formatNaira(unitProfit) : "—"}
                        </td>
                        <td className="py-2.5">{p.stock ?? "—"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {selectedTab === "Coupons" && (
          <div className="space-y-6">
            <div>
              <h2 className="font-retro text-xl">Discount Coupons</h2>
              <p className="text-xs text-neutral-500 mt-1">
                Create percentage-off promo codes customers can apply at checkout.
              </p>
            </div>

            <form
              onSubmit={handleCreateCoupon}
              className="bg-neutral-50 border border-neutral-200 p-4 flex flex-wrap items-end gap-3 text-sm"
            >
              <div>
                <label className="block text-xs font-semibold mb-1">Code</label>
                <input
                  type="text"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                  placeholder="CTRL10"
                  className="px-3 py-2 border border-neutral-300 bg-white uppercase w-36"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Discount (%)</label>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={couponDiscount}
                  onChange={(e) => setCouponDiscount(e.target.value)}
                  className="px-3 py-2 border border-neutral-300 bg-white w-28"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Max Uses (Optional)</label>
                <input
                  type="number"
                  min={1}
                  value={couponMaxUses}
                  onChange={(e) => setCouponMaxUses(e.target.value)}
                  placeholder="Unlimited"
                  className="px-3 py-2 border border-neutral-300 bg-white w-32"
                />
              </div>
              <button
                type="submit"
                disabled={savingCoupon}
                className="px-5 py-2 bg-[#0066FF] hover:bg-[#0052CC] text-white font-semibold text-xs uppercase cursor-pointer"
              >
                {savingCoupon ? "Saving..." : "+ Create Coupon"}
              </button>
            </form>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-neutral-300 text-neutral-500">
                    <th className="py-3 pr-4">Code</th>
                    <th className="py-3 pr-4">Discount</th>
                    <th className="py-3 pr-4">Uses</th>
                    <th className="py-3 pr-4">Status</th>
                    <th className="py-3">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {coupons.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-6 text-neutral-500">
                        No coupons created yet.
                      </td>
                    </tr>
                  ) : (
                    coupons.map((c) => (
                      <tr key={c.id} className="border-b border-neutral-100">
                        <td className="py-3 pr-4 font-mono font-bold">{c.code}</td>
                        <td className="py-3 pr-4 text-[#0066FF] font-semibold">
                          {c.discount_percent}% OFF
                        </td>
                        <td className="py-3 pr-4">
                          {c.used_count} / {c.max_uses ?? "∞"}
                        </td>
                        <td className="py-3 pr-4">
                          <span className="px-2 py-0.5 text-xs font-semibold bg-green-100 text-green-800">
                            {c.active ? "Active" : "Inactive"}
                          </span>
                        </td>
                        <td className="py-3">
                          <button
                            type="button"
                            onClick={() => handleDeleteCoupon(c.id, c.code)}
                            className="text-red-600 hover:text-red-800 text-xs font-semibold cursor-pointer"
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {selectedTab === "Users" && (
          <div>
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-neutral-300 text-neutral-500">
                  <th className="py-3 pr-4">Name</th>
                  <th className="py-3 pr-4">Email</th>
                  <th className="py-3 pr-4">Phone</th>
                  <th className="py-3 pr-4">City</th>
                  <th className="py-3">Country</th>
                </tr>
              </thead>
              <tbody>
                {paginateItems(overview.users, usersPage, 20).items.map((u) => (
                  <tr key={u.id} className="border-b border-neutral-100">
                    <td className="py-3 pr-4 font-medium">{u.username}</td>
                    <td className="py-3 pr-4">{u.email}</td>
                    <td className="py-3 pr-4">{u.phone_number || "—"}</td>
                    <td className="py-3 pr-4">{u.city || "—"}</td>
                    <td className="py-3">{u.country || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {(() => {
              const paged = paginateItems(overview.users, usersPage, 20);
              return (
                <Pagination
                  currentPage={paged.page}
                  totalPages={paged.totalPages}
                  totalItems={paged.totalItems}
                  pageSize={paged.pageSize}
                  onPageChange={setUsersPage}
                />
              );
            })()}
          </div>
        )}

        {selectedTab === "Transactions" && (
          (() => {
            const paidOrders = overview.orders.filter((o) => o.payment_status === "Paid");
            const paged = paginateItems(paidOrders, transactionsPage, 20);
            return (
              <div>
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-neutral-300 text-neutral-500">
                      <th className="py-3 pr-4">Order Ref</th>
                      <th className="py-3 pr-4">Amount</th>
                      <th className="py-3 pr-4">Payment Status</th>
                      <th className="py-3">Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paged.items.map((order) => (
                      <tr key={order.order_id} className="border-b border-neutral-100">
                        <td className="py-3 pr-4 font-mono text-xs">{order.order_id}</td>
                        <td className="py-3 pr-4 font-semibold">{formatNaira(order.total_amount)}</td>
                        <td className="py-3 pr-4 text-[#0052CC] font-semibold">
                          {order.payment_status}
                        </td>
                        <td className="py-3 text-neutral-500">
                          {new Date(order.order_date).toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <Pagination
                  currentPage={paged.page}
                  totalPages={paged.totalPages}
                  totalItems={paged.totalItems}
                  pageSize={paged.pageSize}
                  onPageChange={setTransactionsPage}
                />
              </div>
            );
          })()
        )}

        {selectedTab === "Insights" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            <div className="p-5 border border-neutral-200 bg-neutral-50">
              <div className="text-xs text-neutral-500 uppercase">Total Revenue (Paid)</div>
              <div className="font-retro text-2xl mt-2 text-[#0066FF]">
                {formatNaira(overview.insights.totalRevenue)}
              </div>
            </div>
            <div className="p-5 border border-neutral-200 bg-neutral-50">
              <div className="text-xs text-neutral-500 uppercase">Orders (Paid / Total)</div>
              <div className="font-retro text-2xl mt-2">
                {overview.insights.paidOrders} / {overview.insights.totalOrders}
              </div>
            </div>
            <div className="p-5 border border-neutral-200 bg-neutral-50">
              <div className="text-xs text-neutral-500 uppercase">Registered Users</div>
              <div className="font-retro text-2xl mt-2">{overview.insights.totalUsers}</div>
            </div>
            <div className="p-5 border border-neutral-200 bg-neutral-50">
              <div className="text-xs text-neutral-500 uppercase">Products Listed</div>
              <div className="font-retro text-2xl mt-2">{overview.insights.totalProducts}</div>
            </div>
            <div className="p-5 border border-neutral-200 bg-neutral-50">
              <div className="text-xs text-neutral-500 uppercase">Low Stock Items (≤ 3)</div>
              <div className="font-retro text-2xl mt-2 text-amber-600">
                {overview.insights.lowStockProducts}
              </div>
            </div>
          </div>
        )}

        {selectedTab === "FAQs" && <AdminFaqsTab />}
        {selectedTab === "Delivery" && <AdminDeliveryTab />}
      </div>

      {/* Create / Edit Product Modal */}
      {productModalOpen && (
        <div
          className="fixed inset-0 z-[3000] bg-black/50 flex items-center justify-center p-4"
          onClick={() => setProductModalOpen(false)}
        >
          <div
            className="bg-white w-full max-w-lg p-6 relative shadow-xl max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setProductModalOpen(false)}
              className="absolute top-4 right-4 text-neutral-500 hover:text-black cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="font-retro text-xl mb-5">
              {productForm.id ? "Edit Product" : "Add New Product"}
            </h3>

            <form onSubmit={handleSaveProduct} className="space-y-4 text-sm">
              <div>
                <label className="block font-semibold mb-1">Title</label>
                <input
                  type="text"
                  value={productForm.title}
                  onChange={(e) => setProductForm({ ...productForm, title: e.target.value })}
                  className="w-full px-3 py-2 border border-neutral-300"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Category / Subcategory</label>
                  <select
                    value={productForm.category_id}
                    onChange={(e) =>
                      setProductForm({ ...productForm, category_id: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-neutral-300 bg-white capitalize"
                  >
                    <option value="">Select category</option>
                    {topLevelCategories.map((parent) => {
                      const subs = subcategoriesByParent.get(parent.id) ?? [];
                      if (subs.length === 0) {
                        return (
                          <option key={parent.id} value={parent.id}>
                            {parent.name}
                          </option>
                        );
                      }
                      return (
                        <optgroup key={parent.id} label={parent.name.toUpperCase()}>
                          <option value={parent.id}>{parent.name} (General)</option>
                          {subs.map((sub) => (
                            <option key={sub.id} value={sub.id}>
                              {sub.name}
                            </option>
                          ))}
                        </optgroup>
                      );
                    })}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold mb-1">Subcategory (Optional)</label>
                  <input
                    type="text"
                    list="subcategory-suggestions"
                    value={productForm.subcategory}
                    onChange={(e) =>
                      setProductForm({ ...productForm, subcategory: e.target.value })
                    }
                    placeholder="e.g. grillz, rings, shades"
                    className="w-full px-3 py-2 border border-neutral-300"
                  />
                  <datalist id="subcategory-suggestions">
                    <option value="grillz" />
                    <option value="rings" />
                    <option value="chains" />
                    <option value="earrings" />
                    <option value="shades" />
                  </datalist>
                </div>
              </div>

              <div>
                <label className="block font-semibold mb-1">Cost Price (NGN — Admin Only)</label>
                <input
                  type="text"
                  value={productForm.cost_price}
                  onChange={(e) => setProductForm({ ...productForm, cost_price: e.target.value })}
                  placeholder="e.g. 5,000"
                  className="w-full px-3 py-2 border border-neutral-300"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1">Stock</label>
                <input
                  type="number"
                  min={0}
                  value={productForm.stock}
                  onChange={(e) => setProductForm({ ...productForm, stock: e.target.value })}
                  className="w-full px-3 py-2 border border-neutral-300"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Price (NGN)</label>
                  <input
                    type="text"
                    value={productForm.price}
                    onChange={(e) => setProductForm({ ...productForm, price: e.target.value })}
                    placeholder="10,000"
                    className="w-full px-3 py-2 border border-neutral-300"
                    required
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Old Price (optional)</label>
                  <input
                    type="text"
                    value={productForm.old_price}
                    onChange={(e) => setProductForm({ ...productForm, old_price: e.target.value })}
                    placeholder="12,000"
                    className="w-full px-3 py-2 border border-neutral-300"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold mb-1">Image URL or /img/... path</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={productForm.img}
                    onChange={(e) => setProductForm({ ...productForm, img: e.target.value })}
                    placeholder="/img/grillz/plain3.jpg or https://..."
                    className="flex-1 px-3 py-2 border border-neutral-300"
                  />
                  <label className="px-3 py-2 border border-neutral-900 text-neutral-900 hover:bg-neutral-900 hover:text-white text-xs font-semibold uppercase cursor-pointer whitespace-nowrap flex items-center">
                    {uploadingImage ? "Uploading..." : "Upload"}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      disabled={uploadingImage}
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        e.target.value = "";
                        if (!file) return;
                        setUploadingImage(true);
                        try {
                          const fd = new FormData();
                          fd.append("file", file);
                          const res = await fetch("/api/admin/upload", {
                            method: "POST",
                            body: fd,
                          });
                          const data = await res.json();
                          if (!res.ok || !data.url) {
                            showToast(data.error || "Image upload failed", "error");
                            return;
                          }
                          setProductForm((prev) => ({ ...prev, img: data.url }));
                          showToast("Image uploaded");
                        } catch {
                          showToast("Network error uploading image", "error");
                        } finally {
                          setUploadingImage(false);
                        }
                      }}
                    />
                  </label>
                </div>
              </div>

              <div>
                <label className="block font-semibold mb-1">
                  Extra Gallery URLs (optional, one per line or comma-separated)
                </label>
                <textarea
                  rows={2}
                  value={productForm.galleryText}
                  onChange={(e) =>
                    setProductForm({ ...productForm, galleryText: e.target.value })
                  }
                  placeholder="/img/grillz/plain1.jpg&#10;/img/grillz/plain2.jpg"
                  className="w-full px-3 py-2 border border-neutral-300 text-xs"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1">
                  Variants / Sizes (optional, comma-separated)
                </label>
                <input
                  type="text"
                  value={productForm.variantsText}
                  onChange={(e) =>
                    setProductForm({ ...productForm, variantsText: e.target.value })
                  }
                  placeholder="e.g. Size 7, Size 8, Size 9"
                  className="w-full px-3 py-2 border border-neutral-300"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1">Description</label>
                <textarea
                  rows={2}
                  value={productForm.description}
                  onChange={(e) =>
                    setProductForm({ ...productForm, description: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-neutral-300"
                />
              </div>

              <div className="flex items-center gap-6">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={productForm.is_featured}
                    onChange={(e) =>
                      setProductForm({ ...productForm, is_featured: e.target.checked })
                    }
                    className="accent-[#0066FF]"
                  />
                  Our Pick
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={productForm.is_trending}
                    onChange={(e) =>
                      setProductForm({ ...productForm, is_trending: e.target.checked })
                    }
                    className="accent-[#0066FF]"
                  />
                  Trending
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={productForm.is_active}
                    onChange={(e) =>
                      setProductForm({ ...productForm, is_active: e.target.checked })
                    }
                    className="accent-[#0066FF]"
                  />
                  Active
                </label>
              </div>

              <div className="border border-neutral-200 bg-neutral-50 p-3 space-y-2.5">
                <label className="flex items-center gap-2 cursor-pointer font-medium">
                  <input
                    type="checkbox"
                    checked={productForm.allow_preorder}
                    onChange={(e) =>
                      setProductForm({ ...productForm, allow_preorder: e.target.checked })
                    }
                    className="accent-[#0066FF]"
                  />
                  Allow Preorder when Out of Stock (Registered Users Only)
                </label>
                {productForm.allow_preorder && (
                  <div>
                    <label className="block text-xs font-medium text-neutral-700 mb-1">
                      Preorder Discount (%)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={90}
                      value={productForm.preorder_discount_percent}
                      onChange={(e) =>
                        setProductForm({
                          ...productForm,
                          preorder_discount_percent: e.target.value,
                        })
                      }
                      className="w-full px-3 py-1.5 border border-neutral-300 bg-white"
                    />
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={savingProduct}
                className="w-full py-2.5 bg-[#0066FF] hover:bg-[#0052CC] disabled:bg-neutral-300 text-white font-bold cursor-pointer"
              >
                {savingProduct ? "Saving..." : productForm.id ? "Update Product" : "Create Product"}
              </button>
            </form>
          </div>
        </div>
      )}

      {categoryModalOpen && categoryForm && (
        <div className="fixed inset-0 z-[2000] bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md p-6 shadow-2xl relative">
            <button
              type="button"
              onClick={() => {
                setCategoryModalOpen(false);
                setCategoryForm(null);
              }}
              className="absolute top-4 right-4 text-neutral-500 hover:text-black cursor-pointer"
              aria-label="Close category modal"
            >
              <X className="w-5 h-5" />
            </button>

            <h2 className="font-retro text-lg mb-5">Edit Category</h2>

            <form onSubmit={handleSaveCategory} className="space-y-4 text-sm">
              <div>
                <label className="block font-semibold mb-1">Name</label>
                <input
                  type="text"
                  value={categoryForm.name}
                  onChange={(e) =>
                    setCategoryForm({ ...categoryForm, name: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-neutral-300"
                  required
                />
              </div>

              <div>
                <label className="block font-semibold mb-1">Slug</label>
                <input
                  type="text"
                  value={categoryForm.slug}
                  onChange={(e) =>
                    setCategoryForm({ ...categoryForm, slug: e.target.value })
                  }
                  placeholder="auto-generated from name"
                  className="w-full px-3 py-2 border border-neutral-300"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Parent Category</label>
                  <select
                    value={categoryForm.parent_id}
                    onChange={(e) =>
                      setCategoryForm({ ...categoryForm, parent_id: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-neutral-300 bg-white capitalize"
                  >
                    <option value="">None (Top-level)</option>
                    {topLevelCategories
                      .filter((c) => c.id !== categoryForm.id)
                      .map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold mb-1">Sort Order</label>
                  <input
                    type="number"
                    value={categoryForm.sort_order}
                    onChange={(e) =>
                      setCategoryForm({ ...categoryForm, sort_order: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-neutral-300"
                  />
                </div>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="submit"
                  disabled={savingCategory}
                  className="flex-1 py-2.5 bg-[#0066FF] hover:bg-[#0052CC] disabled:bg-neutral-300 text-white font-bold cursor-pointer"
                >
                  {savingCategory ? "Saving..." : "Save Category"}
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const target = categoryById.get(categoryForm.id);
                    if (target) {
                      setCategoryModalOpen(false);
                      setCategoryForm(null);
                      await handleDeleteCategory(target);
                    }
                  }}
                  className="px-4 py-2.5 border border-red-300 text-red-600 hover:bg-red-50 font-semibold cursor-pointer"
                >
                  Delete
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
