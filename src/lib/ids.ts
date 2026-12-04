const CATEGORY_PREFIXES: Record<string, string> = {
  jewelry: "JWL",
  clothes: "CLT",
  decor: "DCR",
  accessories: "ACC",
  essentials: "ESS",
  artifacts: "ART",
};

function getCategoryPrefix(categoryName: string | null | undefined, fallback = "MIX"): string {
  const normalized = (categoryName || "").trim().toLowerCase();
  if (CATEGORY_PREFIXES[normalized]) {
    return CATEGORY_PREFIXES[normalized];
  }
  if (!normalized) return fallback;
  return normalized
    .replace(/[^a-z0-9]/g, "")
    .slice(0, 3)
    .toUpperCase()
    .padEnd(3, "X");
}

export function generateProductCode(
  categoryName: string | null | undefined,
  dateInput?: string | Date,
  seedId?: string | number
): string {
  const catPrefix = getCategoryPrefix(categoryName, "GEN");

  const d = dateInput ? new Date(dateInput) : new Date();
  const yy = String(d.getFullYear()).slice(-2);
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");

  const suffix = seedId
    ? String(seedId).replace(/[^a-zA-Z0-9]/g, "").slice(-4).toUpperCase()
    : Math.random().toString(36).slice(2, 6).toUpperCase();

  return `PC-${catPrefix}-${yy}${mm}${dd}-${suffix}`;
}

export function formatOrderCode(
  orderId: string | number,
  dateInput?: string | Date,
  categoryName?: string | null
): string {
  const catPrefix = getCategoryPrefix(categoryName, "MIX");
  const d = dateInput ? new Date(dateInput) : new Date();
  const yy = String(d.getFullYear()).slice(-2);
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  const suffix = String(orderId).replace(/[^a-zA-Z0-9]/g, "").slice(-4).toUpperCase();
  return `PC-${catPrefix}-${yy}${mm}${dd}-${suffix}`;
}
