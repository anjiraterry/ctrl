"use client";

import { useCallback, useEffect, useState } from "react";
import { NotificationItem, notificationService } from "@/services/productService";
import { useAppStore } from "@/store/useAppStore";

export function useNotifications() {
  const user = useAppStore((s) => s.user);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  useEffect(() => {
    if (!user) return;
    notificationService
      .list()
      .then((data) => {
        if (Array.isArray(data)) setNotifications(data);
      })
      .catch(() => {});
  }, [user]);

  const visibleNotifications = user ? notifications : [];
  const unreadCount = visibleNotifications.filter((n) => !n.is_read).length;

  const markAllRead = useCallback(async () => {
    if (unreadCount === 0) return;
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    await notificationService.markAllRead().catch(() => {});
  }, [unreadCount]);

  return { notifications: visibleNotifications, unreadCount, markAllRead };
}
