---
name: UI e pesos deck
overview: Reformular a UI vanilla (compacta, painéis/toasts sincronizados), unificar persistência em Decks salvos com seed inteligente, multi-select de tipos/atributos com arquétipos, excluir Deuses/Divine-Beast do fluxo por tipo, e recalcular poder com raridade + efeito remapeado + corpo por faixas de ATK.
todos:
  - id: power-core
    content: "Atualizar card-power/power-tier: efeito 1-3, corpo por ATK, cardDeckPower e bandas T3-T5"
    status: completed
  - id: generator-filters
    content: Multi-select tipos/atributos + exclusão Deuses/Divine-Beast + filtros em arquétipos
    status: completed
  - id: modal-effect-tier
    content: T3/T4/T5 no modal da carta sincronizado com effect-tiers
    status: completed
  - id: ui-compact
    content: "HTML/CSS/main: toolbar, menus aninhados multi-check, toasts, painéis sincronizados"
    status: completed
  - id: unified-decks
    content: Unificar persistência Decks salvos (lista+seed+opções), migrar seeds, API/UI
    status: completed
  - id: validate
    content: typecheck + smoke de geração, deuses, tiers e save/load
    status: completed
isProject: false
---

# Redesign UI + sistema de peso e decks

## Contexto atual

Stack vanilla: [`public/index.html`](public/index.html) + [`public/styles.css`](public/styles.css) + [`src/app/main.ts`](src/app/main.ts) (~2.3k linhas). Lógica em [`src/lib/card-power.ts`](src/lib/card-power.ts), [`src/lib/power-tier.ts`](src/lib/power-tier.ts), [`src/lib/deck-generator.ts`](src/lib/deck-generator.ts).

Hoje: poder do deck = `raridade(1–4) + efeito(3|4|5)`; corpo ATK só entra no `power_tier` de catálogo; tipo/atributo são selects únicos e só no modo “Por tipo”; seeds e decks são sistemas separados; modal da carta não permite tier de efeito.

## Decisões fechadas

- **Corpo (mandante = ATK):** faixas por ATK — `≤1000→1`, `1001–1600→2`, `1601–2000→3`, `2001–2500→4`, `2501–3500→5`, `3501–4000→6`, `≥4001→7`. DEF nas faixas do pedido é referência típica; empatas de DEF se resolvem pelo ATK.
- **Efeito no poder do deck:** `T3→1`, `T4→2`, `T5→3` (0 se sem efeito).
- **Raridade:** `N=1 R=2 SR=3 UR=4` (já existe).
- **Poder da carta:** `raridade + efeito_remap + corpo` (não-monstro: corpo = 0).
- **Persistência:** um só sistema **Decks salvos** (opção A): lista de cartas + seed + opções de geração. Remover fluxo separado “Salvar seed / Seeds salvas” da UI (API antiga pode migrar/ler uma vez).

## 1. Núcleo de poder

Arquivos: [`src/lib/card-power.ts`](src/lib/card-power.ts), [`src/lib/power-tier.ts`](src/lib/power-tier.ts), tipos em [`src/types/card.ts`](src/types/card.ts).

- Atualizar `deckEffectWeight` para devolver **1|2|3** a partir do tier manual/heurístico (não mais 3|4|5 crus).
- Substituir `bodyWeight` pelas faixas ATK acima; usar no `cardDeckPower`.
- Recalibrar `powerBandForTier` (T3/T4/T5) para a nova escala (máx. por carta ~4+3+7=14 → soma de ~40 cópias bem maior); derivar bandas a partir de médias NPC se existirem, senão faixas proporcionais à escala antiga.
- Em `enrichCardPower` / inventário: `card_power` e `body_weight` passam a refletir a fórmula nova; catálogo mostra breakdown coerente.

## 2. Geração: multi-select, deuses, arquétipos

Arquivo principal: [`src/lib/deck-generator.ts`](src/lib/deck-generator.ts).

