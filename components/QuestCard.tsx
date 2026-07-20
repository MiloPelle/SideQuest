import { Quest, QuestTier } from "@/lib/types";

const CATEGORY_STYLE: Record<Quest["category"], { emoji: string; classes: string }> = {
  travel: { emoji: "✈️", classes: "bg-cat-travel-wash text-cat-travel" },
  social: { emoji: "👥", classes: "bg-cat-social-wash text-cat-social" },
  creative: { emoji: "🎨", classes: "bg-cat-creative-wash text-cat-creative" },
  adventure: { emoji: "🧭", classes: "bg-cat-adventure-wash text-cat-adventure" },
  wellness: { emoji: "🌿", classes: "bg-cat-wellness-wash text-cat-wellness" },
  learning: { emoji: "📚", classes: "bg-cat-learning-wash text-cat-learning" },
};

const TIER_LABEL: Partial<Record<QuestTier, string>> = {
  daily: "Today",
  weekly: "This Week",
};

const LOCKED_LABEL: Partial<Record<QuestTier, string>> = {
  daily: "Completed today",
  weekly: "Completed this week",
};

interface QuestCardProps {
  quest: Quest;
  onComplete: () => void;
  onSkip?: () => void;
  justCompleted: boolean;
  tier?: QuestTier;
  awardedPoints?: number;
  locked?: boolean;
  compact?: boolean;
}

export default function QuestCard({
  quest,
  onComplete,
  onSkip,
  justCompleted,
  tier = "regular",
  awardedPoints = quest.points,
  locked = false,
  compact = false,
}: QuestCardProps) {
  const category = CATEGORY_STYLE[quest.category];
  const tierLabel = TIER_LABEL[tier];

  return (
    <div
      className={`w-full ${compact ? "" : "max-w-md"} animate-[crossfade-in_250ms_cubic-bezier(0.16,1,0.3,1)_both] rounded-card border border-border bg-surface-raised ${compact ? "p-4" : "p-6"}`}
    >
      <div className="mb-4 flex items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className={`rounded-full px-3 py-1 text-xs font-semibold ${category.classes}`}>
            {category.emoji} {quest.category}
          </span>
          {tierLabel ? (
            <span className="rounded-full bg-accent-wash px-3 py-1 text-xs font-semibold text-accent">
              {tierLabel}
            </span>
          ) : null}
        </div>
        <span className="font-mono text-sm font-semibold tabular-nums text-accent">
          {awardedPoints} pts
        </span>
      </div>

      <h2 className="mb-2 text-xl font-bold text-ink">{quest.title}</h2>
      <p className="mb-6 text-sm text-ink-muted">{quest.description}</p>

      {justCompleted ? (
        <div className="animate-[fade-in-scale_200ms_cubic-bezier(0.16,1,0.3,1)_both] rounded-control bg-success-wash px-4 py-3 text-center text-sm font-semibold text-success">
          Quest complete! +{awardedPoints} pts
        </div>
      ) : locked ? (
        <div className="rounded-control border border-border px-4 py-2 text-center text-sm font-semibold text-ink-muted">
          {LOCKED_LABEL[tier]}
        </div>
      ) : (
        <div className="flex gap-3">
          <button
            onClick={onComplete}
            className="flex-1 rounded-control bg-accent px-4 py-2 text-sm font-semibold text-accent-content transition-[background-color,transform] duration-150 hover:bg-accent-strong active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface-raised"
          >
            Complete
          </button>
          {onSkip ? (
            <button
              onClick={onSkip}
              className="flex-1 rounded-control border border-border px-4 py-2 text-sm font-semibold text-ink transition-[background-color,transform] duration-150 hover:bg-accent-wash active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface-raised"
            >
              New Quest
            </button>
          ) : null}
        </div>
      )}
    </div>
  );
}
