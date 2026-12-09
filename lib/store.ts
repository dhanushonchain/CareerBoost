"use client";

import { useEffect, useState } from "react";

/** localStorage-backed state so the demo survives reloads without a database. */
export function usePersistentState<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(initial);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(key);
      if (raw) setValue(JSON.parse(raw) as T);
    } catch {
      // Ignore corrupt or unavailable storage.
    }
    setLoaded(true);
  }, [key]);

  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Ignore quota or unavailable storage.
    }
  }, [key, value, loaded]);

  return [value, setValue] as const;
}
