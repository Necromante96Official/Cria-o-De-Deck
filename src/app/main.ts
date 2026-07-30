import {
  cardDeckPower,
  deckBodyWeight,
  deckEffectWeight,
  deckRarityWeight,
  deckTotalPower,
  effectTextKey,
} from "../lib/card-power.ts";
import { exportDeckToExcel } from "../lib/deck-export.ts";
import { generateDeck } from "../lib/deck-generator.ts";
import {
  copyLimit,
  DECK_SIZE,
  entriesToDeckState,
  removeAllCopies,
  setCopyCount,
  stateToEntries,
  type DeckState,
} from "../lib/deck-rules.ts";
import {
  attrIconPath,
  rarityIconPath,
  tipoIconPath,
} from "../lib/icons.ts";
import { RARITY_LABELS, sortRarities } from "../lib/rarity.ts";
import type {
  ArchetypeIndex,
  Card,
  CardsInventory,
  DeckComposition,
  DeckEntry,
  DeckResult,
  EffectTiersFile,
  GenerationBansFile,
  GodsMode,
  NpcCalibration,
  PowerTier,
  SavedDeckEntry,
  SavedDeckOptions,
  SavedDecksFile,
  SavedSeedEntry,
  SavedSeedsFile,
  SelectableTier,
} from "../types/card.ts";

const state = {
  cards: [] as Card[],
  bySlug: new Map<string, Card>(),
  archetypes: null as ArchetypeIndex | null,
  npcCalibration: null as NpcCalibration | null,
  effectTiers: {} as Record<string, 3 | 4 | 5>,
  generationBans: {} as Record<string, string[]>,
  loadBanOverride: null as string[] | null,
  effectRows: [] as Array<{
    key: string;
    text: string;
    count: number;
    slugs: string[];
  }>,
  effectsQ: "",
  expandedEffectKey: null as string | null,
  versao: "",
  q: "",
  rarities: new Set<string>(),
  types: new Set<string>(),
  tiers: new Set<string>(),
  onlyEffect: false,
  deck: null as DeckResult | null,
  editableDeck: null as DeckState | null,
  pickerQ: "",
  qtyPopoverSlug: null as string | null,
  savedDecks: [] as SavedDeckEntry[],
  lastSeed: null as number | null,
  selectedArchetypes: new Set<string>(["livre"]),
  selectedTipos: new Set<string>(),
  selectedAttrs: new Set<string>(),
};

const el = {
  tabCreate: document.getElementById("tab-create")!,
  tabCatalog: document.getElementById("tab-catalog")!,
  tabEffects: document.getElementById("tab-effects")!,
  panelCreate: document.getElementById("panel-create")!,
  panelCatalog: document.getElementById("panel-catalog")!,
  panelEffects: document.getElementById("panel-effects")!,
  archetypeChips: document.getElementById("archetype-chips")!,
  archetypeSummary: document.getElementById("archetype-summary")!,
  btnArchetypeMenu: document.getElementById(
    "btn-archetype-menu",
  ) as HTMLButtonElement,
  archetypePanel: document.getElementById("archetype-panel")!,
  fieldArchetype: document.getElementById("field-archetype")!,
  deckToolbar: document.getElementById("deck-toolbar")!,
  deckHead: document.getElementById("deck-head")!,
  btnAddCard: document.getElementById("btn-add-card") as HTMLButtonElement,
  fieldMonsterTipo: document.getElementById("field-monster-tipo")!,
  fieldMonsterAttr: document.getElementById("field-monster-attr")!,
  btnTiposMenu: document.getElementById("btn-tipos-menu") as HTMLButtonElement,
  btnAttrsMenu: document.getElementById("btn-attrs-menu") as HTMLButtonElement,
  tiposPanel: document.getElementById("monster-tipos-panel")!,
  attrsPanel: document.getElementById("monster-attrs-panel")!,
  tiposOptions: document.getElementById("monster-tipos-options")!,
  attrsOptions: document.getElementById("monster-attrs-options")!,
  tiposSummary: document.getElementById("tipos-summary")!,
  attrsSummary: document.getElementById("attrs-summary")!,
  qtySpell: document.getElementById("qty-spell") as HTMLSelectElement,
  qtyEquip: document.getElementById("qty-equip") as HTMLSelectElement,
  qtyTrap: document.getElementById("qty-trap") as HTMLSelectElement,
  tier: document.getElementById("tier") as HTMLSelectElement,
  godsMode: document.getElementById("gods-mode") as HTMLSelectElement,
  btnGenerate: document.getElementById("btn-generate")!,
  btnSaveDeck: document.getElementById("btn-save-deck") as HTMLButtonElement,
  btnSavedDecks: document.getElementById("btn-saved-decks")!,
  btnCloseDecks: document.getElementById("btn-close-decks")!,
  btnExportDeck: document.getElementById("btn-export-deck") as HTMLButtonElement,
  decksPanel: document.getElementById("decks-panel")!,
  decksList: document.getElementById("decks-list")!,
  decksStatus: document.getElementById("decks-status")!,
  pickerPanel: document.getElementById("card-picker-panel")!,
  pickerQ: document.getElementById("picker-q") as HTMLInputElement,
  pickerList: document.getElementById("picker-list")!,
  pickerStatus: document.getElementById("picker-status")!,
  btnClosePicker: document.getElementById("btn-close-picker")!,
  btnSaveEffects: document.getElementById("btn-save-effects")!,
  genMeta: document.getElementById("gen-meta")!,
  warnings: document.getElementById("deck-warnings")!,
  deckGrid: document.getElementById("deck-grid")!,
  deckStage: document.querySelector(".deck-stage") as HTMLElement,
  deckSummary: document.getElementById("deck-summary")!,
  sumTotalItem: document.getElementById("sum-total-item")!,
  sumTotal: document.getElementById("sum-total")!,
  sumPower: document.getElementById("sum-power")!,
  sumAvg: document.getElementById("sum-avg")!,
  sumMon: document.getElementById("sum-mon")!,
  sumSpell: document.getElementById("sum-spell")!,
  sumEquip: document.getElementById("sum-equip")!,
  sumTrap: document.getElementById("sum-trap")!,
  grid: document.getElementById("grid")!,
  count: document.getElementById("count")!,
  effectsList: document.getElementById("effects-list")!,
  effectsCount: document.getElementById("effects-count")!,
  effectsStatus: document.getElementById("effects-status")!,
  effectsQ: document.getElementById("effects-q") as HTMLInputElement,
  q: document.getElementById("q") as HTMLInputElement,
  rarityChips: document.getElementById("rarity-chips")!,
  typeChips: document.getElementById("type-chips")!,
  tierChips: document.getElementById("tier-chips")!,
  onlyEffect: document.getElementById("only-effect") as HTMLInputElement,
  modal: document.getElementById("modal")!,
  modalBackdrop: document.getElementById("modal-backdrop")!,
  modalClose: document.getElementById("modal-close")!,
  modalArt: document.getElementById("modal-art")!,
  modalBody: document.getElementById("modal-body")!,
  btnHelp: document.getElementById("btn-help") as HTMLButtonElement,
  guide: document.getElementById("guide")!,
  guideBackdrop: document.getElementById("guide-backdrop")!,
  guideClose: document.getElementById("guide-close")!,
  toastHost: document.getElementById("toast-host")!,
  appRoot: document.querySelector(".app-root") as HTMLElement,
  appToolbar: document.getElementById("app-toolbar")!,
  btnFiltersToggle: document.getElementById(
    "btn-filters-toggle",
  ) as HTMLButtonElement,
  toolbarCreate: document.getElementById("toolbar-create")!,
  toolbarCatalog: document.getElementById("toolbar-catalog")!,
  toolbarEffects: document.getElementById("toolbar-effects")!,
  deckEmpty: document.getElementById("deck-empty")!,
  btnEmptyGenerate: document.getElementById(
    "btn-empty-generate",
  ) as HTMLButtonElement,
  btnEmptyAdd: document.getElementById("btn-empty-add") as HTMLButtonElement,
};

function cacheBust(path: string): string {
  return `${path}?v=${encodeURIComponent(state.versao || "0")}`;
}

/** Mouse/trackpad com hover fino (desktop); evita menu de contexto em touch. */
function hasFinePointer(): boolean {
  return window.matchMedia("(hover: hover) and (pointer: fine)").matches;
}

// URL das artes no site oficial: usada como fallback quando a arte local
// não existe (ex.: publicação em GitHub Pages sem as .webp no repositório).
const PROD_IMAGE_BASE = "https://forbiddenlegacy.com.br/img/cartas_grande";

function prodImageUrl(slug: string): string {
  return `${PROD_IMAGE_BASE}/${encodeURIComponent(slug)}.webp`;
}

/** Caminho relativo à página (./) para funcionar em subpastas do GitHub Pages. */
function localImagePath(card: { slug: string; image: string }): string {
  if (card.image.startsWith("./") || card.image.startsWith("/")) {
    return card.image;
  }
  return `./${card.image}`;
}

/** Arte versionada em docs/assets primeiro; CDN oficial só como fallback no onerror. */
function cardImageSrc(card: { slug: string; image: string }): string {
  return cacheBust(localImagePath(card));
}

function iconImg(
  src: string | null,
  className: string,
  alt: string,
): HTMLImageElement | null {
  if (!src) return null;
  const img = document.createElement("img");
  img.className = className;
  img.src = cacheBust(src);
  img.alt = alt;
  img.loading = "lazy";
  img.decoding = "async";
  img.onerror = () => img.remove();
  return img;
}

function cardTypeIconKey(cardType: string): string | null {
  const map: Record<string, string> = {
    Spell: "spell",
    Equip: "equip",
    Trap: "trap",
    Field: "field",
    Ritual: "ritual",
  };
  return map[cardType] || null;
}

function cardMetaIcons(c: Card): HTMLElement {
  const wrap = document.createElement("div");
  wrap.className = "meta-icons";
  const rarity = iconImg(
    rarityIconPath(c.raridade_arquivo || c.raridade),
    "rarity-icon",
    c.raridade,
  );
  const attr = iconImg(attrIconPath(c.icone_atributo), "attr-icon", c.atributo || "");
  const tipo = iconImg(tipoIconPath(c.icone_tipo), "tipo-icon", c.tipo || "");
  if (rarity) wrap.appendChild(rarity);
  if (attr) wrap.appendChild(attr);
  if (tipo) wrap.appendChild(tipo);
  return wrap;
}

/** Slot chrome: só raridade centrada. */
function slotHeadIcons(c: Card): HTMLElement {
  const wrap = document.createElement("div");
  wrap.className = "slot-head";
  const rarity = iconImg(
    rarityIconPath(c.raridade_arquivo || c.raridade),
    "rarity-icon",
    c.raridade,
  );
  if (rarity) wrap.appendChild(rarity);
  return wrap;
}

/** Modal header: raridade + tipo (sem atributo). */
function modalHeadIcons(c: Card): HTMLElement {
  const wrap = document.createElement("div");
  wrap.className = "meta-icons modal-icons";
  const rarity = iconImg(
    rarityIconPath(c.raridade_arquivo || c.raridade),
    "rarity-icon",
    c.raridade,
  );
  if (rarity) wrap.appendChild(rarity);
  const typeKey = cardTypeIconKey(c.card_type);
  const typeIcon = typeKey
    ? iconImg(tipoIconPath(typeKey), "tipo-icon", c.card_type)
    : iconImg(tipoIconPath(c.icone_tipo), "tipo-icon", c.tipo || "");
  if (typeIcon) wrap.appendChild(typeIcon);
  return wrap;
}

