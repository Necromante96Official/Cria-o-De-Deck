import type { Card, PowerTier, SelectableTier } from "../types/card.ts";

/** Peso de raridade para poder do deck: N=1 R=2 SR=3 UR=4 */
export function deckRarityWeight(raridade: string): number {
  switch (raridade) {
    case "UR":
      return 4;
    case "SR":
      return 3;
    case "R":
      return 2;
    case "N":
    default:
      return 1;
  }
}

/**
 * Peso de corpo (mandante = ATK). Não-monstro = 0.
 * ≤1000→1, 1001–1600→2, 1601–2000→3, 2001–2500→4,
 * 2501–3500→5, 3501–4000→6, ≥4001→7
 */
export function deckBodyWeight(card: Card): number {
  if (card.card_type !== "Monster") return 0;
  const atk = Number.parseInt(card.atk || "0", 10) || 0;
  if (atk >= 4001) return 7;
  if (atk >= 3501) return 6;
  if (atk >= 2501) return 5;
  if (atk >= 2001) return 4;
  if (atk >= 1601) return 3;
  if (atk >= 1001) return 2;
  return 1;
}

/** Normaliza texto de efeito para chave estável */
export function normalizeEffectText(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function effectTextKey(desc_pt: string): string {
  return normalizeEffectText(desc_pt);
}

/**
 * Converte tier de efeito T3/T4/T5 → peso de deck 1/2/3.
 */
export function effectTierToDeckWeight(tier: 3 | 4 | 5): number {
  if (tier === 5) return 3;
  if (tier === 4) return 2;
  return 1;
}

/**
 * Peso de efeito para poder do deck: T3→1, T4→2, T5→3 (0 se sem efeito).
 * Manual (effect-tiers.json) tem prioridade.
 */
export function deckEffectWeight(
  card: Card,
  manualTier?: PowerTier | null,
): number {
  if (!card.has_effect) return 0;
  if (manualTier === 3 || manualTier === 4 || manualTier === 5) {
    return effectTierToDeckWeight(manualTier);
  }
  const w = card.effect_weight || 1;
  if (w >= 5) return 3;
  if (w >= 4) return 2;
  if (w >= 3) return 1;
  if (card.effect_tags?.includes("vanilla")) return 0;
  return 1;
}

/** Poder da carta: raridade + efeito_remap + corpo */
export function cardDeckPower(
  card: Card,
  manualEffectTier?: PowerTier | null,
): number {
  return (
    deckRarityWeight(card.raridade) +
    deckEffectWeight(card, manualEffectTier) +
    deckBodyWeight(card)
  );
}

export function deckTotalPower(
  entries: Array<{ slug: string; copies: number }>,
  bySlug: Map<string, Card>,
  manualByEffectKey?: Map<string, PowerTier>,
): number {
  let sum = 0;
  for (const e of entries) {
    const c = bySlug.get(e.slug);
    if (!c) continue;
    let manual: PowerTier | null = null;
    if (manualByEffectKey && c.desc_pt) {
      const k = effectTextKey(c.desc_pt);
      manual = manualByEffectKey.get(k) ?? null;
    }
    sum += cardDeckPower(c, manual) * e.copies;
  }
  return sum;
}

export interface PowerBand {
  min: number;
  max: number | null; // null = sem tecto
}

/**
 * Bandas recalibradas para raridade+efeito_remap+corpo
 * (máx. teórico ~14/carta; escala ~1.2× face à fórmula antiga raridade+efeito 3–5).
 */
export function powerBandForTier(tier: SelectableTier): PowerBand {
  if (tier === 3) return { min: 170, max: 250 };
  if (tier === 4) return { min: 260, max: 360 };
  return { min: 380, max: null };
}

export function powerInBand(total: number, band: PowerBand): boolean {
  if (total < band.min) return false;
  if (band.max != null && total > band.max) return false;
  return true;
}
