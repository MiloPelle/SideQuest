"use client";

import { useEffect, useMemo } from "react";
import { useProfile } from "@/hooks/useProfile";
import { usePoints } from "@/hooks/usePoints";
import { useTeam } from "@/hooks/useTeam";
import { useCustomTeams } from "@/hooks/useCustomTeams";
import { useTeamMembers } from "@/hooks/useTeamMembers";
import { useCharacter } from "@/hooks/useCharacter";
import { useAchievements } from "@/hooks/useAchievements";
import { getAllTeams } from "@/lib/teams";
import { getLeaderboard } from "@/lib/leaderboard";
import { getLevelInfo } from "@/lib/leveling";
import { getCategoryPoints } from "@/lib/categoryStats";
import { getHeatmapWeeks } from "@/lib/heatmap";
import { getSpendableBalance } from "@/lib/wallet";
import IdentityPanel from "@/components/IdentityPanel";
import StatsPanel from "@/components/StatsPanel";
import RadarChart from "@/components/RadarChart";
import AchievementsSection from "@/components/AchievementsSection";
import CharacterShop from "@/components/CharacterShop";

export default function ProfilePage() {
  const { profile, updateProfile, loaded: profileLoaded } = useProfile();
  const { totalPoints, completions, loaded: pointsLoaded } = usePoints();
  const { teamId, loaded: teamLoaded } = useTeam();
  const { customTeams, loaded: customTeamsLoaded } = useCustomTeams();
  const { memberMap, loaded: membersLoaded } = useTeamMembers();
  const character = useCharacter();
  const achievements = useAchievements(completions, totalPoints);

  const loaded =
    profileLoaded &&
    pointsLoaded &&
    teamLoaded &&
    customTeamsLoaded &&
    membersLoaded &&
    character.loaded &&
    achievements.loaded;

  const allTeams = useMemo(() => getAllTeams(customTeams, memberMap), [customTeams, memberMap]);
  const team = allTeams.find((t) => t.id === teamId);
  const players = getLeaderboard(totalPoints, profile.name);
  const levelInfo = getLevelInfo(totalPoints);
  const categoryPoints = getCategoryPoints(completions);
  const heatmapWeeks = getHeatmapWeeks(completions, new Date());
  const spendableBalance = getSpendableBalance(totalPoints, character.ownedItems);

  const newlyEarnedIds = achievements.newlyEarned.map((a) => a.id).join(",");

  useEffect(() => {
    if (!loaded || newlyEarnedIds === "") return;
    const grantIds = achievements.newlyEarned
      .filter((a) => a.grantsItemId)
      .map((a) => a.grantsItemId!);
    if (grantIds.length > 0) character.grantItems(grantIds);
    achievements.markSeen(achievements.newlyEarned.map((a) => a.id));
    // newlyEarnedIds is the stable primitive key for this effect; achievements/character
    // are recreated every render, so including them would refire on every render instead.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded, newlyEarnedIds]);

  if (!loaded) {
    return (
      <div className="flex w-full flex-1 flex-col items-center gap-6">
        <div className="h-64 w-full max-w-md animate-pulse rounded-card border-4 border-border bg-surface-raised" />
      </div>
    );
  }

  return (
    <div className="flex w-full flex-1 flex-col items-center gap-6">
      <div className="text-center">
        <h1 className="font-pixel text-base tracking-wide text-ink">Profile</h1>
        <p className="mt-1 text-sm text-ink-muted">Your identity, stats, and achievements.</p>
      </div>

      <IdentityPanel
        profile={profile}
        onUpdateProfile={updateProfile}
        appearance={character.appearance}
        onUpdateAppearance={character.updateAppearance}
        equippedItems={character.equippedItems}
      />

      <StatsPanel players={players} team={team} levelInfo={levelInfo} />

      <RadarChart points={categoryPoints} />

      <AchievementsSection
        earned={achievements.earned}
        heatmapWeeks={heatmapWeeks}
        justUnlockedIds={achievements.newlyEarned.map((a) => a.id)}
      />

      <CharacterShop
        ownedItems={character.ownedItems}
        equippedItems={character.equippedItems}
        spendableBalance={spendableBalance}
        onEquip={character.equipItem}
        onPurchase={character.purchaseItem}
      />
    </div>
  );
}
