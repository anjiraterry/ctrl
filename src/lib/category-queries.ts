import { PRODUCT_PUBLIC_COLUMNS } from "@/lib/auth";
import { getSupabase } from "@/lib/supabase";
import { Category, Product } from "@/types";
import {
  formatCategoryLabel,
  getCategoryMeta,
  getCategorySlug,
  getCategoryTree,
  TOP_LEVEL_CATEGORIES,
} from "@/lib/categories";

export interface CategoryPageData {
  topCategory: Category & { children: Category[] };
  activeSubcategory: Category | null;
  products: Product[];
  title: string;
  description: string;
  breadcrumbs: Array<{ label: string; href: string }>;
}

export async function fetchAllCategories(): Promise<Category[]> {
  try {
    const supabase = getSupabase();
    const { data, error } = await supabase
      .from("categories")
      .select("*")
      .order("id", { ascending: true });
    if (error || !data) return [];
    return data as Category[];
  } catch {
    return [];
  }
}

export async function resolveCategoryPageData(
  rawCategory: string,
  rawSubcategory?: string
): Promise<CategoryPageData | null> {
  const categorySlug = decodeURIComponent(rawCategory).trim().toLowerCase();
  const subcategorySlug = rawSubcategory
    ? decodeURIComponent(rawSubcategory).trim().toLowerCase()
    : undefined;

  const dbCategories = await fetchAllCategories();
  const tree = getCategoryTree(dbCategories);

  // Match known top-level category or any DB root category added via admin
  let topNode = tree.find((c) => getCategorySlug(c) === categorySlug);
  if (!topNode) {
    const dbRoot = dbCategories.find(
      (c) => !c.parent_id && getCategorySlug(c) === categorySlug
    );
    if (dbRoot) {
      topNode = {
        ...dbRoot,
        children: dbCategories.filter((c) => c.parent_id === dbRoot.id),
      };
    }
  }

  if (!topNode) {
    return null;
  }

  const topSlug = getCategorySlug(topNode);
  const topMeta = getCategoryMeta(topSlug);
  const topLabel = topMeta?.label ?? formatCategoryLabel(topNode.name);

  let activeSubcategory: Category | null = null;
  if (subcategorySlug) {
    const matchedSub = topNode.children.find(
      (c) => getCategorySlug(c) === subcategorySlug
    );
    if (!matchedSub) {
      return null;
    }
    activeSubcategory = matchedSub;
  }

  // Collect positive DB category IDs to query products
  let products: Product[] = [];
  try {
    const supabase = getSupabase();

    if (activeSubcategory && activeSubcategory.id > 0) {
      const { data } = await supabase
        .from("products")
        .select(PRODUCT_PUBLIC_COLUMNS)
        .eq("category_id", activeSubcategory.id)
        .neq("is_active", false);
      products = (data as unknown as Product[]) ?? [];
    } else if (activeSubcategory && topNode.id > 0) {
      const subSlug = getCategorySlug(activeSubcategory);
      const { data } = await supabase
        .from("products")
        .select(PRODUCT_PUBLIC_COLUMNS)
        .eq("category_id", topNode.id)
        .ilike("subcategory", subSlug)
        .neq("is_active", false);
      products = (data as unknown as Product[]) ?? [];
    } else {
      const targetIds: number[] = [];
      if (topNode.id > 0) targetIds.push(topNode.id);
      for (const child of topNode.children) {
        if (child.id > 0) targetIds.push(child.id);
      }
      if (targetIds.length > 0) {
        const { data } = await supabase
          .from("products")
          .select(PRODUCT_PUBLIC_COLUMNS)
          .in("category_id", targetIds)
          .neq("is_active", false);
        products = (data as unknown as Product[]) ?? [];
      }
    }
  } catch {
    products = [];
  }

  const subMeta = activeSubcategory
    ? getCategoryMeta(getCategorySlug(activeSubcategory), topSlug)
    : undefined;

  const activeLabel = activeSubcategory
    ? subMeta?.label ?? formatCategoryLabel(activeSubcategory.name)
    : topLabel;

  const description =
    subMeta?.description ??
    topMeta?.description ??
    `Explore ${activeLabel} curated by PR3SSCTRL.`;

  const breadcrumbs: Array<{ label: string; href: string }> = [
    { label: "Home", href: "/" },
    { label: topLabel, href: `/${topSlug}` },
  ];
  if (activeSubcategory) {
    breadcrumbs.push({
      label: activeLabel,
      href: `/${topSlug}/${getCategorySlug(activeSubcategory)}`,
    });
  }

  return {
    topCategory: topNode,
    activeSubcategory,
    products,
    title: activeLabel,
    description,
    breadcrumbs,
  };
}

export function getKnownTopLevelSlugs(): string[] {
  return TOP_LEVEL_CATEGORIES.map((c) => c.slug);
}
