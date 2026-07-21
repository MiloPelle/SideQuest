import { Player, CharacterAppearance } from "@/lib/types";
import CharacterFaceIcon from "./CharacterFaceIcon";

interface LeaderboardListProps {
  players: Player[];
  yourAppearance: CharacterAppearance;
  yourHatItemId: string | null;
}

export default function LeaderboardList({ players, yourAppearance, yourHatItemId }: LeaderboardListProps) {
  return (
    <ol className="w-full max-w-md divide-y-2 divide-border overflow-hidden rounded-card border-4 border-border bg-surface-raised">
      {players.map((player, index) => (
        <li
          key={player.id}
          style={{ animationDelay: `${Math.min(index, 6) * 45}ms` }}
          className={`flex animate-[row-in_280ms_cubic-bezier(0.16,1,0.3,1)_both] items-center gap-3 px-4 py-3 ${
            player.isCurrentUser ? "bg-accent-wash" : ""
          }`}
        >
          <span
            className={`w-6 font-mono text-sm tabular-nums ${
              index === 0 ? "font-bold text-accent" : "font-semibold text-ink-muted"
            }`}
          >
            {index + 1}
          </span>
          {player.isCurrentUser ? (
            <CharacterFaceIcon appearance={yourAppearance} hatItemId={yourHatItemId} />
          ) : (
            <span className="text-xl">{player.avatar}</span>
          )}
          <span className="flex-1 text-sm font-semibold text-ink">{player.name}</span>
          <span className="font-mono text-sm font-bold tabular-nums text-accent">
            {player.points} pts
          </span>
        </li>
      ))}
    </ol>
  );
}