// Persistência: quando o dev-server (/api/*) está disponível usa-o; caso
// contrário (site estático / GitHub Pages) guarda tudo no localStorage do
// navegador. Definido no boot().
let backendAvailable = false;

const LS_SAVED_SEEDS = "fl_saved_seeds_v1";
const LS_SAVED_DECKS = "fl_saved_decks_v1";
const LS_EFFECT_TIERS = "fl_effect_tiers_v1";
const LS_GENERATION_BANS = "fl_generation_bans_v1";

const EDIT_OPTS = { allowOverSize: true } as const;

function lsGet<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function lsSet(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* ignore quota */
  }
}

function normBanPart(s: string): string {
  return s
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ");
}

/** Chave de ban: tipos|atributos (listas ordenadas). */
function banConfigKey(tipos?: string[] | null, attrs?: string[] | null): string {
  const t = (tipos || []).map(normBanPart).filter(Boolean).sort().join(",");
  const a = (attrs || []).map(normBanPart).filter(Boolean).sort().join(",");
  return `${t}|${a}`;
}

function bannedSlugsForCurrentConfig(): string[] {
  if (state.loadBanOverride) return [...state.loadBanOverride];
  const key = banConfigKey(getSelectedTipos(), getSelectedAttrs());
  return [...(state.generationBans[key] || [])];
}

function freshSeed(): number {
  return (
    (Date.now() % 1_000_000) +
    Math.floor(Math.random() * 997) +
    1
  );
}

function showToast(message: string, kind: "ok" | "err" | "info" = "info"): void {
  const node = document.createElement("div");
  node.className = `toast toast--${kind}`;
  node.textContent = message;
  el.toastHost.appendChild(node);
  window.setTimeout(() => {
    node.classList.add("toast--out");
    window.setTimeout(() => node.remove(), 280);
  }, 2800);
}

function syncDeckActionButtons(): void {
  const hasDeck = Boolean(state.editableDeck && state.editableDeck.total > 0);
  el.btnSaveDeck.disabled = !hasDeck;
  el.btnExportDeck.disabled = !hasDeck;
  el.btnAddCard.disabled = !state.editableDeck;
  el.deckToolbar.hidden = !state.editableDeck;
}

function normalizeSeedArchetypeIds(
  o: Pick<SavedSeedEntry["options"], "archetypeIds" | "archetypeId">,
): string[] {
  if (o.archetypeIds?.length) return [...o.archetypeIds];
  if (o.archetypeId) return [o.archetypeId];
  return ["livre"];
}

function archetypeIdsLabel(ids: string[]): string {
  if (!state.archetypes) return ids.join("+");
  if (ids.includes("livre")) return "Por tipo";
  return ids
    .map((id) => state.archetypes!.entries.find((e) => e.id === id)?.label || id)
    .join(" + ");
}

function getSelectedArchetypeIds(): string[] {
  const ids = [...state.selectedArchetypes];
  if (ids.includes("livre")) return ["livre"];
  return ids.length ? ids : ["livre"];
}

function isLivreMode(): boolean {
  return getSelectedArchetypeIds().includes("livre");
}

function getSelectedTipos(): string[] {
  return [...state.selectedTipos];
}

function getSelectedAttrs(): string[] {
  return [...state.selectedAttrs];
}

function setSelectedFilters(tipos: string[], attrs: string[]): void {
  state.selectedTipos = new Set(tipos.filter(Boolean));
  state.selectedAttrs = new Set(attrs.filter(Boolean));
  syncFilterSummaries();
  renderTipoAttrMenus();
  persistUi();
}

function setArchetypeSelection(ids: string[]): void {
  state.selectedArchetypes.clear();
  for (const id of ids) state.selectedArchetypes.add(id);
  renderArchetypeChips();
  persistUi();
}

function manualEffectMap(): Map<string, PowerTier> {
  const map = new Map<string, PowerTier>();
  for (const [k, v] of Object.entries(state.effectTiers)) {
    if (v === 3 || v === 4 || v === 5) map.set(k, v);
  }
  return map;
}

function computeAveragePowerTier(
  entries: Array<{ slug: string; copies: number }>,
): number {
  let powerSum = 0;
  let n = 0;
  for (const e of entries) {
    const card = state.bySlug.get(e.slug);
    if (!card) continue;
    powerSum += (card.power_tier || 1) * e.copies;
    n += e.copies;
  }
  return n ? Math.round((powerSum / n) * 100) / 100 : 0;
}

function syncEditableFromResult(result: DeckResult): void {
  state.editableDeck = entriesToDeckState(
    result.entries,
    state.bySlug,
    EDIT_OPTS,
  );
}

function buildEditableSnapshot(): {
  entries: DeckEntry[];
  composition: DeckComposition;
  total: number;
  total_deck_power: number;
  average_power_tier: number;
} | null {
  if (!state.editableDeck) return null;
  const entries = stateToEntries(state.editableDeck);
  const manual = manualEffectMap();
  return {
    entries,
    composition: { ...state.editableDeck.typeCounts },
    total: state.editableDeck.total,
    total_deck_power: deckTotalPower(entries, state.bySlug, manual),
    average_power_tier: computeAveragePowerTier(entries),
  };
}

function updateDeckWarnings(): void {
  const snap = buildEditableSnapshot();
  const deck = state.deck;
  if (!snap || !deck) {
    el.warnings.replaceChildren();
    return;
  }
  const msgs: string[] = [];
  if (snap.total < DECK_SIZE) {
    msgs.push(`Deck incompleto: ${snap.total}/${DECK_SIZE}`);
  } else if (snap.total > DECK_SIZE) {
    msgs.push(
      `Deck com ${snap.total} cartas (limite oficial: ${DECK_SIZE})`,
    );
  }
  for (const w of deck.warnings) {
    if (!w.startsWith("Deck incompleto")) msgs.push(w);
  }
  const frag = document.createDocumentFragment();
  for (const msg of msgs) {
    const line = document.createElement("p");
    line.className = "warning-line";
    line.textContent = msg;
    frag.appendChild(line);
  }
  el.warnings.replaceChildren(frag);
}

function applyEditableToDisplay(): void {
  const snap = buildEditableSnapshot();
  const deck = state.deck;
  if (!snap || !deck || !state.editableDeck) return;

  el.sumTotal.textContent = `${snap.total}/${DECK_SIZE}`;
  el.sumTotalItem.classList.remove("is-ok", "is-under", "is-over");
  if (snap.total === DECK_SIZE) el.sumTotalItem.classList.add("is-ok");
  else if (snap.total < DECK_SIZE) el.sumTotalItem.classList.add("is-under");
  else el.sumTotalItem.classList.add("is-over");

  el.sumPower.textContent = String(snap.total_deck_power);
  el.sumAvg.textContent = String(snap.average_power_tier);
  el.sumMon.textContent = String(snap.composition.monster);
  el.sumSpell.textContent = String(snap.composition.spell);
  el.sumEquip.textContent = String(snap.composition.equip);
  el.sumTrap.textContent = String(snap.composition.trap);

  deck.total = snap.total;
  deck.entries = snap.entries;
  deck.composition = snap.composition;
  deck.total_deck_power = snap.total_deck_power;
  deck.average_power_tier = snap.average_power_tier;

  updateDeckWarnings();
  syncDeckActionButtons();
}

function closeAllSidePanels(): void {
  el.decksPanel.hidden = true;
  el.btnSavedDecks.setAttribute("aria-expanded", "false");
  syncSidePanelBackdrop();
}

function syncSidePanelBackdrop(): void {
  const anyOpen = !el.decksPanel.hidden;
  el.deckStage?.classList.toggle("deck-stage--panel-open", anyOpen);
  const mobile = window.matchMedia("(max-width: 720px)").matches;
  const backdrop = document.getElementById("side-panel-backdrop");
  if (backdrop) {
    backdrop.hidden = !anyOpen || !mobile;
  }
  const pickerOpen = !el.pickerPanel.hidden;
  document.body.style.overflow =
    (anyOpen && mobile) || pickerOpen || !el.guide.hidden || !el.modal.hidden
      ? "hidden"
      : "";
}

function ensureSidePanelBackdrop(): HTMLElement {
  let backdrop = document.getElementById("side-panel-backdrop");
  if (!backdrop) {
    backdrop = document.createElement("div");
    backdrop.id = "side-panel-backdrop";
    backdrop.className = "side-panel-backdrop";
    backdrop.hidden = true;
    backdrop.addEventListener("click", () => {
      setDecksPanelOpen(false);
    });
    document.body.appendChild(backdrop);
  }
  return backdrop;
}

function setDecksPanelOpen(open: boolean): void {
  if (open) {
    closeAllSidePanels();
    setPickerPanelOpen(false);
    el.decksPanel.hidden = false;
    el.btnSavedDecks.setAttribute("aria-expanded", "true");
  } else {
    el.decksPanel.hidden = true;
    el.btnSavedDecks.setAttribute("aria-expanded", "false");
  }
  syncSidePanelBackdrop();
}

function nudgePickerImages(): void {
  el.pickerList.scrollTop = 0;
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      for (const img of el.pickerList.querySelectorAll("img")) {
        if (!(img instanceof HTMLImageElement)) continue;
        img.loading = "eager";
        if (!img.complete) {
          const src = img.currentSrc || img.src;
          if (src) img.src = src;
        } else {
          void img.decode?.().catch(() => undefined);
        }
      }
    });
  });
}

function setPickerPanelOpen(open: boolean): void {
  if (open) {
    closeAllSidePanels();
    el.pickerPanel.hidden = false;
    renderPicker();
    nudgePickerImages();
    requestAnimationFrame(() => el.pickerQ.focus());
  } else {
    el.pickerPanel.hidden = true;
  }
  syncSidePanelBackdrop();
}

function closeQtyPopover(): void {
  state.qtyPopoverSlug = null;
  closeAllQtyPopoversDom();
}

function deckWrapSelector(slug: string): string {
  return `[data-slug="${CSS.escape(slug)}"]`;
}

function closeAllQtyPopoversDom(): void {
  for (const pop of el.deckGrid.querySelectorAll(".qty-toast, .qty-popover")) {
    pop.remove();
  }
  for (const wrap of el.deckGrid.querySelectorAll(".deck-slot-wrap.is-qty-open")) {
    wrap.classList.remove("is-qty-open");
    wrap
      .querySelector<HTMLElement>(".deck-slot-art")
      ?.setAttribute("aria-expanded", "false");
  }
}

function getDeckWrap(slug: string): HTMLElement | null {
  return el.deckGrid.querySelector(deckWrapSelector(slug));
}

function entryForSlug(slug: string): DeckEntry | null {
  if (!state.editableDeck) return null;
  const copies = state.editableDeck.counts.get(slug) || 0;
  if (copies < 1) return null;
  return { slug, copies };
}

