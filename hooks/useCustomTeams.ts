"use client";

import { useCallback, useEffect, useState } from "react";
import { Team } from "@/lib/types";
import {
  loadCustomTeams,
  saveCustomTeams,
  CUSTOM_TEAMS_KEY,
  CUSTOM_TEAMS_CHANGED_EVENT,
  loadTeamMembers,
  saveTeamMembers,
  loadChatMessages,
  saveChatMessages,
} from "@/lib/storage";

export function useCustomTeams() {
  const [customTeams, setCustomTeams] = useState<Team[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    // localStorage is unavailable during SSR, so the real value can only be read client-side.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCustomTeams(loadCustomTeams());
    setLoaded(true);

    function refresh() {
      setCustomTeams(loadCustomTeams());
    }
    function onStorage(e: StorageEvent) {
      if (e.key === CUSTOM_TEAMS_KEY) refresh();
    }
    window.addEventListener("storage", onStorage);
    window.addEventListener(CUSTOM_TEAMS_CHANGED_EVENT, refresh);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(CUSTOM_TEAMS_CHANGED_EVENT, refresh);
    };
  }, []);

  const createTeam = useCallback(
    (name: string, emoji: string) => {
      const id = `team-${crypto.randomUUID()}`;
      // members always [] here; real roster data lives in the team-members store
      // and is joined in via getAllTeams().
      const next = [
        ...customTeams,
        { id, name, emoji, basePoints: 0, isCustom: true, members: [] },
      ];
      saveCustomTeams(next);
      setCustomTeams(next);
      return id;
    },
    [customTeams]
  );

  const deleteTeam = useCallback(
    (id: string) => {
      const next = customTeams.filter((t) => t.id !== id);
      saveCustomTeams(next);
      setCustomTeams(next);

      const memberMap = { ...loadTeamMembers() };
      if (memberMap[id]) {
        delete memberMap[id];
        saveTeamMembers(memberMap);
      }

      const chatMap = { ...loadChatMessages() };
      if (chatMap[id]) {
        delete chatMap[id];
        saveChatMessages(chatMap);
      }
    },
    [customTeams]
  );

  return { customTeams, createTeam, deleteTeam, loaded };
}
