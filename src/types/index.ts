export interface Category {
  id: number;
  name: string;
  slug?: string | null;
  parent_id?: number | null;
  sort_order?: number;
  parent?: Category | null;
  children?: Category[];
}

export interface Product {
  id: string;
  title: string;
  old_price: string | null;
  price: string | null;
  cost_price?: string | null;
  stock: number | null;
  img: string | null;
  gallery?: string[] | null;
  variants?: Array<{ name: string; options: string[] }> | string[] | null;
  category_id: number | null;
  subcategory?: string | null;
  link: string | null;
  description?: string | null;
  is_featured?: boolean | null;
  is_trending?: boolean | null;
  allow_preorder?: boolean | null;
  preorder_discount_percent?: number | null;
  is_active?: boolean | null;
  category?: Category | null;
}

export interface UserProfile {
  id: string;
  username: string;
  email: string;
  phone_number: string | null;
  address: string | null;
  birthday: string | null;
  city: string | null;
  postal_code: string | null;
  country: string | null;
  state: string | null;
  gender: string | null;
  marketpref: boolean | null;
  email_verified?: boolean;
  created_at: string;
  isAdmin?: boolean;
}

export interface CartItem {
  id: number;
  user_id: string;
  product_id: string;
  title: string;
  description: string | null;
  price: string;
  img: string | null;
  quantity: number;
  selected_variant?: string | null;
  stock?: number | null;
  allow_preorder?: boolean | null;
  preorder_discount_percent?: number | null;
  is_preorder?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface OrderItem {
  order_item_id: string;
  order_id: string;
  product_id: string;
  quantity: number;
  selected_variant?: string | null;
  unit_price?: number | null;
  is_preorder?: boolean | null;
  product?: (Pick<Product, "id" | "title" | "price" | "img" | "is_active"> & {
    category?: Pick<Category, "id" | "name"> | null;
  }) | null;
}

export type DeliveryStatus =
  | "Pending"
  | "Processing"
  | "Shipped"
  | "Delivered"
  | "Cancelled";

export interface Order {
  order_id: string;
  user_id: string | null;
  total_amount: number;
  delivery_fee?: number | null;
  coupon_code?: string | null;
  discount_amount?: number | null;
  payment_status: string;
  delivery_status?: DeliveryStatus | string | null;
  tracking_number?: string | null;
  order_date: string;
  customer_name?: string | null;
  customer_email?: string | null;
  customer_phone?: string | null;
  delivery_address?: string | null;
  delivery_city?: string | null;
  delivery_state?: string | null;
  delivery_country?: string | null;
  is_preorder?: boolean | null;
  user?: Pick<UserProfile, "id" | "username" | "email"> | null;
  order_items?: OrderItem[];
}

export interface FaqItem {
  id: number;
  category: string;
  title: string;
  content: string;
  sort_order: number;
  created_at?: string;
}

export interface DeliveryZone {
  id: number;
  zone_type: "abuja_area" | "state" | "international";
  name: string;
  fee: number;
  is_active: boolean;
  created_at?: string;
}
