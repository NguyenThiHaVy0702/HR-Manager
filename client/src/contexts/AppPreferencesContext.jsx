import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useSelector } from "react-redux";
import { getMySettings, updateMySettings } from "../services/userSettings.service.js";

const PREFERENCES_STORAGE_KEY = "hr-manager-profile-preferences";
const PERSIST_DEBOUNCE_MS = 250;

function getDefaultPreferences() {
  const browserLanguage =
    typeof navigator !== "undefined" && navigator.language?.toLowerCase().startsWith("vi")
      ? "vi-VN"
      : "en-US";

  return {
    darkMode: false,
    language: browserLanguage,
    notifications: {
      email: true,
      push: true,
      weekly: false,
    },
  };
}

function readStoredPreferences() {
  const defaults = getDefaultPreferences();

  if (typeof window === "undefined") {
    return defaults;
  }

  try {
    const raw = window.localStorage.getItem(PREFERENCES_STORAGE_KEY);

    if (!raw) {
      return defaults;
    }

    const parsed = JSON.parse(raw);

    return {
      darkMode: Boolean(parsed?.darkMode),
      language: parsed?.language || defaults.language,
      notifications: {
        email: parsed?.notifications?.email ?? defaults.notifications.email,
        push: parsed?.notifications?.push ?? defaults.notifications.push,
        weekly: parsed?.notifications?.weekly ?? defaults.notifications.weekly,
      },
    };
  } catch {
    return defaults;
  }
}

const AppPreferencesContext = createContext(null);

export function AppPreferencesProvider({ children }) {
  const defaults = useMemo(() => getDefaultPreferences(), []);
  const initialPreferences = useMemo(() => readStoredPreferences(), []);
  const [darkMode, setDarkMode] = useState(initialPreferences.darkMode);
  const [language, setLanguage] = useState(initialPreferences.language);
  const [notificationSettings, setNotificationSettings] = useState(initialPreferences.notifications);

  const userId = useSelector((state) => state?.user?.user?.user_id || null);
  const hydratedForUserRef = useRef(null);
  const lastServerStateRef = useRef(null);

  // Hydration: pull settings from the server once per logged-in user.
  useEffect(() => {
    if (!userId) {
      hydratedForUserRef.current = null;
      lastServerStateRef.current = null;
      return;
    }
    if (hydratedForUserRef.current === userId) return;

    let cancelled = false;
    (async () => {
      try {
        const s = await getMySettings();
        if (cancelled) return;
        const next = {
          darkMode: Boolean(s.dark_mode),
          language: s.language || defaults.language,
          notifications: {
            email: Boolean(s.notify_email),
            push: Boolean(s.notify_push),
            weekly: Boolean(s.notify_weekly),
          },
        };
        setDarkMode(next.darkMode);
        setLanguage(next.language);
        setNotificationSettings(next.notifications);
        lastServerStateRef.current = next;
      } catch (err) {
        // Hydration failed (e.g. network); keep localStorage values.
        // eslint-disable-next-line no-console
        console.warn("[AppPreferences] hydration failed:", err.message);
        lastServerStateRef.current = {
          darkMode,
          language,
          notifications: notificationSettings,
        };
      } finally {
        if (!cancelled) {
          hydratedForUserRef.current = userId;
        }
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  // Persist on change (debounced, optimistic, revert on error).
  useEffect(() => {
    if (!userId) return;
    if (hydratedForUserRef.current !== userId) return;

    const previousServerState = lastServerStateRef.current;
    const nextSnapshot = {
      darkMode,
      language,
      notifications: notificationSettings,
    };

    // Skip if nothing actually changed compared to last server state.
    if (
      previousServerState &&
      previousServerState.darkMode === nextSnapshot.darkMode &&
      previousServerState.language === nextSnapshot.language &&
      previousServerState.notifications.email === nextSnapshot.notifications.email &&
      previousServerState.notifications.push === nextSnapshot.notifications.push &&
      previousServerState.notifications.weekly === nextSnapshot.notifications.weekly
    ) {
      return;
    }

    const timer = setTimeout(async () => {
      try {
        await updateMySettings({
          dark_mode: nextSnapshot.darkMode,
          language: nextSnapshot.language,
          notify_email: nextSnapshot.notifications.email,
          notify_push: nextSnapshot.notifications.push,
          notify_weekly: nextSnapshot.notifications.weekly,
        });
        lastServerStateRef.current = nextSnapshot;
      } catch (err) {
        // eslint-disable-next-line no-console
        console.warn("[AppPreferences] persist failed; reverting:", err.message);
        if (previousServerState) {
          setDarkMode(previousServerState.darkMode);
          setLanguage(previousServerState.language);
          setNotificationSettings(previousServerState.notifications);
        }
      }
    }, PERSIST_DEBOUNCE_MS);

    return () => clearTimeout(timer);
  }, [userId, darkMode, language, notificationSettings]);

  // localStorage persistence (existing behavior, unchanged).
  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    window.localStorage.setItem(
      PREFERENCES_STORAGE_KEY,
      JSON.stringify({
        darkMode,
        language,
        notifications: notificationSettings,
      }),
    );
  }, [darkMode, language, notificationSettings]);

  // Apply lang + theme to the document root (existing behavior, unchanged).
  useEffect(() => {
    if (typeof document === "undefined") {
      return;
    }

    document.documentElement.lang = language;
    document.documentElement.dataset.theme = darkMode ? "dark" : "light";

    return () => {
      delete document.documentElement.dataset.theme;
    };
  }, [darkMode, language]);

  const value = useMemo(
    () => ({
      darkMode,
      setDarkMode,
      language,
      setLanguage,
      notificationSettings,
      setNotificationSettings,
      browserDefaults: defaults,
    }),
    [darkMode, language, notificationSettings, defaults],
  );

  return <AppPreferencesContext.Provider value={value}>{children}</AppPreferencesContext.Provider>;
}

export function useAppPreferences() {
  const context = useContext(AppPreferencesContext);

  if (!context) {
    throw new Error("useAppPreferences must be used within AppPreferencesProvider");
  }

  return context;
}
