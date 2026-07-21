"use client";

import { useMemo, useState } from "react";
import { useTeam } from "@/hooks/useTeam";
import { usePoints } from "@/hooks/usePoints";
import { useCustomTeams } from "@/hooks/useCustomTeams";
import { useTeamMembers } from "@/hooks/useTeamMembers";
import { useChat } from "@/hooks/useChat";
import { useProfile } from "@/hooks/useProfile";
import { getTeamLeaderboard } from "@/lib/teamLeaderboard";
import { getAllTeams, DEFAULT_TEAM_ID } from "@/lib/teams";
import { getTeamExclusiveQuest, awardedPointsFor, getDateKey } from "@/lib/quests";
import { isCompletedInPeriod } from "@/lib/completions";
import { getChatFeed } from "@/lib/chat";
import TeamLeaderboardList from "@/components/TeamLeaderboardList";
import TeamPicker from "@/components/TeamPicker";
import TeamRoster from "@/components/TeamRoster";
import TeamChat from "@/components/TeamChat";
import QuestCard from "@/components/QuestCard";

export default function TeamsPage() {
  const { teamId, selectTeam, loaded: teamLoaded } = useTeam();
  const { totalPoints, completions, addCompletion, loaded: pointsLoaded } = usePoints();
  const { customTeams, createTeam, deleteTeam, loaded: customTeamsLoaded } = useCustomTeams();
  const { memberMap, addMember, loaded: membersLoaded } = useTeamMembers();
  const { messages, sendMessage, loaded: chatLoaded } = useChat(teamId);
  const { profile, loaded: profileLoaded } = useProfile();
  const [justCompletedTeamQuest, setJustCompletedTeamQuest] = useState(false);

  const loaded = teamLoaded && pointsLoaded && customTeamsLoaded && membersLoaded && chatLoaded && profileLoaded;
  const now = new Date();

  const allTeams = useMemo(
    () => getAllTeams(customTeams, memberMap),
    [customTeams, memberMap]
  );
  const standings = loaded ? getTeamLeaderboard(allTeams, teamId, totalPoints, now) : [];
  const currentTeam = allTeams.find((t) => t.id === teamId);
  const members = memberMap[teamId] ?? [];

  const teamQuest = getTeamExclusiveQuest(teamId, now);
  const dateKey = getDateKey(now);
  const teamPeriodKey = `${teamId}:${dateKey}`;
  const teamQuestLocked = isCompletedInPeriod(completions, teamQuest.id, "team", teamPeriodKey);
  const chatFeed = loaded ? getChatFeed(messages, members, now, profile.name) : [];

  function handleCreateTeam(name: string, emoji: string) {
    const id = createTeam(name, emoji);
    selectTeam(id);
  }

  function handleDeleteTeam(id: string) {
    deleteTeam(id);
    if (teamId === id) {
      selectTeam(DEFAULT_TEAM_ID);
    }
  }

  function handleCompleteTeamQuest() {
    addCompletion(teamQuest, "team", teamPeriodKey);
    setJustCompletedTeamQuest(true);
    setTimeout(() => setJustCompletedTeamQuest(false), 1600);
  }

  return (
    <div className="flex w-full flex-1 flex-col items-center gap-6">
      <div className="text-center">
        <h1 className="font-pixel text-base tracking-wide text-ink">Teams</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Pick a team. Your points count toward its total.
        </p>
      </div>

      <TeamPicker
        teams={allTeams}
        currentTeamId={teamId}
        onSelect={selectTeam}
        onCreate={handleCreateTeam}
        onDelete={handleDeleteTeam}
      />

      {loaded ? (
        <TeamLeaderboardList teams={standings} />
      ) : (
        <div className="h-48 w-full max-w-md animate-pulse rounded-card border-4 border-border bg-surface-raised" />
      )}

      {loaded && currentTeam ? (
        <>
          <QuestCard
            quest={teamQuest}
            tier="team"
            awardedPoints={awardedPointsFor(teamQuest, "team")}
            onComplete={handleCompleteTeamQuest}
            justCompleted={justCompletedTeamQuest}
            locked={teamQuestLocked}
            compact
          />

          <TeamRoster members={members} onAddMember={(name, emoji) => addMember(teamId, name, emoji)} now={now} />

          <TeamChat feed={chatFeed} onSend={sendMessage} />
        </>
      ) : null}
    </div>
  );
}
