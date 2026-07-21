"use client";

import { useState } from "react";
import { TeamMember } from "@/lib/types";
import { memberContribution } from "@/lib/teamMembers";

interface TeamRosterProps {
  members: TeamMember[];
  onAddMember: (name: string, emoji: string) => void;
  now: Date;
}

export default function TeamRoster({ members, onAddMember, now }: TeamRosterProps) {
  const [name, setName] = useState("");
  const [emoji, setEmoji] = useState("");

  function handleAdd() {
    const trimmedName = name.trim();
    const trimmedEmoji = emoji.trim();
    if (!trimmedName || !trimmedEmoji) return;
    onAddMember(trimmedName, trimmedEmoji);
    setName("");
    setEmoji("");
  }

  return (
    <div className="w-full max-w-md border-4 border-border bg-surface-raised p-4">
      <h2 className="font-pixel text-[11px] tracking-wide text-ink">Roster</h2>
      <ul className="mt-3 divide-y-2 divide-border">
        {members.map((member) => (
          <li key={member.id} className="flex items-center gap-3 py-2">
            <span className="text-xl">{member.emoji}</span>
            <span className="flex-1 text-sm font-semibold text-ink">{member.name}</span>
            <span className="font-mono text-sm font-bold tabular-nums text-accent">
              {memberContribution(member, now)} pts
            </span>
          </li>
        ))}
        {members.length === 0 ? (
          <li className="py-2 text-sm text-ink-muted">No teammates yet.</li>
        ) : null}
      </ul>

      <div className="mt-3 flex gap-2">
        <input
          value={emoji}
          onChange={(e) => setEmoji(e.target.value)}
          placeholder="Emoji"
          maxLength={4}
          className="w-20 border-2 border-border bg-surface px-2 py-1 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        />
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Add a teammate"
          maxLength={24}
          className="flex-1 border-2 border-border bg-surface px-2 py-1 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        />
        <button
          onClick={handleAdd}
          className="border-2 border-border bg-accent px-3 py-1.5 text-sm font-semibold text-accent-content shadow-[3px_3px_0_var(--ink-950)] transition-transform duration-150 active:translate-x-[3px] active:translate-y-[3px] active:shadow-none"
        >
          Add
        </button>
      </div>
    </div>
  );
}
