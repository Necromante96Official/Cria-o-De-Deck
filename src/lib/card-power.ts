import type { Card, PowerTier, SelectableTier } from "../types/card.ts";
import { cardHasRealEffect } from "./effect-analyzer.ts";

function asEffectTier(t: PowerTier | 3 | 4 | 5 | null | undefined): 3 | 4 | 5 | null {
  if (t === 3 || t === 4 || t === 5) return t;
  return null;
}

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

/** ATK/DEF relevantes para gate de combate T5 */
export function combatStats(card: Card): { atk: number; def: number; peak: number } {
  const atk = Number.parseInt(card.atk || "0", 10) || 0;
  const def = Number.parseInt(card.def || "0", 10) || 0;
  return { atk, def, peak: Math.max(atk, def) };
}

/**
 * Corpo suficiente para efeitos de pressão (direto, multiataque, etc.) contarem como T5.
 * ATK ≥ 2000 ou DEF ≥ 2000 (ou corpo ATK faixa ≥4).
 */
export function bodyQualifiesForCombatT5(card: Card): boolean {
  if (card.card_type !== "Monster") return true;
  const { atk, def, peak } = combatStats(card);
  if (atk >= 2000 || def >= 2000) return true;
  if (peak >= 2000) return true;
  return deckBodyWeight(card) >= 4;
}

/** Tags cujo T5 depende do corpo do monstro */
export const BODY_GATED_COMBAT_TAGS = [
  "direct_attack",
  "multi_attack",
  "triple_attack",
  "piercing_pressure",
  "attack_boost_high",
  "burn_direct",
  "burn_recurring",
] as const;

/** Tags que são T5 sem depender de ATK/DEF */
export const UNCONDITIONAL_T5_TAGS = [
  "win_condition",
  "virus_wipe",
  "divine_beast",
  "board_wipe",
  "backrow_wipe",
] as const;

export function hasBodyGatedCombatEffect(card: Card): boolean {
  const tags = card.effect_tags || [];
  if (BODY_GATED_COMBAT_TAGS.some((t) => tags.includes(t))) return true;
  const text = (card.desc_pt || "").toLowerCase();
  if (!/efeito:/i.test(text)) return false;
  return (
    /ataque direto|ignora o monstro|ataca (o )?lp diretamente|dois ataques|tr[eê]s ataques|attack twice|attacks? (twice|three|3) times|dano perfurante|piercing|atravessa.*(defesa|defense)|ganha (1000|1500|2000|2500|3000)|aumenta.{0,30}(1000|1500|2000|2500|3000)|cause (1000|1500|2000) de dano|inflict (1000|1500|2000)/i.test(
      text,
    )
  );
}

export function hasUnconditionalT5Signal(card: Card): boolean {
  const tags = card.effect_tags || [];
  if (tags.includes("win_condition") || tags.includes("virus_wipe") || tags.includes("divine_beast")) {
    return true;
  }
  const text = (card.desc_pt || "").toLowerCase();
  return /ganha o duelo|voc[eê] vence|crush card|este deus|obelisk|slifer|incluindo monstros imunes|destr[oó]i todos os monstros|remova do jogo todas as cartas monstro|destrua todas as cartas (spell|trap|magia|armadilha)/i.test(
    text,
  );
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
 * Tier efetivo da carta: efeitos de pressão (direto, 2/3 atk, perfurante,
 * buff≥1000, burn alto) só entram em T5 com ATK/DEF alto no monstro.
 * Wipe/vírus/Deuses/win con permanecem T5 incondicional.
 */
export function resolveCardEffectTier(
  card: Card,
  manualTier?: PowerTier | 3 | 4 | 5 | null,
): 3 | 4 | 5 | null {
  if (!cardHasRealEffect(card)) return null;

  let base: 3 | 4 | 5 | null = asEffectTier(manualTier);

  if (base == null) {
    const w = card.effect_weight || 1;
    if (w >= 5) base = 5;
    else if (w >= 4) base = 4;
    else if (w >= 3) base = 3;
    else base = 3;
  }

  if (hasUnconditionalT5Signal(card)) {
    return 5;
  }

  if (hasBodyGatedCombatEffect(card)) {
    if (card.card_type !== "Monster") return 5;
    return bodyQualifiesForCombatT5(card) ? 5 : 4;
  }

  return base;
}

/**
 * Peso de efeito para poder do deck: T3→1, T4→2, T5→3 (0 se sem efeito).
 * Aplica gate de corpo em efeitos de pressão de combate.
 */
export function deckEffectWeight(
  card: Card,
  manualTier?: PowerTier | 3 | 4 | 5 | null,
): number {
  if (!cardHasRealEffect(card)) return 0;
  if (card.effect_tags?.includes("vanilla")) return 0;
  const tier = resolveCardEffectTier(card, manualTier);
  if (tier == null) return 1;
  return effectTierToDeckWeight(tier);
}

/** Poder da carta: raridade + efeito_remap + corpo */
export function cardDeckPower(
  card: Card,
  manualEffectTier?: PowerTier | 3 | 4 | 5 | null,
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
  manualByEffectKey?: Map<string, PowerTier | 3 | 4 | 5>,
): number {
  let sum = 0;
  for (const e of entries) {
    const c = bySlug.get(e.slug);
    if (!c) continue;
    let manual: PowerTier | 3 | 4 | 5 | null = null;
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
 * Bandas de poder total do deck (40 cartas), escala raridade+efeito+corpo.
 * Mediano ≈ cartas 4–6; Hard ≈ 7–9; Ultra Hard ≈ 9+.
 */
export function powerBandForTier(tier: SelectableTier): PowerBand {
  if (tier === 3) return { min: 170, max: 250 };
  if (tier === 4) return { min: 270, max: 350 };
  return { min: 360, max: null };
}

/** Faixas de poder unitário usadas no foco da geração */
export function unitPowerFocusRange(tier: SelectableTier): { min: number; max: number | null } {
  if (tier === 3) return { min: 3, max: 7 };
  if (tier === 4) return { min: 7, max: 10 };
  return { min: 9, max: null };
}

export function powerInBand(total: number, band: PowerBand): boolean {
  if (total < band.min) return false;
  if (band.max != null && total > band.max) return false;
  return true;
}
