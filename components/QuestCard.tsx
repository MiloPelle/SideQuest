import { Quest, QuestTier } from "@/lib/types";

const CATEGORY_STYLE: Record<Quest["category"], { emoji: string; classes: string }> = {
  travel: { emoji: "✈️", classes: "border-cat-travel bg-cat-travel-wash text-cat-travel" },
  social: { emoji: "👥", classes: "border-cat-social bg-cat-social-wash text-cat-social" },
  creative: { emoji: "🎨", classes: "border-cat-creative bg-cat-creative-wash text-cat-creative" },
  adventure: { emoji: "🧭", classes: "border-cat-adventure bg-cat-adventure-wash text-cat-adventure" },
  wellness: { emoji: "🌿", classes: "border-cat-wellness bg-cat-wellness-wash text-cat-wellness" },
  learning: { emoji: "📚", classes: "border-cat-learning bg-cat-learning-wash text-cat-learning" },
};

const TIER_LABEL: Partial<Record<QuestTier, string>> = {
  daily: "Today",
  weekly: "This Week",
  team: "Team",
};

const LOCKED_LABEL: Partial<Record<QuestTier, string>> = {
  daily: "Completed today",
  weekly: "Completed this week",
  team: "Completed today for the team",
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
  const isExclusive = tier !== "regular";
  const shakeStyle = justCompleted
    ? {
        animation: isExclusive
          ? "screen-shake-big 350ms ease-out both"
          : "screen-shake 250ms ease-out both",
      }
    : undefined;

  return (
    <div
      style={shakeStyle}
      className={`w-full ${compact ? "" : "max-w-md"} animate-[crossfade-in_250ms_cubic-bezier(0.16,1,0.3,1)_both] border-4 border-border bg-surface-raised ${compact ? "p-4" : "p-6"}`}
    >
      <div className="mb-4 flex items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className={`border-2 px-2 py-1 text-xs font-semibold ${category.classes}`}>
            {category.emoji} {quest.category}
          </span>
          {tierLabel ? (
            <span className="border-2 border-exclusive bg-exclusive-wash px-2 py-1 text-xs font-semibold text-exclusive">
              {tierLabel}
            </span>
          ) : null}
        </div>
        <span
          className={`whitespace-nowrap font-pixel text-[11px] tabular-nums ${
            isExclusive ? "text-exclusive" : "text-accent"
          }`}
        >
          {awardedPoints} pts
        </span>
      </div>

      <h2 className="mb-2 text-xl font-bold text-ink">{quest.title}</h2>
      <p className="mb-6 text-sm text-ink-muted">{quest.description}</p>

      {justCompleted ? (
        <div className="animate-[fade-in-scale_200ms_cubic-bezier(0.16,1,0.3,1)_both] border-2 border-success bg-success-wash px-4 py-3 text-center text-sm font-semibold text-success">
          Quest complete! +{awardedPoints} pts
        </div>
      ) : locked ? (
        <div className="border-2 border-border px-4 py-2 text-center text-sm font-semibold text-ink-muted">
          {LOCKED_LABEL[tier]}
        </div>
      ) : (
        <div className="flex gap-3">
          <button
            onClick={onComplete}
            className="flex-1 border-2 border-border bg-accent px-4 py-2 text-sm font-semibold text-accent-content shadow-[3px_3px_0_var(--ink-950)] transition-transform duration-150 hover:bg-accent-strong active:translate-x-[3px] active:translate-y-[3px] active:shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface-raised"
          >
            Complete
          </button>
          {onSkip ? (
            <button
              onClick={onSkip}
              className="flex-1 border-2 border-border bg-surface-raised px-4 py-2 text-sm font-semibold text-ink shadow-[3px_3px_0_var(--ink-950)] transition-transform duration-150 hover:bg-accent-wash active:translate-x-[3px] active:translate-y-[3px] active:shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface-raised"
            >
              New Quest
            </button>
          ) : null}
        </div>
      )}
    </div>
  );
}
