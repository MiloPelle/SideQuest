"use client";

import { useEffect, useState } from "react";
import QuestCard from "@/components/QuestCard";
import { getRegularPool, pickRandomQuest } from "@/lib/quests";
import { Quest } from "@/lib/types";
import { usePoints } from "@/hooks/usePoints";

export default function Home() {
  const [quest, setQuest] = useState<Quest | null>(null);
  const [justCompleted, setJustCompleted] = useState(false);
  const { addCompletion } = usePoints();

  useEffect(() => {
    // Random must run client-only: picking it during render would mismatch SSR output.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setQuest(pickRandomQuest(getRegularPool(new Date())));
  }, []);

  function nextQuest(excludeId?: string) {
    setJustCompleted(false);
    setQuest(pickRandomQuest(getRegularPool(new Date()), excludeId));
  }

  function handleComplete() {
    if (!quest) return;
    addCompletion(quest);
    setJustCompleted(true);
    setTimeout(() => nextQuest(quest.id), 1400);
  }

  function handleSkip() {
    nextQuest(quest?.id);
  }

  return (
    <div className="flex w-full flex-1 flex-col items-center gap-6">
      <div className="text-center">
        <h1 className="text-2xl font-bold tracking-tight text-ink">Bored? Here&apos;s your quest.</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Complete it to earn points and climb the leaderboard.
        </p>
      </div>

      {quest ? (
        <QuestCard
          key={quest.id}
          quest={quest}
          onComplete={handleComplete}
          onSkip={handleSkip}
          justCompleted={justCompleted}
        />
      ) : (
        <div className="h-64 w-full max-w-md animate-pulse rounded-card border-4 border-border bg-surface-raised" />
      )}
    </div>
  );
}
