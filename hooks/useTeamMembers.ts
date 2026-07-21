"use client";

import { useCallback, useEffect, useState } from "react";
import { TeamMember } from "@/lib/types";
import { createTeamMember } from "@/lib/teamMembers";
import {
  loadTeamMembers,
  saveTeamMembers,
  TEAM_MEMBERS_KEY,
  TEAM_MEMBERS_CHANGED_EVENT,
} from "@/lib/storage";

export function useTeamMembers() {
  const [memberMap, setMemberMap] = useState<Record<string, TeamMember[]>>({});
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMemberMap(loadTeamMembers());
    setLoaded(true);

    function refresh() {
      setMemberMap(loadTeamMembers());
    }
    function onStorage(e: StorageEvent) {
      if (e.key === TEAM_MEMBERS_KEY) refresh();
    }
    window.addEventListener("storage", onStorage);
    window.addEventListener(TEAM_MEMBERS_CHANGED_EVENT, refresh);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(TEAM_MEMBERS_CHANGED_EVENT, refresh);
    };
  }, []);

  const addMember = useCallback(
    (teamId: string, name: string, emoji: string) => {
      const id = `member-${crypto.randomUUID()}`;
      const member = createTeamMember(id, name, emoji, new Date().toISOString());
      const next = {
        ...memberMap,
        [teamId]: [...(memberMap[teamId] ?? []), member],
      };
      saveTeamMembers(next);
      setMemberMap(next);
    },
    [memberMap]
  );

  return { memberMap, addMember, loaded };
}
