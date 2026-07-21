"use client";

import LeaderboardList from "@/components/LeaderboardList";
import { getLeaderboard } from "@/lib/leaderboard";
import { usePoints } from "@/hooks/usePoints";
import { useProfile } from "@/hooks/useProfile";
import { useCharacter } from "@/hooks/useCharacter";

export default function LeaderboardPage() {
  const { totalPoints, loaded } = usePoints();
  const { profile, loaded: profileLoaded } = useProfile();
  const { appearance, equippedItems, loaded: characterLoaded } = useCharacter();
  const players = getLeaderboard(totalPoints, profile.name);
  const allLoaded = loaded && profileLoaded && characterLoaded;

  return (
    <div className="flex w-full flex-1 flex-col items-center gap-6">
      <div className="text-center">
        <h1 className="font-pixel text-base tracking-wide text-ink">Leaderboard</h1>
        <p className="mt-1 text-sm text-ink-muted">
          See how you stack up against everyone else.
        </p>
      </div>

      {allLoaded ? (
        <LeaderboardList players={players} yourAppearance={appearance} yourHatItemId={equippedItems.hat} />
      ) : (
        <div className="h-64 w-full max-w-md animate-pulse rounded-card border-4 border-border bg-surface-raised" />
      )}
    </div>
  );
}
