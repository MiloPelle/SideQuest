"use client";

import { useState } from "react";
import { ChatFeedEntry } from "@/lib/chat";

interface TeamChatProps {
  feed: ChatFeedEntry[];
  onSend: (text: string) => void;
}

export default function TeamChat({ feed, onSend }: TeamChatProps) {
  const [text, setText] = useState("");

  function handleSend() {
    const trimmed = text.trim();
    if (!trimmed) return;
    onSend(trimmed);
    setText("");
  }

  return (
    <div className="w-full max-w-md border-4 border-border bg-surface-raised p-4">
      <h2 className="font-pixel text-[11px] tracking-wide text-ink">Team chat</h2>
      <ul className="mt-3 flex max-h-64 flex-col gap-2 overflow-y-auto">
        {feed.map((entry) => (
          <li key={entry.id} className="text-sm text-ink">
            {entry.kind === "message" ? (
              <span className="font-semibold text-accent">{entry.author}: </span>
            ) : null}
            {entry.text}
          </li>
        ))}
        {feed.length === 0 ? (
          <li className="text-sm text-ink-muted">No messages yet.</li>
        ) : null}
      </ul>

      <div className="mt-3 flex gap-2">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") handleSend();
          }}
          placeholder="Say something to your team"
          maxLength={200}
          className="flex-1 border-2 border-border bg-surface px-2 py-1 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        />
        <button
          onClick={handleSend}
          className="border-2 border-border bg-accent px-3 py-1.5 text-sm font-semibold text-accent-content shadow-[3px_3px_0_var(--ink-950)] transition-transform duration-150 active:translate-x-[3px] active:translate-y-[3px] active:shadow-none"
        >
          Send
        </button>
      </div>
    </div>
  );
}
