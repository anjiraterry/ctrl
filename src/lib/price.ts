/**
 * Parses comma-formatted or numeric Naira price strings (e.g. "10,000", " 4,500 ", 10000)
 * into a clean number.
 */
export function parsePrice(value: string | number | null | undefined): number {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : 0;
  }
  if (!value) return 0;
  const cleaned = String(value).replace(/[^0-9.]/g, "");
  const parsed = Number.parseFloat(cleaned);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function formatNaira(value: string | number | null | undefined): string {
  const num = parsePrice(value);
  return `₦${num.toLocaleString("en-NG")}`;
}

export function getEffectiveProductPrice(product: {
  price?: string | number | null;
  stock?: number | null;
  allow_preorder?: boolean | null;
  preorder_discount_percent?: number | null;
}): { unitPrice: number; basePrice: number; isPreorder: boolean; discountPercent: number } {
  const basePrice = parsePrice(product.price);
  const isPreorder = product.stock === 0 && Boolean(product.allow_preorder);
  if (!isPreorder) {
    return { unitPrice: basePrice, basePrice, isPreorder: false, discountPercent: 0 };
  }
  const rawPct = Number(product.preorder_discount_percent ?? 0);
  const discountPercent = Number.isFinite(rawPct)
    ? Math.max(0, Math.min(90, Math.round(rawPct)))
    : 0;
  const unitPrice = Math.max(0, Math.round(basePrice * (1 - discountPercent / 100)));
  return { unitPrice, basePrice, isPreorder: true, discountPercent };
}

export function isAbujaLocation(
  state?: string | null,
  country?: string | null,
  city?: string | null
): boolean {
  const normCountry = (country || "Nigeria").trim().toLowerCase();
  if (normCountry && normCountry !== "nigeria" && normCountry !== "ng") {
    return false;
  }
  const normState = (state || "").trim().toLowerCase();
  const normCity = (city || "").trim().toLowerCase();
  return (
    normState.includes("abuja") ||
    normState.includes("fct") ||
    normState === "ng-fc" ||
    normCity.includes("abuja")
  );
}

export function isDeliveryZoneCompatible(
  zoneType: string | null | undefined,
  address: { state?: string | null; country?: string | null; city?: string | null }
): boolean {
  const normCountry = (address.country || "Nigeria").trim().toLowerCase();
  const isNigeria = !normCountry || normCountry === "nigeria" || normCountry === "ng";

  if (zoneType === "international") {
    return !isNigeria;
  }
  if (zoneType === "abuja_area") {
    return isNigeria && isAbujaLocation(address.state, address.country, address.city);
  }
  if (zoneType === "state") {
    return isNigeria;
  }
  return true;
}

export function getDeliveryFee(
  state?: string | null,
  country?: string | null,
  city?: string | null
): number {
  const normCountry = (country || "Nigeria").trim().toLowerCase();
  if (normCountry && normCountry !== "nigeria" && normCountry !== "ng") {
    return 15000;
  }
  if (isAbujaLocation(state, country, city)) {
    return 2500;
  }
  return 5000;
}
