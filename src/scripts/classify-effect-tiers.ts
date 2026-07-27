/**
 * Classifica todos os efeitos únicos (desc_pt) em T3 / T4 / T5
 * e grava data/effect-tiers.json + relatório legível.
 *
 * Critérios (Forbidden Legacy / poder do deck):
 * - T5: wipe/vírus/win/Deuses/imunidade ampla; e pressão de combate
 *       (direto, 2/3 atk, perfurante, buff≥1000, burn alto) — no runtime
 *       monstro só conta T5 se ATK/DEF ≥ 2000 (ver resolveCardEffectTier)
 * - T4: remoção forte, equip explosivo, lock, burn médio, imunidade parcial
 * - T3: buffs leves, wipes tribais, cura LP, remoção condicional, utilitário
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { effectTextKey } from "../lib/card-power.ts";
import { cardHasRealEffect, isRealEffectText } from "../lib/effect-analyzer.ts";
import { CARDS_JSON, DATA_DIR, EFFECT_TIERS_JSON } from "../lib/paths.ts";
import type { CardsInventory, EffectTiersFile } from "../types/card.ts";

type Tier = 3 | 4 | 5;

interface EffectRow {
  key: string;
  text: string;
  count: number;
  slugs: string[];
  tags: string[];
  heuristicWeight: number;
  tier: Tier;
  reason: string;
}

function classify(
  text: string,
  tags: string[],
  heuristicWeight: number,
): { tier: Tier; reason: string } {
  // Lore / materiais sem efeito mecânico nunca entram na tabela de tiers
  if (!isRealEffectText(text)) {
    return { tier: 3, reason: "SKIP_NOT_REAL_EFFECT" };
  }
  const t = text.toLowerCase();
  const tagSet = new Set(tags);

  // —— T5 inequívoco ——
  if (tagSet.has("win_condition") || /ganha o duelo|voc[eê] vence|win the duel/i.test(t)) {
    return { tier: 5, reason: "condição de vitória" };
  }
  if (
    /crush card|v[ií]rus.*1500|monstros com (atk|ataque|poder).{0,20}1500|1500 ou mais/i.test(t) ||
    (tagSet.has("virus_wipe") && /1500|crush|v[ií]rus/i.test(t))
  ) {
    return { tier: 5, reason: "vírus / wipe por ATK na mão" };
  }
  if (
    tagSet.has("divine_beast") ||
    /deus eg[ií]pcio|obelisk|slifer|winged dragon of ra|drag[aã]o alado de r[aá]|este deus|quando este deus|\bra\b ganha|pague lp at[eé].*1 lp/i.test(
      t,
    )
  ) {
    return { tier: 5, reason: "efeito de Deus / Divine-Beast" };
  }
  if (tagSet.has("triple_attack") || /tr[eê]s ataques|attacks? (three|3) times/i.test(t)) {
    return { tier: 5, reason: "três ataques (T5 se ATK/DEF alto)" };
  }

  // Flavor sem mecânica já foi filtrado por isRealEffectText
  // Textos reais sem keyword "EFEITO:" (ex.: nome contínuo) seguem abaixo

  // Pressão de combate → T5-base (runtime aplica gate de corpo no monstro)
  if (tagSet.has("multi_attack") || /dois ataques|attack twice|attacks? twice/i.test(t)) {
    return { tier: 5, reason: "dois ataques (T5 se ATK/DEF alto)" };
  }
  if (
    tagSet.has("direct_attack") ||
    /ataque direto|ignora o monstro|ataca (o )?lp diretamente|attack (your opponent )?directly/i.test(t)
  ) {
    return { tier: 5, reason: "ataque direto (T5 se ATK/DEF alto)" };
  }
  if (
    tagSet.has("piercing_pressure") ||
    /dano perfurante|piercing|atravessa.*(defesa|defense)/i.test(t)
  ) {
    return { tier: 5, reason: "dano perfurante (T5 se ATK/DEF alto)" };
  }
  if (
    tagSet.has("attack_boost_high") ||
    /ganha (1000|1500|2000|2500|3000)|aumenta.{0,30}(1000|1500|2000|2500|3000)/i.test(t)
  ) {
    return { tier: 5, reason: "buff alto ≥1000 (T5 se ATK/DEF alto)" };
  }
  if (
    tagSet.has("burn_recurring") ||
    tagSet.has("burn_direct") ||
    /cause (1000|1500|2000) de dano|inflict (1000|1500|2000)/i.test(t)
  ) {
    return { tier: 5, reason: "burn alto (T5 se ATK/DEF alto / spell)" };
  }

  // Muda posição / swap stats ≠ wipe (mas piercing/doubled sobe)
  if (
    /(mud[ae]|alter[ae]) a posi[cç][aã]o de batalha de todos|troque o atk e a def de todos/i.test(t)
  ) {
    if (/perfurante|piercing|dobrad/i.test(t)) {
      return { tier: 5, reason: "posição em massa + perfurante (T5 se ATK/DEF alto)" };
    }
    return { tier: 3, reason: "muda posição / troca ATK-DEF em massa (não wipe)" };
  }

  // Wipe por atributo/tipo = T3 (nicho), antes do wipe total
  if (
    /mass_tipo_wipe/.test(tags.join(",")) ||
    /todos os monstros (dark|light|earth|water|fire|wind|divine)/i.test(t) ||
    /todas as cartas (insect|zombie|fish|aqua|dragon|warrior|spellcaster|beast|machine|fiend)/i.test(t)
  ) {
    return { tier: 3, reason: "wipe tribal / por tipo ou atributo (nicho)" };
  }

  // Wipes: exige verbo de remoção (não basta "todos os monstros perdem ATK")
  const tribalMention =
    /(insect|zombie|fish|aqua|dragon|warrior|spellcaster|beast|machine|fiend|dino|rock|plant|thunder|pyro|reptile|fairy|winged)/i.test(
      t,
    );
  const fullWipe =
    !tribalMention &&
    /(destru|destr[oó]i|elimin|remova|envie.{0,20}cemit|destroy|banish).{0,60}(tod[ao]s os monstros|todas as cartas monstro|todas as cartas do campo|todos os monstros|all monsters)|incluindo monstros imunes|immune to it/i.test(
      t,
    );
  if (fullWipe) {
    return { tier: 5, reason: "wipe total de monstros" };
  }
  const backrowWipe =
    /(destru|destr[oó]i|elimin|remova|envie.{0,20}cemit|destroy|banish).{0,50}(todas|todos).{0,40}\b(magias?|armadilhas|spells?|traps?)\b/i.test(
      t,
    ) && !/spellcaster/i.test(t);
  if (backrowWipe) {
    return { tier: 5, reason: "wipe total de magias/armadilhas" };
  }
  if (
    /mirror force|destr[oó]i?a? todas as cartas.{0,40}posi[cç][aã]o de ataque|destrua todos os monstros (em|que estejam em) (posi[cç][aã]o de )?ataque/i.test(
      t,
    )
  ) {
    return { tier: 5, reason: "negação em massa de ataques (Mirror Force)" };
  }
  if (/ra[ij]g?eki|dark hole|buraco negro/i.test(t) && /(destr|tod)/i.test(t)) {
    return { tier: 5, reason: "wipe clássico de campo" };
  }

  // Imunidade ampla = T5; parcial = T4
  if (
    /imune a (tudo|todos|quaisquer)|n[aã]o [eé] afetad[ao] por (efeitos de cartas|cartas|magias e armadilhas|monstros?,?\s*spells? e traps?|efeitos de monstros?, spells? e traps?)|unaffected by (card effects|spells? and traps?)/i.test(
      t,
    )
  ) {
    return { tier: 5, reason: "imunidade ampla" };
  }
  if (
    tagSet.has("strong_immunity") ||
    /n[aã]o [eé] afetad|esta carta [eé] imune|imune a (magias|armadilhas|efeitos)|unaffected|n[aã]o (pode|podem) ser (destru[ií]d|alvo)/i.test(
      t,
    )
  ) {
    return { tier: 4, reason: "imunidade parcial" };
  }

  // —— T4 ——
  if (tagSet.has("explosive_equip") || /dobra o (poder|atk|ataque)|double the (current )?power/i.test(t)) {
    return { tier: 4, reason: "equip explosivo / dobra ATK" };
  }
  if (
    tagSet.has("attacker_lock") ||
    /n[aã]o pode(m)? atacar|cannot attack|negue esse ataque/i.test(t)
  ) {
    return { tier: 4, reason: "lock / negação de ataque" };
  }
  if (/cause (500|800) de dano|inflict (500|800)/i.test(t)) {
    return { tier: 4, reason: "burn médio" };
  }
  if (
    tagSet.has("removal_control") &&
    /(destru|destr[oó]i|remova|banish|envie.{0,20}cemit[eé]rio).{0,40}(tod|todas|todos|campo)/i.test(t)
  ) {
    return { tier: 4, reason: "remoção ampla / controle" };
  }
  if (
    /reduz.{0,40}(atk|def).{0,40}oponente|aumenta.{0,40}(seus monstros|monstros que voc)/i.test(t) &&
    /(500|700|1000)/i.test(t)
  ) {
    return { tier: 4, reason: "swing de campo (buff próprio + nerf oponente)" };
  }
  if (
    /aumenta o poder das? cartas? (fish|aqua|dragon|warrior|zombie|spellcaster|beast|machine)/i.test(t) &&
    /(500|700|1000)/i.test(t)
  ) {
    return { tier: 4, reason: "buff tribal de campo" };
  }
  if (tagSet.has("power_lock") || /atk (se torna|vira|torna-se) 0|atk (becomes|to) 0/i.test(t)) {
    return { tier: 4, reason: "lock de poder (ATK 0)" };
  }
  if (/neg[au]|s[aã]o negad/i.test(t) && /\b(magia|spell|armadilha|trap)s?\b/i.test(t)) {
    return { tier: 4, reason: "negação de magia/armadilha" };
  }
  if (
    heuristicWeight >= 4 &&
    (tagSet.has("removal_control") || tagSet.has("board_wipe")) &&
    /(destr|elimin|remova|envie.{0,20}cemit)/i.test(t)
  ) {
    return { tier: 4, reason: "heurística ≥4 com remoção/wipe" };
  }

  // —— T3 ——
  if (
    /(insect|zombie|fish|aqua|dragon|warrior|spellcaster|beast|machine|fiend|dino|rock|plant|thunder|pyro|reptile|fairy|winged).{0,40}(destr|elimin)/i.test(
      t,
    ) ||
    /(destr|elimin|envie).{0,40}(insect|zombie|fish|aqua|dragon|warrior|spellcaster|beast|machine|fiend)/i.test(t)
  ) {
    return { tier: 3, reason: "wipe tribal (nicho)" };
  }
  if (/quando o atk.{0,40}(igual ou inferior|menor ou igual|[≤<=])\s*\d+/i.test(t)) {
    return { tier: 3, reason: "remoção condicional por ATK" };
  }
  if (tagSet.has("lp_recovery") || /pontos? de vida|life points|recupera/i.test(t)) {
    return { tier: 3, reason: "cura / LP" };
  }
  if (tagSet.has("attack_boost") || /aumenta|ganha \d+|(\+|mais)\s*\d{2,4}/i.test(t)) {
    return { tier: 3, reason: "buff leve/moderado" };
  }
  if (tagSet.has("tutor_summon") || /traga.{0,20}deck|add.{0,20}deck/i.test(t)) {
    return { tier: 3, reason: "tutor / busca" };
  }
  if (tagSet.has("equip_enabler_monster") || /equip/i.test(t)) {
    return { tier: 3, reason: "suporte de equip" };
  }
  if (/todos os monstros.{0,80}perdem/i.test(t)) {
    return { tier: 3, reason: "nerf em massa de ATK/DEF (não wipe)" };
  }
  if (tagSet.has("soft_effect") && heuristicWeight <= 2) {
    return { tier: 3, reason: "efeito suave (soft)" };
  }
  if (
    heuristicWeight >= 5 &&
    (tagSet.has("board_wipe") || tagSet.has("backrow_wipe") || tagSet.has("virus_wipe")) &&
    /(destr|elimin|remova|envie.{0,20}cemit)/i.test(t)
  ) {
    return { tier: 5, reason: "heurística 5 + wipe textual" };
  }
  if (heuristicWeight >= 4 && !tagSet.has("soft_effect")) {
    return { tier: 4, reason: "heurística de peso 4" };
  }
  return { tier: 3, reason: "efeito padrão / utilitário" };
}

function main(): void {
  const inv = JSON.parse(fs.readFileSync(CARDS_JSON, "utf8")) as CardsInventory;
  const byKey = new Map<string, EffectRow>();

  for (const card of inv.cartas) {
    if (!card.desc_pt?.trim()) continue;
    if (!cardHasRealEffect(card)) continue;
    const key = effectTextKey(card.desc_pt);
    const existing = byKey.get(key);
    if (existing) {
      existing.count += 1;
      existing.slugs.push(card.slug);
      for (const t of card.effect_tags || []) {
        if (!existing.tags.includes(t) && t !== "vanilla") existing.tags.push(t);
      }
      existing.heuristicWeight = Math.max(
        existing.heuristicWeight,
        card.effect_weight || 1,
      );
      continue;
    }
    const tags = [...(card.effect_tags || [])].filter((t) => t !== "vanilla");
    const heuristicWeight = card.effect_weight || 1;
    const { tier, reason } = classify(card.desc_pt, tags, heuristicWeight);
    if (reason === "SKIP_NOT_REAL_EFFECT") continue;
    byKey.set(key, {
      key,
      text: card.desc_pt.trim(),
      count: 1,
      slugs: [card.slug],
      tags,
      heuristicWeight,
      tier,
      reason,
    });
  }

  const rows = [...byKey.values()].sort((a, b) => {
    if (b.tier !== a.tier) return b.tier - a.tier;
    return a.text.localeCompare(b.text, "pt-BR");
  });

  const tiers: Record<string, Tier> = {};
  for (const r of rows) tiers[r.key] = r.tier;

  const out: EffectTiersFile = {
    updated_at: new Date().toISOString(),
    tiers,
  };
  fs.writeFileSync(EFFECT_TIERS_JSON, `${JSON.stringify(out, null, 2)}\n`, "utf8");

  const distCopy = path.join(
    path.dirname(DATA_DIR),
    "docs",
    "data",
    "effect-tiers.json",
  );
  if (fs.existsSync(path.dirname(distCopy))) {
    fs.writeFileSync(distCopy, `${JSON.stringify(out, null, 2)}\n`, "utf8");
  }

  const counts = { 3: 0, 4: 0, 5: 0 };
  for (const r of rows) counts[r.tier] += 1;

  const reportPath = path.join(DATA_DIR, "EFFECT-TIERS-RECOMENDACAO.md");
  const lines: string[] = [
    "# Recomendação de tiers de efeito (T3 / T4 / T5)",
    "",
    `Gerado em: ${out.updated_at}`,
    `Efeitos únicos classificados: **${rows.length}**`,
    "",
    "## Critérios",
    "",
    "| Tier | Peso no deck | Quando usar |",
    "|------|--------------|-------------|",
    "| **T5** | 3 | Wipe/vírus/win/Deuses; direto, 2/3 atk, perfurante, buff≥1000, burn alto (**monstro: só com ATK/DEF ≥2000**) |",
    "| **T4** | 2 | Equip explosivo, lock, burn médio, imunidade parcial; pressão de combate com corpo fraco |",
    "| **T3** | 1 | Buff leve, wipe tribal, cura LP, remoção condicional, tutor, utilitário |",
    "",
    "> Lore puro e materiais de fusão **não** entram nesta tabela (`has_effect = false`).",
    "",
    `## Distribuição`,
    "",
    `- T5: **${counts[5]}**`,
    `- T4: **${counts[4]}**`,
    `- T3: **${counts[3]}**`,
    "",
    "O ficheiro operacional (usado pela app) é [`effect-tiers.json`](./effect-tiers.json).",
    "",
  ];

  for (const tier of [5, 4, 3] as const) {
    lines.push(`## T${tier}`, "");
    for (const r of rows.filter((x) => x.tier === tier)) {
      const sample = r.slugs.slice(0, 4).join(", ");
      const more = r.slugs.length > 4 ? ` (+${r.slugs.length - 4})` : "";
      lines.push(
        `### ${r.reason}`,
        "",
        `- **Cartas (${r.count}):** \`${sample}${more}\``,
        `- **Tags:** ${r.tags.length ? r.tags.join(", ") : "—"}`,
        `- **Texto:** ${r.text.replace(/\n/g, " ")}`,
        "",
      );
    }
  }

  fs.writeFileSync(reportPath, `${lines.join("\n")}\n`, "utf8");

  console.log(`Classificados ${rows.length} efeitos → ${EFFECT_TIERS_JSON}`);
  console.log(`Relatório → ${reportPath}`);
  console.log(`Distribuição T3=${counts[3]} T4=${counts[4]} T5=${counts[5]}`);
}

const isMain =
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMain) main();

export { classify, main };

