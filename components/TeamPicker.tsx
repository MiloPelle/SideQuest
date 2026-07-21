"use client";

import { useState } from "react";
import { Team } from "@/lib/types";

interface TeamPickerProps {
  teams: Team[];
  currentTeamId: string;
  onSelect: (id: string) => void;
  onCreate: (name: string, emoji: string) => void;
  onDelete: (id: string) => void;
}

export default function TeamPicker({
  teams,
  currentTeamId,
  onSelect,
  onCreate,
  onDelete,
}: TeamPickerProps) {
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [emoji, setEmoji] = useState("");

  function handleCreate() {
    const trimmedName = name.trim();
    const trimmedEmoji = emoji.trim();
    if (!trimmedName || !trimmedEmoji) return;
    onCreate(trimmedName, trimmedEmoji);
    setName("");
    setEmoji("");
    setCreating(false);
  }

  function handleDelete(e: React.MouseEvent, id: string) {
    e.stopPropagation();
    if (window.confirm("Delete this team? Its roster and chat history will be lost.")) {
      onDelete(id);
    }
  }

  return (
    <div className="grid w-full max-w-md grid-cols-2 gap-3">
      {teams.map((team) => (
        <button
          key={team.id}
          onClick={() => onSelect(team.id)}
          className={`relative rounded-card border-4 p-4 text-left transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface ${
            team.id === currentTeamId
              ? "border-accent bg-accent-wash"
              : "border-border bg-surface-raised hover:bg-accent-wash"
          }`}
        >
          {team.isCustom ? (
            <span
              onClick={(e) => handleDelete(e, team.id)}
              role="button"
              tabIndex={0}
              aria-label={`Delete ${team.name}`}
              className="absolute right-2 top-2 border-2 border-border bg-surface px-1.5 py-0.5 text-xs font-bold text-ink-muted hover:text-ink"
            >
              ×
            </span>
          ) : null}
          <div className="text-xl">{team.emoji}</div>
          <div className="mt-1 text-sm font-semibold text-ink">{team.name}</div>
        </button>
      ))}

      {creating ? (
        <div className="col-span-2 flex flex-col gap-2 border-4 border-border bg-surface-raised p-4">
          <input
            value={emoji}
            onChange={(e) => setEmoji(e.target.value)}
            placeholder="Emoji"
            maxLength={4}
            className="border-2 border-border bg-surface px-2 py-1 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          />
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Team name"
            maxLength={24}
            className="border-2 border-border bg-surface px-2 py-1 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          />
          <div className="flex gap-2">
            <button
              onClick={handleCreate}
              className="flex-1 border-2 border-border bg-accent px-3 py-1.5 text-sm font-semibold text-accent-content shadow-[3px_3px_0_var(--ink-950)] transition-transform duration-150 active:translate-x-[3px] active:translate-y-[3px] active:shadow-none"
            >
              Create
            </button>
            <button
              onClick={() => setCreating(false)}
              className="flex-1 border-2 border-border bg-surface px-3 py-1.5 text-sm font-semibold text-ink shadow-[3px_3px_0_var(--ink-950)] transition-transform duration-150 active:translate-x-[3px] active:translate-y-[3px] active:shadow-none"
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <button
          onClick={() => setCreating(true)}
          className="col-span-2 border-4 border-dashed border-border bg-surface px-4 py-3 text-sm font-semibold text-ink-muted hover:text-ink"
        >
          + Create team
        </button>
      )}
    </div>
  );
}
