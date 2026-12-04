import { Category } from "@/types";

export interface CategoryMeta {
  slug: string;
  label: string;
  description: string;
  parentSlug?: string;
}

export const TOP_LEVEL_CATEGORIES: CategoryMeta[] = [
  {
    slug: "jewelry",
    label: "Jewelry",
    description:
      "Precision-crafted grillz, statement rings, chains, and earrings built to steel the moment.",
  },
  {
    slug: "clothes",
    label: "Clothes",
    description:
      "Cut-and-sew streetwear, heavyweight essentials, and outer layers from PR3SSCTRL.",
  },
  {
    slug: "decor",
    label: "Decor",
    description:
      "Sculptural objects, metallic accents, and space-defining pieces for your studio or home.",
  },
  {
    slug: "accessories",
    label: "Accessories",
    description:
      "Eyewear, shades, belts, and hardware designed to lock in your everyday silhouette.",
  },
  {
    slug: "essentials",
    label: "Essentials",
    description:
      "Daily-carry staples, care kits, and utility goods engineered for rotation.",
  },
  {
    slug: "artifacts",
    label: "Artifacts",
    description:
      "Limited-run collectibles, archival releases, and numbered PR3SSCTRL editions.",
  },
];

export const DEFAULT_SUBCATEGORIES: Record<string, CategoryMeta[]> = {
  jewelry: [
    {
      slug: "grillz",
      label: "Grillz",
      parentSlug: "jewelry",
      description: "Ready-to-wear and custom-fit PR3SSCTRL grillz sets.",
    },
    {
      slug: "rings",
      label: "Rings",
      parentSlug: "jewelry",
      description: "Heavyweight statement rings crafted for daily rotation.",
    },
    {
      slug: "chains",
      label: "Chains",
      parentSlug: "jewelry",
      description: "Polished link chains and layered neckpieces.",
    },
    {
      slug: "earrings",
      label: "Earrings",
      parentSlug: "jewelry",
      description: "Minimalist metallic hoops and sculptural studs.",
    },
  ],
  accessories: [
    {
      slug: "shades",
      label: "Shades",
      parentSlug: "accessories",
      description: "Sharp tinted frames and futuristic eyewear.",
    },
  ],
};

export const LEGACY_CATEGORY_PARENT_MAP: Record<string, string> = {
  grillz: "jewelry",
  rings: "jewelry",
  chains: "jewelry",
  earrings: "jewelry",
  shades: "accessories",
  belts: "accessories",
};

export function slugifyCategory(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function formatCategoryLabel(slugOrName: string): string {
  return decodeURIComponent(slugOrName)
    .replace(/-/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function getCategorySlug(cat: Pick<Category, "name" | "slug">): string {
  return cat.slug?.trim().toLowerCase() || slugifyCategory(cat.name);
}

export function getCategoryMeta(slug: string, parentSlug?: string): CategoryMeta | undefined {
  const normalized = slug.trim().toLowerCase();
  if (parentSlug) {
    return DEFAULT_SUBCATEGORIES[parentSlug.toLowerCase()]?.find(
      (item) => item.slug === normalized
    );
  }
  const top = TOP_LEVEL_CATEGORIES.find((item) => item.slug === normalized);
  if (top) return top;
  for (const list of Object.values(DEFAULT_SUBCATEGORIES)) {
    const found = list.find((item) => item.slug === normalized);
    if (found) return found;
  }
  return undefined;
}

export function getCategoryHref(
  category: Pick<Category, "id" | "name" | "slug" | "parent_id"> | null | undefined,
  allCategories: Category[] = []
): string {
  if (!category) return "/products/all";
  const slug = getCategorySlug(category);

  if (category.parent_id) {
    const parent = allCategories.find((c) => c.id === category.parent_id);
    if (parent) {
      return `/${getCategorySlug(parent)}/${slug}`;
    }
  }

  const mappedParent = LEGACY_CATEGORY_PARENT_MAP[slug];
  if (mappedParent) {
    return `/${mappedParent}/${slug}`;
  }

  return `/${slug}`;
}

export function getCategoryTree(dbCategories: Category[]): Array<Category & { children: Category[] }> {
  const bySlug = new Map<string, Category>();
  for (const cat of dbCategories) {
    bySlug.set(getCategorySlug(cat), cat);
  }

  return TOP_LEVEL_CATEGORIES.map((topMeta, idx) => {
    const dbTop = bySlug.get(topMeta.slug);
    const topId = dbTop?.id ?? -(idx + 1);

    const dbChildren = dbCategories.filter((c) => {
      if (c.parent_id && dbTop) return c.parent_id === dbTop.id;
      const slug = getCategorySlug(c);
      return !c.parent_id && LEGACY_CATEGORY_PARENT_MAP[slug] === topMeta.slug;
    });

    const childSlugs = new Set(dbChildren.map((c) => getCategorySlug(c)));
    const fallbackChildren: Category[] = (DEFAULT_SUBCATEGORIES[topMeta.slug] ?? [])
      .filter((sub) => !childSlugs.has(sub.slug))
      .map((sub, sIdx) => ({
        id: -(idx * 100 + sIdx + 10),
        name: sub.slug,
        slug: sub.slug,
        parent_id: topId,
        sort_order: sIdx + 1,
      }));

    const children = [...dbChildren, ...fallbackChildren].sort(
      (a, b) => (a.sort_order ?? 99) - (b.sort_order ?? 99)
    );

    return {
      id: topId,
      name: dbTop?.name ?? topMeta.slug,
      slug: topMeta.slug,
      parent_id: null,
      sort_order: dbTop?.sort_order ?? idx + 1,
      children,
    };
  });
}
