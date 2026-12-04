"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { deliveryService } from "@/services/deliveryService";
import { DeliveryZone } from "@/types";

export function useDeliveryZones() {
  const [zones, setZones] = useState<DeliveryZone[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const data = await deliveryService.getZones();
      setZones(data.zones ?? []);
    } catch {
      setZones([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    deliveryService
      .getZones()
      .then((data) => {
        if (active) setZones(data.zones ?? []);
      })
      .catch(() => {
        if (active) setZones([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const abujaAreas = useMemo(
    () => zones.filter((z) => z.zone_type === "abuja_area"),
    [zones]
  );
  const stateZones = useMemo(
    () => zones.filter((z) => z.zone_type === "state"),
    [zones]
  );
  const internationalZones = useMemo(
    () => zones.filter((z) => z.zone_type === "international"),
    [zones]
  );

  return { zones, abujaAreas, stateZones, internationalZones, loading, refresh };
}
