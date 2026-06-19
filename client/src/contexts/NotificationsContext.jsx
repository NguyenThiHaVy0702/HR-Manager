import React, {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useSelector } from "react-redux";
import { BASE_URL } from "../config/api.js";
import {
  getNotifications,
  markRead as apiMarkRead,
  markAllRead as apiMarkAllRead,
} from "../services/notifications.service.js";

export const NotificationsContext = createContext(null);

export function NotificationsProvider({ children }) {
  const userId = useSelector(
    (state) =>
      state?.user?.user?.id ||
      state?.user?.user?.user_id ||
      state?.user?.id ||
      state?.user?.user_id ||
      null,
  );

  const [items, setItems] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [connected, setConnected] = useState(false);

  const eventSourceRef = useRef(null);

  const refresh = useCallback(async () => {
    try {
      const { items: rows, unreadCount: count } = await getNotifications();
      setItems(rows);
      setUnreadCount(count);
    } catch (err) {
      console.error("[notifications] refresh failed:", err?.message || err);
    }
  }, []);

  useEffect(() => {
    if (!userId) {
      setItems([]);
      setUnreadCount(0);
      setConnected(false);
      return;
    }

    refresh();

    const url = `${BASE_URL}/notifications/stream`;
    const es = new EventSource(url, { withCredentials: true });
    eventSourceRef.current = es;

    es.onopen = () => {
      setConnected(true);
      refresh();
    };

    es.addEventListener("notification", (evt) => {
      try {
        const row = JSON.parse(evt.data);
        setItems((prev) => [row, ...prev].slice(0, 50));
        if (!row.is_read) {
          setUnreadCount((c) => c + 1);
        }
      } catch (parseErr) {
        console.error("[notifications] parse failed:", parseErr);
      }
    });

    es.onerror = () => {
      setConnected(false);
      // EventSource auto-reconnects; nothing to do.
    };

    return () => {
      es.close();
      eventSourceRef.current = null;
      setConnected(false);
    };
  }, [userId, refresh]);

  const markRead = useCallback(async (notificationId) => {
    let prevItems;
    let prevCount;
    setItems((cur) => {
      prevItems = cur;
      return cur.map((n) =>
        n.notification_id === notificationId ? { ...n, is_read: true } : n,
      );
    });
    setUnreadCount((c) => {
      prevCount = c;
      return Math.max(0, c - 1);
    });
    try {
      await apiMarkRead(notificationId);
    } catch (err) {
      console.error("[notifications] markRead failed:", err?.message || err);
      if (prevItems) setItems(prevItems);
      if (typeof prevCount === "number") setUnreadCount(prevCount);
    }
  }, []);

  const markAllRead = useCallback(async () => {
    let prevItems;
    let prevCount;
    setItems((cur) => {
      prevItems = cur;
      return cur.map((n) => ({ ...n, is_read: true }));
    });
    setUnreadCount((c) => {
      prevCount = c;
      return 0;
    });
    try {
      await apiMarkAllRead();
    } catch (err) {
      console.error("[notifications] markAllRead failed:", err?.message || err);
      if (prevItems) setItems(prevItems);
      if (typeof prevCount === "number") setUnreadCount(prevCount);
    }
  }, []);

  const value = useMemo(
    () => ({ items, unreadCount, connected, markRead, markAllRead, refresh }),
    [items, unreadCount, connected, markRead, markAllRead, refresh],
  );

  return (
    <NotificationsContext.Provider value={value}>
      {children}
    </NotificationsContext.Provider>
  );
}
