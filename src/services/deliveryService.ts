import { apiFetch } from "./apiClient";
import { DeliveryZone } from "@/types";

export interface AddressSuggestion {
  display_name: string;
  address?: {
    road?: string;
    suburb?: string;
    neighbourhood?: string;
    city?: string;
    town?: string;
    county?: string;
    state?: string;
    country?: string;
  };
}

interface PhotonFeature {
  properties: {
    name?: string;
    street?: string;
    housenumber?: string;
    district?: string;
    locality?: string;
    city?: string;
    county?: string;
    state?: string;
    country?: string;
    countrycode?: string;
  };
}

export const deliveryService = {
  getZones(): Promise<{ zones: DeliveryZone[] }> {
    return apiFetch<{ zones: DeliveryZone[] }>("/api/delivery-zones");
  },

  async searchAddress(query: string): Promise<AddressSuggestion[]> {
    const trimmed = query.trim();
    if (trimmed.length < 3) return [];

    // Photon (Komoot) — free, no API key, fast autocomplete biased toward Abuja, Nigeria
    const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(
      trimmed
    )}&lat=9.0765&lon=7.3986&limit=6&lang=en`;

    const res = await fetch(url, {
      headers: { Accept: "application/json" },
    });
    if (!res.ok) return [];

    const json = (await res.json()) as { features?: PhotonFeature[] };
    return (json.features ?? [])
      .filter((f) => !f.properties.countrycode || f.properties.countrycode === "NG")
      .map((f) => {
        const p = f.properties;
        const parts = [
          p.housenumber && p.street ? `${p.housenumber} ${p.street}` : p.name || p.street,
          p.district || p.locality,
          p.city || p.county,
          p.state,
          p.country,
        ].filter(Boolean);

        return {
          display_name: parts.join(", "),
          address: {
            road: p.street || p.name,
            suburb: p.district || p.locality,
            city: p.city || p.county,
            state: p.state,
            country: p.country || "Nigeria",
          },
        };
      });
  },
};