function buildQtyPopoverEl(card: Card, current: number): HTMLElement {
  const pop = document.createElement("div");
  pop.className = "qty-toast";
  pop.setAttribute("role", "group");
  pop.setAttribute("aria-label", "Quantidade de cópias");

  const panel = document.createElement("div");
  panel.className = "qty-toast-panel";

  const label = document.createElement("span");
  label.className = "qty-popover-label";
  label.textContent = "Cópias";

  const stepper = document.createElement("div");
  stepper.className = "qty-stepper";

  const limit = copyLimit(card);

  const minus = document.createElement("button");
  minus.type = "button";
  minus.className = "qty-step";
  minus.textContent = "−";
  minus.setAttribute("aria-label", "Menos uma cópia");
  minus.disabled = current <= 1;
  minus.addEventListener("click", (ev) => {
    ev.preventDefault();
    ev.stopPropagation();
    const live = state.editableDeck?.counts.get(card.slug) || current;
    setCardQty(card.slug, live - 1);
  });

  const value = document.createElement("span");
  value.className = "qty-value";
  value.textContent = String(current);
  value.setAttribute("aria-live", "polite");

  const plus = document.createElement("button");
  plus.type = "button";
  plus.className = "qty-step";
  plus.textContent = "+";
  plus.setAttribute("aria-label", "Mais uma cópia");
  plus.disabled = current >= limit;
  plus.addEventListener("click", (ev) => {
    ev.preventDefault();
    ev.stopPropagation();
    const live = state.editableDeck?.counts.get(card.slug) || current;
    setCardQty(card.slug, live + 1);
  });

  stepper.append(minus, value, plus);
  panel.append(label, stepper);

  if (limit > 1) {
    const quick = document.createElement("div");
    quick.className = "qty-quick";
    quick.style.setProperty("--qty-cols", String(limit));
    quick.setAttribute("role", "group");
    quick.setAttribute("aria-label", "Atalhos de quantidade");
    for (let n = 1; n <= limit; n++) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "qty-quick-btn";
      btn.textContent = String(n);
      btn.setAttribute("aria-label", `${n} cópia${n > 1 ? "s" : ""}`);
      btn.setAttribute("aria-pressed", current === n ? "true" : "false");
      if (current === n) btn.classList.add("is-active");
      btn.addEventListener("click", (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        setCardQty(card.slug, n);
      });
      quick.appendChild(btn);
    }
    panel.appendChild(quick);
  }

  pop.appendChild(panel);
  pop.addEventListener("click", (ev) => {
    ev.stopPropagation();
  });
  return pop;
}

function attachQtyPopover(wrap: HTMLElement, slug: string): void {
  const card = state.bySlug.get(slug);
  const entry = entryForSlug(slug);
  if (!card || !entry) return;
  wrap.querySelector(".qty-toast")?.remove();
  wrap.querySelector(".qty-popover")?.remove();
  wrap.classList.add("is-qty-open");
  const art = wrap.querySelector<HTMLElement>(".deck-slot-art");
  art?.setAttribute("aria-expanded", "true");
  const toast = buildQtyPopoverEl(card, entry.copies);
  if (art) art.appendChild(toast);
  else wrap.appendChild(toast);
}

function toggleQtyPopover(slug: string): void {
  if (state.qtyPopoverSlug === slug) {
    closeQtyPopover();
    return;
  }
  closeAllQtyPopoversDom();
  state.qtyPopoverSlug = slug;
  const wrap = getDeckWrap(slug);
  if (wrap) attachQtyPopover(wrap, slug);
}

function updateDeckSlotDom(wrap: HTMLElement, slug: string): void {
  const card = state.bySlug.get(slug);
  const entry = entryForSlug(slug);
  if (!card || !entry) return;

  const artBtn = wrap.querySelector<HTMLButtonElement>(".deck-slot-art");
  if (artBtn) {
    artBtn.title = `${card.nome_pt} ×${entry.copies}`;
  }

  let cop = wrap.querySelector<HTMLElement>(".copies");
  if (!cop) {
    cop = document.createElement("span");
    cop.className = "copies";
    artBtn?.insertBefore(cop, artBtn.querySelector(".art-frame"));
  }
  cop.textContent = `×${entry.copies}`;

  const nameEl = wrap.querySelector<HTMLElement>(".slot-name");
  if (nameEl) nameEl.textContent = card.nome_pt || card.nome;
}

function setCardQty(slug: string, target: number): void {
  if (!state.editableDeck) return;
  const card = state.bySlug.get(slug);
  if (!card) return;
  const clamped = Math.max(0, Math.min(copyLimit(card), Math.round(target)));
  if (!setCopyCount(card, state.editableDeck, clamped, EDIT_OPTS)) return;

  applyEditableToDisplay();
  renderDeckMeta();

  if (clamped === 0) {
    getDeckWrap(slug)?.remove();
    if (state.qtyPopoverSlug === slug) closeQtyPopover();
    syncDeckActionButtons();
    return;
  }

  let wrap = getDeckWrap(slug);
  if (!wrap) {
    renderDeckGrid(true);
    wrap = getDeckWrap(slug);
  }
  if (!wrap) return;

  updateDeckSlotDom(wrap, slug);
  if (state.qtyPopoverSlug === slug) attachQtyPopover(wrap, slug);
  syncDeckActionButtons();
}

function adjustCardQty(slug: string, delta: number): void {
  if (!state.editableDeck) return;
  const current = state.editableDeck.counts.get(slug) || 0;
  setCardQty(slug, current + delta);
}

function renderDeckMeta(): void {
  const deck = state.deck;
  if (!deck || !state.editableDeck) {
    el.deckHead.hidden = true;
    el.warnings.replaceChildren();
    el.genMeta.textContent = "";
    return;
  }

  applyEditableToDisplay();
  el.deckHead.hidden = false;

  const godsLabel =
    deck.gods_mode === "gods_3"
      ? "3 deuses"
      : deck.gods_mode === "gods_2"
        ? "2 deuses"
        : deck.gods_mode === "gods_1"
          ? "1 deus"
          : "sem deuses";
  const theme = archetypeIdsLabel(
    deck.archetype_id ? [deck.archetype_id] : ["livre"],
  );
  el.genMeta.textContent =
    `${theme} · T${deck.target_tier} · seed ${deck.seed} · ${godsLabel}`;
}

function buildDeckSlotWrap(entry: DeckEntry, index: number): HTMLElement {
  const c = state.bySlug.get(entry.slug);
  if (!c) return document.createElement("div");

  const wrap = document.createElement("div");
  wrap.className = "deck-slot-wrap";
  wrap.dataset.slug = entry.slug;

  const slot = document.createElement("div");
  slot.className = "deck-slot";

  const head = slotHeadIcons(c);

  const nameEl = document.createElement("div");
  nameEl.className = "slot-name";
  const fullName = c.nome_pt || c.nome;
  nameEl.textContent = fullName;
  nameEl.title = fullName;

  const artBtn = document.createElement("button");
  artBtn.type = "button";
  artBtn.className = "deck-slot-art";
  artBtn.title = hasFinePointer()
    ? `${c.nome_pt} ×${entry.copies} · clique: cópias · botão direito: ver carta`
    : `${c.nome_pt} ×${entry.copies}`;
  artBtn.setAttribute("aria-expanded", "false");
  artBtn.setAttribute("aria-label", `Ajustar quantidade de ${c.nome_pt || c.nome}`);
  if (index < 25) artBtn.style.animationDelay = `${index * 18}ms`;

  const removeBtn = document.createElement("span");
  removeBtn.className = "ban-card";
  removeBtn.setAttribute("role", "button");
  removeBtn.tabIndex = 0;
  removeBtn.title = "Remover carta do deck";
  removeBtn.setAttribute("aria-label", "Remover carta do deck");
  removeBtn.textContent = "×";
  removeBtn.addEventListener("click", (ev) => {
    ev.preventDefault();
    ev.stopPropagation();
    removeCardFromDeck(c.slug);
  });
  removeBtn.addEventListener("contextmenu", (ev) => {
    ev.stopPropagation();
  });
  removeBtn.addEventListener("keydown", (ev) => {
    if (ev.key === "Enter" || ev.key === " ") {
      ev.preventDefault();
      ev.stopPropagation();
      removeCardFromDeck(c.slug);
    }
  });

  const cop = document.createElement("span");
  cop.className = "copies";
  cop.textContent = `×${entry.copies}`;

  const tier = document.createElement("span");
  tier.className = "tier-pill";
  tier.textContent = `T${c.power_tier ?? "?"}`;

  artBtn.append(cop, removeBtn, artNode(c), tier);
  artBtn.addEventListener("click", (ev) => {
    ev.preventDefault();
    ev.stopPropagation();
    toggleQtyPopover(c.slug);
  });
  artBtn.addEventListener("contextmenu", (ev) => {
    if (!hasFinePointer()) return;
    ev.preventDefault();
    ev.stopPropagation();
    closeQtyPopover();
    openModal(c.slug);
  });

  slot.append(head, nameEl, artBtn);
  wrap.appendChild(slot);

  if (state.qtyPopoverSlug === c.slug) {
    attachQtyPopover(wrap, c.slug);
  }

  return wrap;
}

function renderDeckGrid(animate = true): void {
  if (!state.editableDeck) {
    el.deckGrid.replaceChildren();
    el.deckGrid.classList.remove("deck-board--animate");
    return;
  }

  const entries = stateToEntries(state.editableDeck);
  const openSlug = state.qtyPopoverSlug;
  const frag = document.createDocumentFragment();
  entries.forEach((entry, i) => {
    frag.appendChild(buildDeckSlotWrap(entry, animate ? i : 0));
  });
  el.deckGrid.replaceChildren(frag);
  el.deckGrid.classList.toggle("deck-board--animate", animate);

  if (openSlug && getDeckWrap(openSlug)) {
    state.qtyPopoverSlug = openSlug;
  } else if (openSlug) {
    state.qtyPopoverSlug = null;
  }
}

function formatSeedDate(iso: string): string {
  try {
    return new Date(iso).toLocaleString("pt-BR", {
      dateStyle: "short",
      timeStyle: "short",
    });
  } catch {
    return iso;
  }
}




function autoDeckLabel(): string {
  const deck = state.deck;
  const arch = archetypeIdsLabel(getSelectedArchetypeIds());
  const tipos = getSelectedTipos();
  const attrs = getSelectedAttrs();
  const filters = [tipos.join("/"), attrs.join("/")].filter(Boolean).join(" · ");
  const theme = filters ? `${arch} · ${filters}` : arch;
  const snap = buildEditableSnapshot();
  const seedBit = deck?.seed != null ? ` · seed ${deck.seed}` : "";
  return `${theme} · ${snap?.total ?? deck?.total ?? 0} cartas${seedBit} · ${formatSeedDate(new Date().toISOString())}`;
}

function renderSavedDecks(): void {
  const decks = state.savedDecks;
  el.decksStatus.textContent = decks.length
    ? `${decks.length} deck(s) guardado(s)`
    : "Nenhum deck guardado ainda.";
  const frag = document.createDocumentFragment();
  for (const d of decks) {
    const card = document.createElement("article");
    card.className = "seed-card";
    card.setAttribute("role", "listitem");

    const title = document.createElement("p");
    title.className = "seed-card-title";
    title.textContent = d.label;

    const meta = document.createElement("p");
    meta.className = "seed-card-meta";
    meta.innerHTML = escapeHtml(
      [
        `${formatSeedDate(d.saved_at)}`,
        `${d.total} cartas · poder ${d.total_deck_power} · tier méd. ${d.average_power_tier}`,
        `M${d.composition.monster} / Mg${d.composition.spell} / Eq${d.composition.equip} / Tr${d.composition.trap}`,
        d.seed != null || d.meta?.seed != null
          ? `Seed ${d.seed ?? d.meta?.seed}`
          : "",
      ]
        .filter(Boolean)
        .join("\n"),
    ).replace(/\n/g, "<br>");

    const actions = document.createElement("div");
    actions.className = "seed-card-actions";

    const loadBtn = document.createElement("button");
    loadBtn.type = "button";
    loadBtn.className = "btn primary";
    loadBtn.textContent = "Carregar";
    loadBtn.addEventListener("click", () => {
      loadSavedDeck(d);
    });

    const regenBtn = document.createElement("button");
    regenBtn.type = "button";
    regenBtn.className = "btn ghost";
    regenBtn.textContent = "Regenerar";
    regenBtn.disabled = d.seed == null && d.meta?.seed == null && !d.options;
    regenBtn.addEventListener("click", () => {
      regenerateSavedDeck(d);
    });

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "btn ghost";
    delBtn.textContent = "Apagar";
    delBtn.addEventListener("click", () => {
      void deleteSavedDeck(d.id);
    });

    actions.append(loadBtn, regenBtn, delBtn);
    card.append(title, meta, actions);
    frag.appendChild(card);
  }
  el.decksList.replaceChildren(frag);
}

