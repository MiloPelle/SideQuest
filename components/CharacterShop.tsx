import { CharacterSlot, EquippedItems, OwnedItem } from "@/lib/types";
import { CHARACTER_ITEMS, CHARACTER_ITEM_COLOR_VAR } from "@/lib/characterItems";

interface CharacterShopProps {
  ownedItems: OwnedItem[];
  equippedItems: EquippedItems;
  spendableBalance: number;
  onEquip: (slot: CharacterSlot, itemId: string | null) => void;
  onPurchase: (itemId: string) => void;
}

const SLOTS: CharacterSlot[] = ["hat", "outfit", "accessory"];

export default function CharacterShop({
  ownedItems,
  equippedItems,
  spendableBalance,
  onEquip,
  onPurchase,
}: CharacterShopProps) {
  const ownedIds = new Set(ownedItems.map((o) => o.itemId));

  return (
    <div className="flex w-full max-w-md flex-col gap-6 border-4 border-border bg-surface-raised p-6">
      <div>
        <h2 className="mb-3 font-pixel text-[11px] text-ink">Customize</h2>
        {SLOTS.map((slot) => {
          const owned = CHARACTER_ITEMS.filter((item) => item.slot === slot && ownedIds.has(item.id));
          return (
            <div key={slot} className="mb-3">
              <p className="mb-1 text-xs font-semibold uppercase text-ink-muted">{slot}</p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onEquip(slot, null)}
                  className={`border-2 px-2 py-1 text-xs font-semibold ${
                    equippedItems[slot] === null ? "border-accent text-accent" : "border-border text-ink-muted"
                  }`}
                >
                  None
                </button>
                {owned.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onEquip(slot, item.id)}
                    style={{ color: CHARACTER_ITEM_COLOR_VAR[item.color] }}
                    className={`border-2 px-2 py-1 text-xs font-semibold ${
                      equippedItems[slot] === item.id ? "border-accent" : "border-border"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
                {owned.length === 0 ? <span className="text-xs text-ink-muted">Nothing owned yet.</span> : null}
              </div>
            </div>
          );
        })}
      </div>

      <div>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-pixel text-[11px] text-ink">Shop</h2>
          <span className="font-mono text-xs font-bold text-accent">{spendableBalance} pts</span>
        </div>
        <div className="flex flex-col gap-2">
          {CHARACTER_ITEMS.filter((item) => item.unlockSource === "shop" && !ownedIds.has(item.id)).map((item) => (
            <div key={item.id} className="flex items-center justify-between border-2 border-border px-3 py-2">
              <span className="text-sm font-semibold" style={{ color: CHARACTER_ITEM_COLOR_VAR[item.color] }}>
                {item.label}
              </span>
              <button
                type="button"
                disabled={spendableBalance < item.cost}
                onClick={() => onPurchase(item.id)}
                className="border-2 border-border bg-accent px-3 py-1 text-xs font-semibold text-accent-content disabled:cursor-not-allowed disabled:opacity-40"
              >
                Buy · {item.cost} pts
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