- Opções: `monsterTipos: string[]`, `monsterAtributos: string[]` (substituir singular; manter compat de leitura do singular se vier de saves antigos).
- **Por tipo / filtros:** monstro entra se `(tipos vazio OU tipo ∈ selecionados) AND (attrs vazio OU attr ∈ selecionados)`.
- **Sempre excluir** do pool de raça/atributo: `GOD_SLUGS` + `tipo` Divine-Beast + atributo Divine (Slifer nunca entra em Dragon).
- Remover Divine-Beast / Divine da lista de tipos/atributos na UI.
- **Arquétipos + filtros:** aplicar `monsterTipos`/`monsterAtributos` também no pool arquetípico (hoje os params são ignorados fora de `livre`); UI deixa tipo/atributo sempre disponíveis junto com chips de arquétipo (multi).
- “Por tipo” deixa de ser modo exclusivo que esconde filtros: arquétipos multi + tipos multi + atributos multi convivem; `livre` = sem tema arquetípico.

## 3. Tier de efeito no modal da carta

Em [`src/app/main.ts`](src/app/main.ts) `openModal`:

- Se `has_effect` e `desc_pt`, mostrar botões **T3 / T4 / T5** (igual aba Efeitos).
- Ao escolher: atualizar `state.effectTiers[effectTextKey]`, persistir (`/api/effect-tiers` + localStorage), toast de confirmação, recalcular poder do deck aberto e breakdown no modal.
- Aba Efeitos permanece como editor em massa; ambos leem/escrevem o mesmo mapa.

## 4. UI compacta e sincronizada

Arquivos: [`public/index.html`](public/index.html), [`public/styles.css`](public/styles.css), [`src/app/main.ts`](src/app/main.ts).

Layout alvo (sem mudar stack):

```mermaid
flowchart LR
  Toolbar[Toolbar compacta]
  Filters[Menus aninhados]
  Stage[Deck stage]
  Panels[Painéis laterais]
  Toast[Toasts]
  Modal[Modal carta]
  Toolbar --> Filters
  Toolbar --> Stage
  Stage --> Panels
  Modal --> Toast
  Filters --> Stage
  Panels --> Stage
```

- **Toolbar:** gerar, salvar deck, decks salvos, exportar, adicionar carta — menos botões flat.
- **Menus com menus:** dropdowns compactos para Tipo (multi-check), Atributo (multi-check), Dificuldade, Deuses, quotas Magia/Equip/Trap; chips de arquétipo em grupo recolhível.
- **Painéis:** unificar “Decks salvos” (+ picker); fechar exclusivos via `closeAllSidePanels` já existente; backdrop mobile.
- **Toasts:** camada leve (`showToast`) para salvar, tier de efeito, erros — em vez de só status em texto no painel.
- **Catálogo / Efeitos:** densidade maior (grid/lista mais apertada); filtros em barra compacta; estado de tiers e poder compartilhado com Criar Deck.

## 5. Decks salvos com seed inteligente

Tipos: unificar em `SavedDeckEntry` expandido em [`src/types/card.ts`](src/types/card.ts):

- `entries`, composição, poderes
- `seed` + `options` (archetypeIds, tipos[], atributos[], tier, gods, quotas, bans)
- label auto: tema + filtros + dificuldade + seed curto

Fluxo UI:

- **Salvar deck** grava snapshot atual + seed + opções.
- **Carregar:** restaura opções + lista editável (não força regenerar); ação secundária “Regenerar com esta seed” chama `runGenerate(seed)`.
- Migrar `saved-seeds` → entradas de deck na primeira carga (se houver seeds e poucos decks).
- API: preferir `/api/saved-decks`; seeds antigas só para migração.

Seed “inteligente”: ao gerar, seed continua determinística (`mulberry32`); label e metadados passam a descrever filtros multi e arquétipos para reabertura fiel.

## 6. Validação

- `npm run typecheck`
- Gerar deck: multi tipo/attr; confirmar Slifer fora de Dragon; Divine-Beast ausente do seletor.
- Modal: tier de efeito → poder do deck muda; aba Efeitos reflete.
- Salvar/carregar deck com seed + regenerar.
- Conferir bandas T3/T4/T5 ainda produzem decks viáveis após recalibração.

## Fora de escopo

- Migrar para React/Vue.
- Alterar catálogo de cartas do jogo ou imagens.
- Redesign visual “de marca” além de compactação/organização no tema dark/gold atual.
