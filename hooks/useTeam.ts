"use client";

import { useCallback, useEffect, useState } from "react";
import { DEFAULT_TEAM_ID } from "@/lib/teams";
import { loadTeamId, saveTeamId, TEAM_KEY, TEAM_CHANGED_EVENT } from "@/lib/storage";

export function useTeam() {
  const [teamId, setTeamId] = useState<string>(DEFAULT_TEAM_ID);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    // localStorage is unavailable during SSR, so the real value can only be read client-side.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTeamId(loadTeamId() ?? DEFAULT_TEAM_ID);
    setLoaded(true);

    function refresh() {
      setTeamId(loadTeamId() ?? DEFAULT_TEAM_ID);
    }
    function onStorage(e: StorageEvent) {
      if (e.key === TEAM_KEY) refresh();
    }
    window.addEventListener("storage", onStorage);
    window.addEventListener(TEAM_CHANGED_EVENT, refresh);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(TEAM_CHANGED_EVENT, refresh);
    };
  }, []);

  const selectTeam = useCallback((id: string) => {
    saveTeamId(id);
    setTeamId(id);
  }, []);

  return { teamId, selectTeam, loaded };
}