async function fetchSavedDecks(): Promise<void> {
  if (backendAvailable) {
    try {
      const res = await fetch("/api/saved-decks");
      const json = (await res.json()) as SavedDecksFile;
      state.savedDecks = Array.isArray(json.decks) ? json.decks : [];
      renderSavedDecks();
      return;
    } catch {
      /* fall through para localStorage */
    }
  }
  const local = lsGet<SavedDecksFile>(LS_SAVED_DECKS, {
    updated_at: null,
    decks: [],
  });
  state.savedDecks = Array.isArray(local.decks) ? local.decks : [];
  renderSavedDecks();
}

async function saveCurrentDeck(): Promise<void> {
  const snap = buildEditableSnapshot();
  const deck = state.deck;
  if (!snap || !deck) return;

  const options = collectGenerationOptions();
  const entry: SavedDeckEntry = {
    id: crypto.randomUUID(),
    saved_at: new Date().toISOString(),
    label: autoDeckLabel(),
    entries: snap.entries.map((e) => ({ slug: e.slug, copies: e.copies })),
    composition: { ...snap.composition },
    total: snap.total,
    total_deck_power: snap.total_deck_power,
    average_power_tier: snap.average_power_tier,
    seed: deck.seed,
    options,
    warnings: [...(deck.warnings || [])],
    tags_used: [...(deck.tags_used || [])],
    meta: {
      archetype_ids: options.archetypeIds || [],
      archetype_id: (options.archetypeIds || []).join("+"),
      target_tier: options.targetTier,
      gods_mode: options.godsMode,
      monster_tipos: options.monsterTipos || [],
      monster_atributos: options.monsterAtributos || [],
      monster_tipo: (options.monsterTipos || [])[0] ?? null,
      monster_atributo: (options.monsterAtributos || [])[0] ?? null,
      seed: deck.seed,
      include_spells: options.slotTargets.spell > 0,
      slot_targets: { ...options.slotTargets },
      banned_slugs: [...options.bannedSlugs],
    },
  };

  el.btnSaveDeck.disabled = true;
  el.decksStatus.textContent = "A guardar…";
  if (backendAvailable) {
    try {
      const res = await fetch("/api/saved-decks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(entry),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        decks?: SavedDecksFile;
      };
      if (res.ok && json.ok) {
        if (json.decks?.decks) state.savedDecks = json.decks.decks;
        else state.savedDecks.unshift(entry);
        setDecksPanelOpen(true);
        renderSavedDecks();
        el.decksStatus.textContent = "Deck guardado.";
        showToast("Deck guardado com seed.", "ok");
        syncDeckActionButtons();
        return;
      }
      el.decksStatus.textContent = `Falha: ${json.error || res.status}`;
      showToast("Falha ao guardar deck.", "err");
      syncDeckActionButtons();
      return;
    } catch {
      /* fall through */
    }
  }
  state.savedDecks.unshift(entry);
  lsSet(LS_SAVED_DECKS, {
    updated_at: new Date().toISOString(),
    decks: state.savedDecks,
  });
  setDecksPanelOpen(true);
  renderSavedDecks();
  el.decksStatus.textContent = "Deck guardado (neste navegador).";
  showToast("Deck guardado neste navegador.", "ok");
  syncDeckActionButtons();
}

