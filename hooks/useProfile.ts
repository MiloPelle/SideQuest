"use client";

import { useCallback, useEffect, useState } from "react";
import { Profile } from "@/lib/types";
import {
  loadProfile,
  saveProfile,
  PROFILE_KEY,
  PROFILE_CHANGED_EVENT,
} from "@/lib/storage";

export function useProfile() {
  const [profile, setProfile] = useState<Profile>({ name: "You" });
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    // localStorage is unavailable during SSR, so the real value can only be read client-side.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setProfile(loadProfile());
    setLoaded(true);

    function refresh() {
      setProfile(loadProfile());
    }
    function onStorage(e: StorageEvent) {
      if (e.key === PROFILE_KEY) refresh();
    }
    window.addEventListener("storage", onStorage);
    window.addEventListener(PROFILE_CHANGED_EVENT, refresh);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(PROFILE_CHANGED_EVENT, refresh);
    };
  }, []);

  const updateProfile = useCallback((next: Profile) => {
    saveProfile(next);
    setProfile(next);
  }, []);

  return { profile, updateProfile, loaded };
}
