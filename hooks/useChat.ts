"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ChatMessage } from "@/lib/types";
import {
  loadChatMessages,
  saveChatMessages,
  CHAT_KEY,
  CHAT_CHANGED_EVENT,
} from "@/lib/storage";

export function useChat(teamId: string) {
  const [chatMap, setChatMap] = useState<Record<string, ChatMessage[]>>({});
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setChatMap(loadChatMessages());
    setLoaded(true);

    function refresh() {
      setChatMap(loadChatMessages());
    }
    function onStorage(e: StorageEvent) {
      if (e.key === CHAT_KEY) refresh();
    }
    window.addEventListener("storage", onStorage);
    window.addEventListener(CHAT_CHANGED_EVENT, refresh);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(CHAT_CHANGED_EVENT, refresh);
    };
  }, []);

  const messages = useMemo(() => chatMap[teamId] ?? [], [chatMap, teamId]);

  const sendMessage = useCallback(
    (text: string) => {
      const message: ChatMessage = {
        id: `chat-${crypto.randomUUID()}`,
        teamId,
        text,
        sentAt: new Date().toISOString(),
      };
      const next = { ...chatMap, [teamId]: [...messages, message] };
      saveChatMessages(next);
      setChatMap(next);
    },
    [chatMap, messages, teamId]
  );

  return { messages, sendMessage, loaded };
}