async function deleteSavedDeck(id: string): Promise<void> {
  el.decksStatus.textContent = "A apagar…";
  if (backendAvailable) {
    try {
      const res = await fetch(`/api/saved-decks?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        decks?: SavedDecksFile;
      };
      if (res.ok && json.ok) {
        state.savedDecks =
          json.decks?.decks || state.savedDecks.filter((d) => d.id !== id);
        renderSavedDecks();
        return;
      }
      el.decksStatus.textContent = `Falha: ${json.error || res.status}`;
      return;
    } catch {
      /* fall through para localStorage */
    }
  }
  state.savedDecks = state.savedDecks.filter((d) => d.id !== id);
  lsSet(LS_SAVED_DECKS, {
    updated_at: new Date().toISOString(),
    decks: state.savedDecks,
  });
  renderSavedDecks();
}

function applyGenerationOptions(o: SavedDeckOptions): void {
  setArchetypeSelection(normalizeSeedArchetypeIds(o));
  const tipos =
    o.monsterTipos?.length
      ? o.monsterTipos
      : o.monsterTipo
        ? [o.monsterTipo]
        : [];
  const attrs =
    o.monsterAtributos?.length
      ? o.monsterAtributos
      : o.monsterAtributo
        ? [o.monsterAtributo]
        : [];
  setSelectedFilters(tipos, attrs);
  el.tier.value = String(o.targetTier);
  el.godsMode.value = o.godsMode;
  el.qtySpell.value = String(o.slotTargets.spell);
  el.qtyEquip.value = String(o.slotTargets.equip);
  el.qtyTrap.value = String(o.slotTargets.trap);
  state.loadBanOverride = [...(o.bannedSlugs || [])];
}

function collectGenerationOptions(): SavedDeckOptions {
  const archIds = getSelectedArchetypeIds();
  const tier = Number(el.tier.value) as SelectableTier;
  const godsRaw = el.godsMode.value;
  const godsMode: GodsMode =
    godsRaw === "gods_1" || godsRaw === "gods_2" || godsRaw === "gods_3"
      ? godsRaw
      : "off";
  return {
    archetypeIds: archIds,
    targetTier: tier === 3 || tier === 4 || tier === 5 ? tier : 3,
    godsMode,
    monsterTipos: getSelectedTipos(),
    monsterAtributos: getSelectedAttrs(),
    monsterTipo: getSelectedTipos()[0] ?? null,
    monsterAtributo: getSelectedAttrs()[0] ?? null,
    slotTargets: {
      spell: Number(el.qtySpell.value) || 0,
      equip: Number(el.qtyEquip.value) || 0,
      trap: Number(el.qtyTrap.value) || 0,
    },
    bannedSlugs: [...bannedSlugsForCurrentConfig()],
  };
}

function optionsFromDeckMeta(entry: SavedDeckEntry): SavedDeckOptions | null {
  if (entry.options) return entry.options;
  const meta = entry.meta;
  if (!meta) return null;
  const ids = meta.archetype_ids?.length
    ? meta.archetype_ids
    : meta.archetype_id
      ? [meta.archetype_id]
      : ["livre"];
  return {
    archetypeIds: ids,
    targetTier: meta.target_tier || 3,
    godsMode: meta.gods_mode || "off",
    monsterTipos:
      meta.monster_tipos?.length
        ? meta.monster_tipos
        : meta.monster_tipo
          ? [meta.monster_tipo]
          : [],
    monsterAtributos:
      meta.monster_atributos?.length
        ? meta.monster_atributos
        : meta.monster_atributo
          ? [meta.monster_atributo]
          : [],
    slotTargets: meta.slot_targets || {
      spell: Number(el.qtySpell.value) || 0,
      equip: Number(el.qtyEquip.value) || 0,
      trap: Number(el.qtyTrap.value) || 0,
    },
    bannedSlugs: meta.banned_slugs || [],
  };
}

function loadSavedDeck(entry: SavedDeckEntry): void {
  const opts = optionsFromDeckMeta(entry);
  if (opts) applyGenerationOptions(opts);
  const meta = entry.meta;
  const metaIds = opts
    ? normalizeSeedArchetypeIds(opts)
    : meta?.archetype_ids?.length
      ? meta.archetype_ids
      : meta?.archetype_id
        ? [meta.archetype_id]
        : ["livre"];

  state.editableDeck = entriesToDeckState(entry.entries, state.bySlug, EDIT_OPTS);
  const seed = entry.seed ?? meta?.seed ?? freshSeed();
  state.deck = {
    archetype_id: metaIds.join("+"),
    target_tier: opts?.targetTier || meta?.target_tier || 3,
    gods_mode: opts?.godsMode || meta?.gods_mode || "off",
    total: entry.total,
    entries: entry.entries.map((e) => ({ ...e })),
    composition: { ...entry.composition },
    average_power_tier: entry.average_power_tier,
    total_deck_power: entry.total_deck_power,
    tags_used: entry.tags_used || [],
    warnings: entry.warnings || [],
    seed,
    monster_tipos: opts?.monsterTipos,
    monster_atributos: opts?.monsterAtributos,
    monster_tipo: opts?.monsterTipos?.[0],
    monster_atributo: opts?.monsterAtributos?.[0],
    include_spells: (opts?.slotTargets.spell ?? 0) > 0,
  };
  state.lastSeed = seed;
  state.loadBanOverride = null;

  renderDeck();
  persistUi();
  el.decksStatus.textContent = `Deck "${entry.label}" carregado.`;
  showToast("Deck carregado.", "ok");
  switchTab("create");
  setDecksPanelOpen(false);
}

function regenerateSavedDeck(entry: SavedDeckEntry): void {
  const opts = optionsFromDeckMeta(entry);
  if (!opts) {
    showToast("Este deck não tem opções de geração.", "err");
    return;
  }
  applyGenerationOptions(opts);
  const seed = entry.seed ?? entry.meta?.seed;
  try {
    runGenerate(seed);
  } finally {
    state.loadBanOverride = null;
  }
  showToast(seed != null ? `Regenerado com seed ${seed}.` : "Deck regenerado.", "ok");
  switchTab("create");
  setDecksPanelOpen(false);
}

function exportCurrentDeck(): void {
  const snap = buildEditableSnapshot();
  const deck = state.deck;
  if (!snap || !deck) return;
  exportDeckToExcel(
    snap.entries,
    state.bySlug,
    {
      total: snap.total,
      composition: snap.composition,
      total_deck_power: snap.total_deck_power,
      average_power_tier: snap.average_power_tier,
      seed: deck.seed,
      label: autoDeckLabel(),
    },
    manualEffectMap(),
  );
}

function filteredPicker(): Card[] {
  const q = state.pickerQ.trim().toLowerCase();
  return state.cards.filter((c) => {
    if (c.card_type === "Field") return false;
    if (!q) return true;
    return (
      c.nome.toLowerCase().includes(q) ||
      c.nome_pt.toLowerCase().includes(q) ||
      c.slug.toLowerCase().includes(q)
    );
  });
}

function renderPicker(): void {
  const list = filteredPicker();
  el.pickerStatus.textContent = `${list.length} de ${state.cards.length} cartas`;
  const frag = document.createDocumentFragment();
  const max = Math.min(list.length, 120);
  for (let i = 0; i < max; i++) {
    const c = list[i];
    const card = document.createElement("article");
    card.className = "picker-card";
    card.setAttribute("role", "listitem");

    const artWrap = document.createElement("div");
    artWrap.className = "picker-card-art";
    artWrap.appendChild(artNode(c, { loading: "eager" }));

    const meta = document.createElement("div");
    meta.className = "picker-card-meta";
    const name = document.createElement("p");
    name.className = "picker-card-name";
    name.textContent = c.nome_pt || c.nome;
    name.title = c.nome_pt || c.nome;
    const badges = document.createElement("div");
    badges.className = "picker-card-badges";
    const rar = iconImg(
      rarityIconPath(c.raridade_arquivo || c.raridade),
      "rarity-icon",
      c.raridade,
    );
    if (rar) badges.appendChild(rar);
    const lab = document.createElement("span");
    lab.textContent = c.raridade;
    badges.appendChild(lab);
    meta.append(name, badges);

    const addBtn = document.createElement("button");
    addBtn.type = "button";
    addBtn.className = "btn primary picker-card-add";
    addBtn.textContent = "Adicionar";
    addBtn.addEventListener("click", () => {
      addCardFromPicker(c.slug);
    });

    card.append(artWrap, meta, addBtn);
    frag.appendChild(card);
  }
  if (list.length > max) {
    const more = document.createElement("p");
    more.className = "seeds-status picker-more";
    more.textContent = `Mostrando ${max} de ${list.length}. Refina a busca.`;
    frag.appendChild(more);
  }
  el.pickerList.replaceChildren(frag);
  if (!el.pickerPanel.hidden) nudgePickerImages();
}

function openPickerPanel(): void {
  if (!state.editableDeck) return;
  state.pickerQ = "";
  el.pickerQ.value = "";
  setPickerPanelOpen(true);
}

function removeCardFromDeck(slug: string): void {
  if (!state.editableDeck) return;
  const card = state.bySlug.get(slug);
  if (!card) return;
  removeAllCopies(card, state.editableDeck);
  closeQtyPopover();
  applyEditableToDisplay();
  renderDeckMeta();
  renderDeckGrid(false);
}

function addCardFromPicker(slug: string): void {
  if (!state.editableDeck) return;
  const card = state.bySlug.get(slug);
  if (!card) return;
  const current = state.editableDeck.counts.get(slug) || 0;
  if (!setCopyCount(card, state.editableDeck, current + 1, EDIT_OPTS)) {
    el.pickerStatus.textContent = `Não foi possível adicionar ${card.nome_pt || card.nome}.`;
    return;
  }
  applyEditableToDisplay();
  renderDeckGrid(true);
  el.pickerStatus.textContent = `${card.nome_pt || card.nome} adicionada.`;
}




function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function setToolbarFiltersOpen(open: boolean): void {
  el.appRoot.classList.toggle("is-filters-open", open);
  el.btnFiltersToggle.setAttribute("aria-expanded", String(open));
  el.btnFiltersToggle.textContent = open ? "Fechar" : "Filtros";
}

function syncToolbarFilters(tab: "create" | "catalog" | "effects"): void {
  el.toolbarCreate.hidden = tab !== "create";
  el.toolbarCatalog.hidden = tab !== "catalog";
  el.toolbarEffects.hidden = tab !== "effects";
  setToolbarFiltersOpen(false);
}

function switchTab(tab: "create" | "catalog" | "effects"): void {
  const map = {
    create: { btn: el.tabCreate, panel: el.panelCreate },
    catalog: { btn: el.tabCatalog, panel: el.panelCatalog },
    effects: { btn: el.tabEffects, panel: el.panelEffects },
  } as const;
  for (const [k, v] of Object.entries(map)) {
    const on = k === tab;
    v.btn.classList.toggle("is-active", on);
    v.btn.setAttribute("aria-selected", String(on));
    v.panel.hidden = !on;
    v.panel.classList.toggle("is-active", on);
  }
  syncToolbarFilters(tab);
  persistUi();
}

const SESSION_KEY = "fl_criacao_deck_ui_v1";

type SavedUi = {
  tab: "create" | "catalog" | "effects";
  scrollY: number;
  /** @deprecated */
  archetype?: string;
  archetypeIds: string[];
  /** @deprecated */
  monsterTipo?: string;
  /** @deprecated */
  monsterAttr?: string;
  monsterTipos: string[];
  monsterAttrs: string[];
  tier: string;
  godsMode: string;
  includeSpells: boolean;
  qtySpell: number;
  qtyEquip: number;
  qtyTrap: number;
  q: string;
  effectsQ: string;
  expandedEffectKey: string | null;
  rarities: string[];
  types: string[];
  tiers: string[];
  onlyEffect: boolean;
  effectTiers: Record<string, 3 | 4 | 5>;
  lastSeed: number | null;
};

function activeTab(): SavedUi["tab"] {
  if (el.tabCatalog.classList.contains("is-active")) return "catalog";
  if (el.tabEffects.classList.contains("is-active")) return "effects";
  return "create";
}

function collectUi(): SavedUi {
  return {
    tab: activeTab(),
    scrollY: window.scrollY || 0,
    archetypeIds: getSelectedArchetypeIds(),
    monsterTipos: getSelectedTipos(),
    monsterAttrs: getSelectedAttrs(),
    tier: el.tier.value,
    godsMode: el.godsMode.value,
    includeSpells: Number(el.qtySpell.value) > 0,
    qtySpell: Number(el.qtySpell.value) || 0,
    qtyEquip: Number(el.qtyEquip.value) || 0,
    qtyTrap: Number(el.qtyTrap.value) || 0,
    q: el.q.value,
    effectsQ: el.effectsQ.value,
    expandedEffectKey: state.expandedEffectKey,
    rarities: [...state.rarities],
    types: [...state.types],
    tiers: [...state.tiers],
    onlyEffect: state.onlyEffect,
    effectTiers: { ...state.effectTiers },
    lastSeed: state.lastSeed ?? state.deck?.seed ?? null,
  };
}

function persistUi(): void {
  try {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(collectUi()));
  } catch {
    /* ignore quota */
  }
}

function loadSavedUi(): SavedUi | null {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as SavedUi;
  } catch {
    return null;
  }
}

function openModal(slug: string): void {
  const c = state.bySlug.get(slug);
  if (!c) return;

  setPickerPanelOpen(false);
  el.modal.hidden = false;
  syncSidePanelBackdrop();
  el.modalArt.innerHTML = "";
  {
    const img = document.createElement("img");
    img.alt = c.nome_pt || c.nome;
    if (c.image_status === "ok") {
      img.src = cardImageSrc(c);
      img.dataset.fallback = "0";
    } else {
      img.src = prodImageUrl(c.slug);
      img.dataset.fallback = "1";
    }
    img.onerror = () => {
      if (img.dataset.fallback === "0") {
        img.dataset.fallback = "1";
        img.src = prodImageUrl(c.slug);
        return;
      }
      el.modalArt.innerHTML = `<div class="missing">Arte em falta</div>`;
    };
    el.modalArt.appendChild(img);
  }

  const rarityName = RARITY_LABELS[c.raridade] || c.raridade;
  const effect =
    c.desc_pt ||
    c.desc_en ||
    "Sem texto de efeito no catálogo (vanilla ou sem desc_*).";
  const manual = c.desc_pt
    ? state.effectTiers[effectTextKey(c.desc_pt)] ?? null
    : null;
  const deckPow = cardDeckPower(c, manual);
  const bodyW = deckBodyWeight(c);
  const effW = deckEffectWeight(c, manual);
  const rarW = deckRarityWeight(c.raridade);

  const facts: Array<{ k: string; v: string }> = [
    { k: "Raridade", v: `${c.raridade} — ${rarityName}` },
    { k: "Raça", v: c.tipo || "—" },
    { k: "Atributo", v: c.atributo || "—" },
  ];
  if (c.nivel) facts.push({ k: "Nível", v: c.nivel });
  if (c.atk) facts.push({ k: "ATK", v: c.atk });
  if (c.def) facts.push({ k: "DEF", v: c.def });

  let tierControls = "";
  if (c.has_effect && c.desc_pt && !c.effect_tags?.includes("vanilla")) {
    const key = effectTextKey(c.desc_pt);
    const cur = state.effectTiers[key];
    tierControls = `
      <div class="modal-effect-tier" data-effect-key="${escapeHtml(key)}">
        <p class="modal-effect-tier-label">Tier do efeito</p>
        <div class="tier-btns" role="group" aria-label="Tier do efeito">
          <button type="button" class="tier-btn${cur === 3 ? " is-on" : ""}" data-tier="3">T3</button>
          <button type="button" class="tier-btn${cur === 4 ? " is-on" : ""}" data-tier="4">T4</button>
          <button type="button" class="tier-btn${cur === 5 ? " is-on" : ""}" data-tier="5">T5</button>
        </div>
      </div>`;
  }

  el.modalBody.innerHTML = `
    <h2 id="modal-title">${escapeHtml(c.nome_pt || c.nome)}</h2>
    <div class="modal-icons" id="modal-icons"></div>
    <dl class="facts">
      ${facts
      .map(
        (f) =>
          `<dt>${escapeHtml(f.k)}</dt><dd>${escapeHtml(f.v)}</dd>`,
      )
      .join("")}
    </dl>
    <div class="effect-block">
      <h3>Efeito</h3>
      <p>${escapeHtml(effect)}</p>
      ${tierControls}
    </div>
    <div class="modal-power">
      <h3>Poder</h3>
      <dl class="facts facts--power">
        <dt>Poder da carta</dt><dd>${bodyW}</dd>
        <dt>Poder raridade</dt><dd>${rarW}</dd>
        <dt>Poder efeito</dt><dd>${effW}</dd>
        <dt>Poder total</dt><dd>${deckPow}</dd>
      </dl>
    </div>
  `;
  const iconsMount = el.modalBody.querySelector("#modal-icons");
  if (iconsMount) {
    iconsMount.replaceWith(modalHeadIcons(c));
  }

  const tierBox = el.modalBody.querySelector(".modal-effect-tier");
  if (tierBox) {
    tierBox.querySelectorAll(".tier-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const tier = Number((btn as HTMLElement).dataset.tier) as 3 | 4 | 5;
        const key = (tierBox as HTMLElement).dataset.effectKey || "";
        if (!key || (tier !== 3 && tier !== 4 && tier !== 5)) return;
        state.effectTiers[key] = tier;
        persistUi();
        void persistEffectTiersQuiet();
        if (state.editableDeck) {
          applyEditableToDisplay();
          renderDeckMeta();
        }
        renderEffects();
        openModal(slug);
        showToast(`Efeito classificado como T${tier}.`, "ok");
      });
    });
  }
}

async function persistEffectTiersQuiet(): Promise<void> {
  const body: EffectTiersFile = {
    updated_at: new Date().toISOString(),
    tiers: { ...state.effectTiers },
  };
  if (backendAvailable) {
    try {
      await fetch("/api/effect-tiers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      return;
    } catch {
      /* fall through */
    }
  }
  lsSet(LS_EFFECT_TIERS, body);
}

function closeModal(): void {
  el.modal.hidden = true;
  syncSidePanelBackdrop();
}

function openGuide(): void {
  setPickerPanelOpen(false);
  el.guide.hidden = false;
  el.btnHelp.setAttribute("aria-expanded", "true");
  syncSidePanelBackdrop();
}

function closeGuide(): void {
  el.guide.hidden = true;
  el.btnHelp.setAttribute("aria-expanded", "false");
  syncSidePanelBackdrop();
}

function artNode(
  c: Card,
  opts?: { loading?: "lazy" | "eager" },
): HTMLElement {
  const frame = document.createElement("div");
  frame.className = "art-frame";
  const img = document.createElement("img");
  img.alt = c.nome_pt || c.nome;
  img.loading = opts?.loading ?? "lazy";
  img.decoding = opts?.loading === "eager" ? "sync" : "async";
  // Sem arte local: tenta CDN oficial directamente.
  if (c.image_status === "ok") {
    img.src = cardImageSrc(c);
    img.dataset.fallback = "0";
  } else {
    img.src = prodImageUrl(c.slug);
    img.dataset.fallback = "1";
  }
  img.onerror = () => {
    if (img.dataset.fallback === "0") {
      img.dataset.fallback = "1";
      img.src = prodImageUrl(c.slug);
      return;
    }
    frame.innerHTML = `<span class="missing">sem arte</span>`;
  };
  frame.appendChild(img);
  return frame;
}

function renderDeck(): void {
  const deck = state.deck;
  if (!deck || !state.editableDeck) {
    el.deckHead.hidden = true;
    el.deckToolbar.hidden = true;
    el.deckEmpty.hidden = false;
    el.deckGrid.replaceChildren();
    el.deckGrid.classList.remove("deck-board--animate");
    el.warnings.replaceChildren();
    el.genMeta.textContent = "";
    syncDeckActionButtons();
    return;
  }

  el.deckEmpty.hidden = true;
  renderDeckMeta();
  renderDeckGrid(true);
  syncDeckActionButtons();
}

function filtered(): Card[] {
  const q = state.q.trim().toLowerCase();
  return state.cards.filter((c) => {
    if (state.rarities.size && !state.rarities.has(c.raridade)) return false;
    if (state.types.size && !state.types.has(c.card_type)) return false;
    if (state.tiers.size && !state.tiers.has(String(c.power_tier ?? 1))) {
      return false;
    }
    if (state.onlyEffect && !c.has_effect) return false;
    if (!q) return true;
    return (
      c.nome.toLowerCase().includes(q) ||
      c.nome_pt.toLowerCase().includes(q) ||
      c.slug.toLowerCase().includes(q)
    );
  });
}

function renderChips(
  mount: HTMLElement,
  values: string[],
  selected: Set<string>,
): void {
  mount.innerHTML = "";
  for (const v of values) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "chip";
    btn.textContent = v;
    btn.setAttribute("aria-pressed", selected.has(v) ? "true" : "false");
    btn.addEventListener("click", () => {
      if (selected.has(v)) selected.delete(v);
      else selected.add(v);
      btn.setAttribute("aria-pressed", selected.has(v) ? "true" : "false");
      renderCatalog();
      persistUi();
    });
    mount.appendChild(btn);
  }
}

function renderCatalog(): void {
  const list = filtered();
  el.count.textContent = `${list.length} de ${state.cards.length} cartas`;
  const frag = document.createDocumentFragment();
  for (const c of list) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "cat-card";
    const meta = document.createElement("div");
    meta.className = "cat-meta";
    const name = document.createElement("div");
    name.textContent = c.nome_pt || c.nome;
    const badges = document.createElement("div");
    badges.className = "badge-row";
    badges.innerHTML = `
      <span class="badge ${escapeHtml(c.raridade)}">${escapeHtml(c.raridade)}</span>
      <span class="badge">T${c.power_tier ?? "?"}</span>
      <span class="badge">${escapeHtml(c.card_type)}</span>
    `;
    meta.append(name, cardMetaIcons(c), badges);
    btn.append(artNode(c), meta);
    btn.addEventListener("click", () => openModal(c.slug));
    frag.appendChild(btn);
  }
  el.grid.replaceChildren(frag);
}

function buildEffectRows(): void {
  const map = new Map<string, { text: string; slugs: string[] }>();
  for (const c of state.cards) {
    const raw = (c.desc_pt || "").trim();
    if (!raw || !c.has_effect) continue;
    const key = effectTextKey(raw);
    const cur = map.get(key);
    if (cur) {
      if (!cur.slugs.includes(c.slug)) cur.slugs.push(c.slug);
    } else {
      map.set(key, { text: raw, slugs: [c.slug] });
    }
  }
  state.effectRows = [...map.entries()]
    .map(([key, v]) => ({
      key,
      text: v.text,
      count: v.slugs.length,
      slugs: v.slugs,
    }))
    .sort((a, b) => b.count - a.count || a.text.localeCompare(b.text));
}

/** Normaliza para pesquisa: minúsculas, sem acentos, espaços colapsados */
function normalizeSearch(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\p{L}\p{N}\s]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function effectSearchTokens(q: string): string[] {
  return normalizeSearch(q)
    .split(" ")
    .filter((t) => t.length >= 2);
}

function effectMatchesQuery(text: string, tokens: string[]): boolean {
  if (!tokens.length) return true;
  const hay = normalizeSearch(text);
  return tokens.every((t) => hay.includes(t));
}

function filteredEffectRows(): typeof state.effectRows {
  const tokens = effectSearchTokens(state.effectsQ);
  if (!tokens.length) return state.effectRows;
  return state.effectRows.filter((row) => effectMatchesQuery(row.text, tokens));
}

function renderEffectCards(mount: HTMLElement, slugs: string[]): void {
  const frag = document.createDocumentFragment();
  for (const slug of slugs) {
    const c = state.bySlug.get(slug);
    if (!c) continue;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "effect-card";
    btn.title = c.nome_pt || c.nome;
    const name = document.createElement("div");
    name.className = "effect-card-name";
    name.textContent = c.nome_pt || c.nome;
    const meta = document.createElement("div");
    meta.className = "effect-card-meta";
    meta.innerHTML = `<span class="badge ${escapeHtml(c.raridade)}">${escapeHtml(c.raridade)}</span><span class="badge">T${c.power_tier ?? "?"}</span>`;
    btn.append(artNode(c), name, cardMetaIcons(c), meta);
    btn.addEventListener("click", (ev) => {
      ev.stopPropagation();
      openModal(c.slug);
    });
    frag.appendChild(btn);
  }
  mount.replaceChildren(frag);
}

function renderEffects(): void {
  const rows = filteredEffectRows();
  const tokens = effectSearchTokens(state.effectsQ);
  el.effectsCount.textContent = tokens.length
    ? `${rows.length} de ${state.effectRows.length} efeitos`
    : `${state.effectRows.length} efeitos únicos`;

  if (
    state.expandedEffectKey &&
    !rows.some((r) => r.key === state.expandedEffectKey)
  ) {
    state.expandedEffectKey = null;
  }

  const frag = document.createDocumentFragment();
  for (const row of rows) {
    const cur = state.effectTiers[row.key] ?? null;
    const expanded = state.expandedEffectKey === row.key;
    const article = document.createElement("article");
    article.className = `effect-row${expanded ? " is-expanded" : ""}`;
    article.dataset.key = row.key;
    article.tabIndex = 0;
    article.setAttribute("role", "button");
    article.setAttribute(
      "aria-expanded",
      expanded ? "true" : "false",
    );
    article.title = expanded
      ? "Clica para fechar as cartas"
      : "Clica para ver as cartas deste efeito";

    const toggleExpand = () => {
      state.expandedEffectKey =
        state.expandedEffectKey === row.key ? null : row.key;
      renderEffects();
      persistUi();
    };

    article.addEventListener("click", (ev) => {
      const t = ev.target as HTMLElement;
      if (t.closest(".effect-radios") || t.closest(".effect-cards")) return;
      toggleExpand();
    });
    article.addEventListener("keydown", (ev) => {
      if (ev.key !== "Enter" && ev.key !== " ") return;
      const t = ev.target as HTMLElement;
      if (t.closest(".effect-radios")) return;
      ev.preventDefault();
      toggleExpand();
    });

    const textEl = document.createElement("div");
    textEl.className = "effect-text-btn";
    textEl.innerHTML = `<p class="effect-text">${escapeHtml(row.text)}</p>`;

    const meta = document.createElement("span");
    meta.className = "effect-meta";
    meta.textContent = `${row.count} carta(s)${expanded ? " · abertas" : ""}`;

    const radios = document.createElement("div");
    radios.className = "effect-radios";
    radios.setAttribute("role", "group");
    radios.setAttribute("aria-label", "Tier do efeito");
    radios.innerHTML = [3, 4, 5]
      .map(
        (t) => `
          <label class="radio-pill">
            <input type="radio" name="eff-${escapeHtml(row.key)}" value="${t}" ${cur === t ? "checked" : ""} />
            <span>T${t}</span>
          </label>`,
      )
      .join("");
    radios.querySelectorAll("input[type=radio]").forEach((input) => {
      input.addEventListener("change", () => {
        const v = Number((input as HTMLInputElement).value) as 3 | 4 | 5;
        state.effectTiers[row.key] = v;
      });
      input.addEventListener("click", (ev) => ev.stopPropagation());
    });

    article.append(textEl, meta, radios);

    if (expanded) {
      const cardsWrap = document.createElement("div");
      cardsWrap.className = "effect-cards";
      renderEffectCards(cardsWrap, row.slugs);
      article.appendChild(cardsWrap);
    }

    frag.appendChild(article);
  }
  el.effectsList.replaceChildren(frag);
}

async function saveEffectTiers(): Promise<void> {
  el.effectsStatus.textContent = "A guardar…";
  const body: EffectTiersFile = {
    updated_at: new Date().toISOString(),
    tiers: { ...state.effectTiers },
  };
  if (backendAvailable) {
    try {
      const res = await fetch("/api/effect-tiers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        count?: number;
      };
      if (res.ok && json.ok) {
        el.effectsStatus.textContent = `Guardado (${json.count} efeitos). Volta a gerar decks para aplicar.`;
        showToast("Tiers de efeito guardados.", "ok");
        return;
      }
      el.effectsStatus.textContent = `Falha: ${json.error || res.status}`;
      return;
    } catch {
      /* fall through para localStorage */
    }
  }
  lsSet(LS_EFFECT_TIERS, body);
  const count = Object.keys(body.tiers).length;
  el.effectsStatus.textContent = `Guardado neste navegador (${count} efeitos). Volta a gerar decks para aplicar.`;
  showToast("Tiers de efeito guardados.", "ok");
}

function runGenerate(seed?: number): void {
  if (!state.archetypes) {
    el.genMeta.textContent =
      "Dados em falta. Corre o build (Abrir-Criacao-de-Deck.bat).";
    return;
  }
  const tier = Number(el.tier.value) as SelectableTier;
  if (tier !== 3 && tier !== 4 && tier !== 5) {
    el.genMeta.textContent = "Escolhe Tier 3, 4 ou 5.";
    return;
  }
  const archIds = getSelectedArchetypeIds();
  const monsterTipos = getSelectedTipos();
  const monsterAtributos = getSelectedAttrs();
  if (isLivreMode() && !monsterTipos.length && !monsterAtributos.length) {
    el.genMeta.textContent =
      "Sem arquetípico: escolhe raça e/ou atributo (ex. Dragon, Water).";
    showToast("Escolhe tipo e/ou atributo.", "err");
    return;
  }
  const godsRaw = el.godsMode.value;
  const godsMode: GodsMode =
    godsRaw === "gods_1" || godsRaw === "gods_2" || godsRaw === "gods_3"
      ? godsRaw
      : "off";
  const result = generateDeck({
    cards: state.cards,
    archetypes: state.archetypes,
    archetypeIds: archIds,
    targetTier: tier,
    godsMode,
    seed: seed ?? freshSeed(),
    npcCalibration: state.npcCalibration,
    effectTiers: state.effectTiers,
    monsterTipos,
    monsterAtributos,
    includeSpells: Number(el.qtySpell.value) > 0,
    slotTargets: {
      spell: Number(el.qtySpell.value) || 0,
      equip: Number(el.qtyEquip.value) || 0,
      trap: Number(el.qtyTrap.value) || 0,
    },
    bannedSlugs: bannedSlugsForCurrentConfig(),
  });
  state.deck = result;
  state.lastSeed = result.seed;
  syncEditableFromResult(result);
  renderDeck();
  if (result.total > 0) {
    showToast(`Deck gerado · seed ${result.seed}`, "ok");
  }
}

const NON_RACE = new Set([
  "",
  "spell",
  "trap",
  "equip",
  "field",
  "token",
  "divine-beast",
  "divine beast",
  "divinebeast",
]);

const NON_ATTR = new Set([
  "",
  "spell",
  "trap",
  "equip",
  "field",
  "divine",
  "divine-beast",
  "divine beast",
]);

function isDivineRaceLabel(t: string): boolean {
  const n = t.toLowerCase().replace(/[_-]+/g, " ");
  return n.includes("divine");
}

function buildTipoIconMap(): Map<string, string> {
  const map = new Map<string, string>();
  for (const c of state.cards) {
    const tipo = (c.tipo || "").trim();
    const icon = (c.icone_tipo || "").trim();
    if (!tipo || !icon || map.has(tipo)) continue;
    map.set(tipo, icon);
  }
  return map;
}

function buildAttrIconMap(): Map<string, string> {
  const map = new Map<string, string>();
  for (const c of state.cards) {
    const attr = (c.atributo || "").trim();
    const icon = (c.icone_atributo || "").trim();
    if (!attr || !icon) continue;
    const key = attr.toLowerCase();
    if (map.has(key)) continue;
    map.set(key, icon);
    map.set(attr, icon);
  }
  return map;
}

function syncFilterSummaries(): void {
  const tipos = getSelectedTipos();
  const attrs = getSelectedAttrs();
  const tipoIcons = buildTipoIconMap();
  const attrIcons = buildAttrIconMap();

  fillMenuSummary(el.tiposSummary, tipos, (v) =>
    tipoIconPath(tipoIcons.get(v)),
  );
  fillMenuSummary(el.attrsSummary, attrs, (v) =>
    attrIconPath(attrIcons.get(v) || attrIcons.get(v.toLowerCase())),
  );
}

function fillMenuSummary(
  mount: HTMLElement,
  values: string[],
  iconFor: (v: string) => string | null,
): void {
  mount.replaceChildren();
  mount.classList.toggle("has-icons", values.length > 0);
  if (!values.length) {
    mount.textContent = "qualquer";
    return;
  }
  const show = values.slice(0, 3);
  for (const v of show) {
    const chip = document.createElement("span");
    chip.className = "menu-dd-chip";
    const img = iconImg(iconFor(v), "menu-dd-chip-icon", v);
    if (img) chip.appendChild(img);
    const lab = document.createElement("span");
    lab.textContent = v;
    chip.appendChild(lab);
    mount.appendChild(chip);
  }
  if (values.length > 3) {
    const more = document.createElement("span");
    more.className = "menu-dd-more";
    more.textContent = `+${values.length - 3}`;
    mount.appendChild(more);
  }
}

function renderCheckMenu(
  mount: HTMLElement,
  values: string[],
  selected: Set<string>,
  onChange: () => void,
  iconFor?: (v: string) => string | null,
): void {
  mount.innerHTML = "";
  mount.classList.add("menu-dd-options--cards");
  for (const v of values) {
    const label = document.createElement("label");
    label.className = "menu-check menu-check--card";
    const input = document.createElement("input");
    input.type = "checkbox";
    input.value = v;
    input.checked = selected.has(v);
    input.addEventListener("change", () => {
      if (input.checked) selected.add(v);
      else selected.delete(v);
      onChange();
    });
    const face = document.createElement("span");
    face.className = "menu-check-face";
    const img = iconFor ? iconImg(iconFor(v), "menu-check-icon", v) : null;
    if (img) face.appendChild(img);
    const text = document.createElement("span");
    text.className = "menu-check-label";
    text.textContent = v;
    face.appendChild(text);
    label.append(input, face);
    mount.appendChild(label);
  }
}

function renderTipoAttrMenus(): void {
  const races = [
    ...new Set(
      state.cards
        .filter((c) => c.card_type === "Monster")
        .map((c) => (c.tipo || "").trim())
        .filter((t) => t && !NON_RACE.has(t.toLowerCase()) && !isDivineRaceLabel(t)),
    ),
  ].sort((a, b) => a.localeCompare(b));

  const attrsRaw = [
    ...new Set(
      state.cards
        .filter((c) => c.card_type === "Monster")
        .map((c) => (c.atributo || "").trim())
        .filter((a) => {
          if (!a) return false;
          const n = a.toLowerCase().replace(/[_-]+/g, " ");
          return !NON_ATTR.has(n) && !n.includes("divine");
        }),
    ),
  ].sort((a, b) => a.localeCompare(b));
  const seen = new Set<string>();
  const attrs: string[] = [];
  for (const a of attrsRaw) {
    const n = a.toLowerCase();
    if (seen.has(n)) continue;
    seen.add(n);
    attrs.push(a);
  }

  for (const t of [...state.selectedTipos]) {
    if (!races.includes(t)) state.selectedTipos.delete(t);
  }
  for (const a of [...state.selectedAttrs]) {
    if (!attrs.some((u) => u.toLowerCase() === a.toLowerCase())) {
      state.selectedAttrs.delete(a);
    }
  }

  const tipoIcons = buildTipoIconMap();
  const attrIcons = buildAttrIconMap();

  renderCheckMenu(
    el.tiposOptions,
    races,
    state.selectedTipos,
    () => {
      syncFilterSummaries();
      persistUi();
    },
    (v) => tipoIconPath(tipoIcons.get(v)),
  );
  renderCheckMenu(
    el.attrsOptions,
    attrs,
    state.selectedAttrs,
    () => {
      syncFilterSummaries();
      persistUi();
    },
    (v) => attrIconPath(attrIcons.get(v) || attrIcons.get(v.toLowerCase())),
  );
  syncFilterSummaries();
}

function fillMonsterTipos(): void {
  renderTipoAttrMenus();
}

function fillMonsterAttrs(): void {
  renderTipoAttrMenus();
}

function setMenuOpen(
  kind: "tipos" | "attrs" | "archetype",
  open: boolean,
): void {
  const map = {
    tipos: { panel: el.tiposPanel, btn: el.btnTiposMenu },
    attrs: { panel: el.attrsPanel, btn: el.btnAttrsMenu },
    archetype: { panel: el.archetypePanel, btn: el.btnArchetypeMenu },
  } as const;
  const cur = map[kind];
  cur.panel.hidden = !open;
  cur.btn.setAttribute("aria-expanded", String(open));
  if (open) {
    for (const k of Object.keys(map) as Array<keyof typeof map>) {
      if (k !== kind) {
        map[k].panel.hidden = true;
        map[k].btn.setAttribute("aria-expanded", "false");
      }
    }
  }
}

function syncArchetypeSummary(): void {
  if (!state.archetypes) {
    el.archetypeSummary.textContent = "Por tipo";
    return;
  }
  const selected = state.archetypes.entries.filter((e) =>
    state.selectedArchetypes.has(e.id),
  );
  if (!selected.length || selected.every((e) => e.livre)) {
    el.archetypeSummary.textContent = "Por tipo";
    return;
  }
  const labels = selected
    .filter((e) => !e.livre)
    .map((e) => e.label);
  fillMenuSummary(el.archetypeSummary, labels, () => null);
}

function renderArchetypeChips(): void {
  if (!state.archetypes) return;
  el.archetypeChips.innerHTML = "";
  el.archetypeChips.classList.add("menu-dd-options--cards");
  for (const e of state.archetypes.entries) {
    const label = document.createElement("label");
    label.className = "menu-check menu-check--card";
    const input = document.createElement("input");
    input.type = "checkbox";
    input.value = e.id;
    input.checked = state.selectedArchetypes.has(e.id);
    input.addEventListener("change", () => {
      if (e.livre) {
        state.selectedArchetypes.clear();
        state.selectedArchetypes.add("livre");
      } else {
        state.selectedArchetypes.delete("livre");
        if (input.checked) state.selectedArchetypes.add(e.id);
        else {
          state.selectedArchetypes.delete(e.id);
          if (state.selectedArchetypes.size === 0) {
            state.selectedArchetypes.add("livre");
          }
        }
      }
      renderArchetypeChips();
      syncArchetypeSummary();
      persistUi();
    });
    const face = document.createElement("span");
    face.className = "menu-check-face";
    const text = document.createElement("span");
    text.className = "menu-check-label";
    text.textContent = e.livre ? "Por tipo" : e.label;
    face.appendChild(text);
    label.append(input, face);
    el.archetypeChips.appendChild(label);
  }
  syncArchetypeSummary();
}

function ensureArchetypeSelection(): void {
  if (state.selectedArchetypes.size === 0) {
    state.selectedArchetypes.add("livre");
  }
  renderArchetypeChips();
}

function fillArchetypes(): void {
  if (!state.archetypes) return;
  if (state.selectedArchetypes.size === 0) {
    state.selectedArchetypes.add("livre");
  }
  renderArchetypeChips();
}

function seedEntryToDeck(sEntry: SavedSeedEntry): SavedDeckEntry {
  return {
    id: sEntry.id,
    saved_at: sEntry.saved_at,
    label: sEntry.label || `Seed ${sEntry.seed}`,
    entries: sEntry.result.entries,
    composition: sEntry.result.composition,
    total: sEntry.result.total,
    total_deck_power: sEntry.result.total_deck_power,
    average_power_tier: sEntry.result.average_power_tier,
    seed: sEntry.seed,
    options: sEntry.options,
    warnings: sEntry.result.warnings,
    tags_used: sEntry.result.tags_used,
    meta: {
      archetype_ids: normalizeSeedArchetypeIds(sEntry.options),
      target_tier: sEntry.options.targetTier,
      gods_mode: sEntry.options.godsMode,
      monster_tipos: sEntry.options.monsterTipos ||
        (sEntry.options.monsterTipo ? [sEntry.options.monsterTipo] : []),
      monster_atributos: sEntry.options.monsterAtributos ||
        (sEntry.options.monsterAtributo ? [sEntry.options.monsterAtributo] : []),
      seed: sEntry.seed,
      slot_targets: sEntry.options.slotTargets,
      banned_slugs: sEntry.options.bannedSlugs,
    },
  };
}

async function migrateSeedsIntoDecks(): Promise<void> {
  let seeds: SavedSeedEntry[] = [];
  if (backendAvailable) {
    try {
      const res = await fetch("/api/saved-seeds");
      if (res.ok) {
        const json = (await res.json()) as SavedSeedsFile;
        seeds = Array.isArray(json.seeds) ? json.seeds : [];
      }
    } catch {
      /* ignore */
    }
  }
  if (!seeds.length) {
    const local = lsGet<SavedSeedsFile>(LS_SAVED_SEEDS, {
      updated_at: null,
      seeds: [],
    });
    seeds = Array.isArray(local.seeds) ? local.seeds : [];
  }
  if (!seeds.length) return;

  await fetchSavedDecks();
  if (state.savedDecks.length > 0) return;

  const migrated = seeds.map(seedEntryToDeck);
  state.savedDecks = migrated;
  lsSet(LS_SAVED_DECKS, {
    updated_at: new Date().toISOString(),
    decks: state.savedDecks,
  });
  if (backendAvailable) {
    for (const d of migrated) {
      try {
        await fetch("/api/saved-decks", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(d),
        });
      } catch {
        /* ignore */
      }
    }
  }
  showToast(`Migradas ${migrated.length} seed(s) para Decks salvos.`, "info");
}

async function boot(): Promise<void> {
  const [invRes, archRes, calRes, effRes, bansRes] = await Promise.all([
    fetch("./data/cards.json"),
    fetch("./data/archetype-index.json"),
    fetch("./data/npc-calibration.json"),
    fetch("/api/effect-tiers").catch(() => null),
    fetch("/api/generation-bans").catch(() => null),
  ]);

  if (!invRes.ok) {
    el.genMeta.textContent = "Falta data/cards.json — corre o build.";
    return;
  }

  const inv = (await invRes.json()) as CardsInventory;
  state.cards = inv.cartas;
  state.bySlug = new Map(inv.cartas.map((c) => [c.slug, c]));
  state.versao = inv.versao;
  if (archRes.ok) {
    state.archetypes = (await archRes.json()) as ArchetypeIndex;
  }
  if (calRes.ok) {
    state.npcCalibration = (await calRes.json()) as NpcCalibration;
  }

  // Se o dev-server respondeu aos /api/*, há backend; caso contrário (site
  // estático / GitHub Pages) a persistência passa a usar o localStorage.
  backendAvailable = Boolean((effRes && effRes.ok) || (bansRes && bansRes.ok));

  if (effRes && effRes.ok) {
    const ef = (await effRes.json()) as EffectTiersFile;
    state.effectTiers = { ...(ef.tiers || {}) };
  } else {
    // fallback: ficheiro estático + edições guardadas no navegador
    try {
      const fr = await fetch("./data/effect-tiers.json");
      if (fr.ok) {
        const ef = (await fr.json()) as EffectTiersFile;
        state.effectTiers = { ...(ef.tiers || {}) };
      }
    } catch {
      /* ignore */
    }
    const localEff = lsGet<EffectTiersFile>(LS_EFFECT_TIERS, { tiers: {} });
    if (localEff && localEff.tiers) {
      state.effectTiers = { ...state.effectTiers, ...localEff.tiers };
    }
  }
  if (bansRes && bansRes.ok) {
    const bf = (await bansRes.json()) as GenerationBansFile;
    state.generationBans = { ...(bf.bans || {}) };
  } else {
    try {
      const fr = await fetch("./data/generation-bans.json");
      if (fr.ok) {
        const bf = (await fr.json()) as GenerationBansFile;
        state.generationBans = { ...(bf.bans || {}) };
      }
    } catch {
      /* ignore */
    }
    const localBans = lsGet<GenerationBansFile>(LS_GENERATION_BANS, {
      bans: {},
    });
    if (localBans && localBans.bans) {
      for (const [k, v] of Object.entries(localBans.bans)) {
        const merged = new Set([...(state.generationBans[k] || []), ...v]);
        state.generationBans[k] = [...merged];
      }
    }
  }

  fillArchetypes();
  fillMonsterTipos();
  fillMonsterAttrs();

  const saved = loadSavedUi();
  if (saved) {
    const restoredIds = saved.archetypeIds?.length
      ? saved.archetypeIds
      : saved.archetype
        ? [saved.archetype]
        : ["livre"];
    setArchetypeSelection(restoredIds);
    const tipos =
      saved.monsterTipos?.length
        ? saved.monsterTipos
        : saved.monsterTipo
          ? [saved.monsterTipo]
          : [];
    const attrs =
      saved.monsterAttrs?.length
        ? saved.monsterAttrs
        : saved.monsterAttr
          ? [saved.monsterAttr]
          : [];
    setSelectedFilters(tipos, attrs);
    if (saved.tier) el.tier.value = saved.tier;
    if (saved.godsMode) el.godsMode.value = saved.godsMode;
    if (typeof saved.qtySpell === "number") el.qtySpell.value = String(saved.qtySpell);
    else if (saved.includeSpells === false) el.qtySpell.value = "0";
    if (typeof saved.qtyEquip === "number") el.qtyEquip.value = String(saved.qtyEquip);
    if (typeof saved.qtyTrap === "number") el.qtyTrap.value = String(saved.qtyTrap);
    el.q.value = saved.q || "";
    state.q = el.q.value;
    el.effectsQ.value = saved.effectsQ || "";
    state.effectsQ = el.effectsQ.value;
    state.expandedEffectKey = saved.expandedEffectKey || null;
    state.rarities = new Set(saved.rarities || []);
    state.types = new Set(saved.types || []);
    state.tiers = new Set(saved.tiers || []);
    state.onlyEffect = Boolean(saved.onlyEffect);
    el.onlyEffect.checked = state.onlyEffect;
    if (saved.effectTiers && typeof saved.effectTiers === "object") {
      state.effectTiers = { ...state.effectTiers, ...saved.effectTiers };
    }
  }

  buildEffectRows();
  renderEffects();
  renderChips(
    el.rarityChips,
    sortRarities([...new Set(state.cards.map((c) => c.raridade))]),
    state.rarities,
  );
  renderChips(
    el.typeChips,
    [...new Set(state.cards.map((c) => c.card_type))].sort(),
    state.types,
  );
  renderChips(el.tierChips, ["1", "2", "3", "4", "5"], state.tiers);
  renderCatalog();
  renderDeck();

  if (saved?.tab) switchTab(saved.tab);
  else syncToolbarFilters(activeTab());

  if (saved?.lastSeed != null && Number.isFinite(saved.lastSeed)) {
    try {
      runGenerate(saved.lastSeed);
    } catch (err) {
      console.warn("Falha a restaurar deck:", err);
    }
  }

  if (saved && typeof saved.scrollY === "number") {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        window.scrollTo(0, saved.scrollY);
      });
    });
  }

  el.tabCreate.addEventListener("click", () => switchTab("create"));
  el.tabCatalog.addEventListener("click", () => switchTab("catalog"));
  el.tabEffects.addEventListener("click", () => switchTab("effects"));
  el.btnFiltersToggle.addEventListener("click", () => {
    setToolbarFiltersOpen(!el.appRoot.classList.contains("is-filters-open"));
  });
  el.btnEmptyGenerate.addEventListener("click", () => {
    el.btnGenerate.click();
  });
  el.btnEmptyAdd.addEventListener("click", () => openPickerPanel());
  el.btnTiposMenu.addEventListener("click", (ev) => {
    ev.stopPropagation();
    setMenuOpen("tipos", el.tiposPanel.hidden);
  });
  el.btnAttrsMenu.addEventListener("click", (ev) => {
    ev.stopPropagation();
    setMenuOpen("attrs", el.attrsPanel.hidden);
  });
  el.btnArchetypeMenu.addEventListener("click", (ev) => {
    ev.stopPropagation();
    setMenuOpen("archetype", el.archetypePanel.hidden);
  });
  document.addEventListener("click", (ev) => {
    const t = ev.target;
    if (!(t instanceof Element)) return;
    if (!t.closest("#field-monster-tipo")) setMenuOpen("tipos", false);
    if (!t.closest("#field-monster-attr")) setMenuOpen("attrs", false);
    if (!t.closest("#field-archetype")) setMenuOpen("archetype", false);
  });
  el.tier.addEventListener("change", () => persistUi());
  el.godsMode.addEventListener("change", () => persistUi());
  el.qtySpell.addEventListener("change", () => persistUi());
  el.qtyEquip.addEventListener("change", () => persistUi());
  el.qtyTrap.addEventListener("change", () => persistUi());
  el.btnGenerate.addEventListener("click", () => {
    runGenerate(freshSeed());
    persistUi();
  });
  el.btnSaveDeck.addEventListener("click", () => {
    void saveCurrentDeck();
  });
  el.btnSavedDecks.addEventListener("click", () => {
    const open = Boolean(el.decksPanel.hidden);
    setDecksPanelOpen(open);
    if (open) void fetchSavedDecks();
  });
  el.btnCloseDecks.addEventListener("click", () => setDecksPanelOpen(false));
  el.btnExportDeck.addEventListener("click", () => exportCurrentDeck());
  el.btnAddCard.addEventListener("click", () => openPickerPanel());
  el.btnClosePicker.addEventListener("click", () => setPickerPanelOpen(false));
  document.getElementById("picker-backdrop")?.addEventListener("click", () => {
    setPickerPanelOpen(false);
  });
  el.pickerQ.addEventListener("input", () => {
    state.pickerQ = el.pickerQ.value;
    renderPicker();
  });
  el.btnSaveEffects.addEventListener("click", () => {
    void saveEffectTiers();
  });
  el.effectsQ.addEventListener("input", () => {
    state.effectsQ = el.effectsQ.value;
    renderEffects();
    persistUi();
  });
  el.q.addEventListener("input", () => {
    state.q = el.q.value;
    renderCatalog();
    persistUi();
  });
  el.onlyEffect.addEventListener("change", () => {
    state.onlyEffect = el.onlyEffect.checked;
    renderCatalog();
    persistUi();
  });
  el.modalClose.addEventListener("click", closeModal);
  el.modalBackdrop.addEventListener("click", closeModal);
  el.btnHelp.addEventListener("click", openGuide);
  el.guideClose.addEventListener("click", closeGuide);
  el.guideBackdrop.addEventListener("click", closeGuide);
  document.addEventListener("keydown", (ev) => {
    if (ev.key !== "Escape") return;
    if (!el.guide.hidden) {
      closeGuide();
      return;
    }
    if (!el.modal.hidden) {
      closeModal();
      return;
    }
    setMenuOpen("tipos", false);
    setMenuOpen("attrs", false);
    setMenuOpen("archetype", false);
    if (!el.decksPanel.hidden) setDecksPanelOpen(false);
    if (!el.pickerPanel.hidden) setPickerPanelOpen(false);
    if (state.qtyPopoverSlug) closeQtyPopover();
    if (el.appRoot.classList.contains("is-filters-open")) {
      setToolbarFiltersOpen(false);
    }
  });

  void migrateSeedsIntoDecks().then(() => fetchSavedDecks());
  ensureSidePanelBackdrop();
  window
    .matchMedia("(max-width: 720px)")
    .addEventListener("change", syncSidePanelBackdrop);
  syncDeckActionButtons();

  document.addEventListener("click", (ev) => {
    if (!state.qtyPopoverSlug) return;
    const target = ev.target;
    if (!(target instanceof Element)) return;
    const wrap = target.closest(".deck-slot-wrap");
    if (wrap?.getAttribute("data-slug") === state.qtyPopoverSlug) return;
    closeQtyPopover();
  });

  let scrollTimer: number | null = null;
  window.addEventListener(
    "scroll",
    () => {
      if (scrollTimer != null) window.clearTimeout(scrollTimer);
      scrollTimer = window.setTimeout(() => persistUi(), 120);
    },
    { passive: true },
  );
  window.addEventListener("beforeunload", () => persistUi());
  window.addEventListener("pagehide", () => persistUi());
  // Backup: live reload pode chegar entre eventos; mantem snapshot fresco
  setInterval(() => persistUi(), 1500);
}

boot().catch((err) => {
  console.error(err);
  el.genMeta.textContent = String(err);
});
