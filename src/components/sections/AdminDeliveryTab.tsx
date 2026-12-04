"use client";

import React, { useEffect, useState } from "react";
import { useStore } from "@/context/StoreContext";
import { adminService } from "@/services/adminService";
import { DeliveryZone } from "@/types";
import { formatNaira } from "@/lib/price";
import Button from "@/components/ui/Button";
import RetroLoader from "@/components/ui/RetroLoader";

export default function AdminDeliveryTab() {
  const { showToast } = useStore();
  const [zones, setZones] = useState<DeliveryZone[]>([]);
  const [loading, setLoading] = useState(true);
  const [zoneType, setZoneType] = useState<"abuja_area" | "state" | "international">("abuja_area");
  const [name, setName] = useState("");
  const [fee, setFee] = useState("");
  const [saving, setSaving] = useState(false);

  const loadZones = async () => {
    try {
      const res = await adminService.getDeliveryZones();
      setZones(res.zones ?? []);
    } catch {
      setZones([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    adminService
      .getDeliveryZones()
      .then((res) => {
        if (active) setZones(res.zones ?? []);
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

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !fee.trim()) return;
    setSaving(true);
    try {
      await adminService.createDeliveryZone({
        zone_type: zoneType,
        name: name.trim(),
        fee: Number(fee),
        is_active: true,
      });
      setName("");
      setFee("");
      showToast("Delivery zone added");
      await loadZones();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to create delivery zone", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (zone: DeliveryZone) => {
    try {
      await adminService.updateDeliveryZone(zone.id, { is_active: !zone.is_active });
      await loadZones();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to update zone", "error");
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await adminService.deleteDeliveryZone(id);
      showToast("Delivery zone deleted");
      await loadZones();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to delete zone", "error");
    }
  };

  return (
    <div className="space-y-6">
      <h2 className="font-retro text-xl">Delivery Zones &amp; Fees</h2>

      <form
        onSubmit={handleCreate}
        className="border border-neutral-200 bg-white p-5 grid grid-cols-1 sm:grid-cols-4 gap-3 text-sm"
      >
        <select
          value={zoneType}
          onChange={(e) =>
            setZoneType(e.target.value as "abuja_area" | "state" | "international")
          }
          className="border border-neutral-300 px-3 py-2 bg-white outline-none focus:border-black"
        >
          <option value="abuja_area">Abuja Area / LGA</option>
          <option value="state">Outside Abuja (State)</option>
          <option value="international">International</option>
        </select>

        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Area or State name (e.g. Wuse, Lagos)"
          required
          className="border border-neutral-300 px-3 py-2 outline-none focus:border-black sm:col-span-2"
        />

        <div className="flex gap-2">
          <input
            type="number"
            min="0"
            value={fee}
            onChange={(e) => setFee(e.target.value)}
            placeholder="Fee (₦)"
            required
            className="w-full border border-neutral-300 px-3 py-2 outline-none focus:border-black"
          />
          <Button type="submit" variant="primary" disabled={saving}>
            {saving ? "..." : "ADD"}
          </Button>
        </div>
      </form>

      {loading ? (
        <RetroLoader label="LOADING_ZONES" />
      ) : zones.length === 0 ? (
        <p className="text-sm text-neutral-500 py-8">No delivery zones configured yet.</p>
      ) : (
        <div className="border border-neutral-200 bg-white divide-y divide-neutral-100 text-sm">
          {zones.map((z) => (
            <div
              key={z.id}
              className="p-4 flex flex-wrap items-center justify-between gap-4"
            >
              <div>
                <span className="text-[11px] font-mono uppercase text-neutral-500 mr-2">
                  [{z.zone_type}]
                </span>
                <span className="font-semibold text-black">{z.name}</span>
                <span className="ml-3 font-mono text-[#0066FF]">
                  {formatNaira(z.fee)}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant={z.is_active ? "outline" : "secondary"}
                  size="sm"
                  onClick={() => handleToggle(z)}
                >
                  {z.is_active ? "Active" : "Paused"}
                </Button>
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => handleDelete(z.id)}
                >
                  Delete
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
