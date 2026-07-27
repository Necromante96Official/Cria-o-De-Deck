import fs from "node:fs";

const p = "c:/Users/Clinica/Desktop/@LucasTavares/DeckBuildingSystem/public/styles.css";
let s = fs.readFileSync(p, "utf8");
const marker = ".create-controls--compact {";
const idx = s.indexOf(marker);
if (idx < 0) throw new Error("marker not found");
const commentStart = s.lastIndexOf("/*", idx);
const head = s.slice(0, commentStart);

const compact = `/* --- Compact controls / nested menus / toasts --- */
.create-controls--compact {
  display: flex;
  flex-direction: column;
  flex-wrap: nowrap;
  align-items: stretch;
  width: 100%;
  gap: 0.55rem;
}

.create-controls--compact .menu-block,
.create-controls--compact .actions--compact {
  width: 100%;
  box-sizing: border-box;
}

.create-controls--compact .filter-quota {
  border-left: none;
  padding-left: 0;
  flex: unset;
  width: 100%;
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: 0.45rem 0.65rem;
}

.create-controls--compact .filter-quota .field-qty {
  flex: 1 1 5.5rem;
  min-width: 4.5rem;
  width: auto;
}

.create-controls--compact .actions,
.create-controls--compact .actions--compact {
  margin-left: 0;
  width: 100%;
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
  align-self: stretch;
}

.create-controls--compact .actions--compact .btn {
  flex: 0 1 auto;
}

.create-controls--compact .actions--compact .btn.primary {
  flex: 0 0 auto;
  min-width: 8.5rem;
}

.menu-block {
  border: 1px solid var(--line);
  background: rgba(0, 0, 0, 0.22);
  padding: 0;
  width: 100%;
}

.menu-block-summary {
  cursor: pointer;
  list-style: none;
  padding: 0.45rem 0.7rem;
  font-size: 0.72rem;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--gold);
  user-select: none;
}

.menu-block-summary::-webkit-details-marker {
  display: none;
}

.menu-block-body {
  padding: 0.35rem 0.7rem 0.7rem;
  display: flex;
  flex-direction: column;
  gap: 0.55rem;
  width: 100%;
  box-sizing: border-box;
}

.filter-row--menus {
  display: flex;
  flex-wrap: wrap;
  gap: 0.45rem;
  align-items: flex-end;
  width: 100%;
}

.field--compact {
  min-width: 7.5rem;
  flex: 1 1 7.5rem;
}

.menu-dd {
  position: relative;
  flex: 1 1 9rem;
  min-width: 8.5rem;
}

.menu-dd-toggle {
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.15rem;
  padding: 0.35rem 0.55rem;
  border: 1px solid var(--line);
  background: rgba(0, 0, 0, 0.35);
  color: var(--ink);
  cursor: pointer;
  font: inherit;
  text-align: left;
}

.menu-dd-toggle:hover,
.menu-dd-toggle[aria-expanded="true"] {
  border-color: var(--line-strong);
  background: var(--gold-soft);
}

.menu-dd-label {
  font-size: 0.65rem;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--muted);
}

.menu-dd-value {
  font-size: 0.82rem;
  color: var(--ink);
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.menu-dd-panel {
  position: absolute;
  z-index: 50;
  top: calc(100% + 4px);
  left: 0;
  min-width: 100%;
  width: max(100%, 12rem);
  max-height: 220px;
  overflow: auto;
  border: 1px solid var(--line-strong);
  background: #140f0c;
  box-shadow: 0 12px 28px rgba(0, 0, 0, 0.45);
  padding: 0.35rem;
}

.menu-dd-options {
  display: flex;
  flex-direction: column;
  gap: 0.15rem;
}

.menu-check {
  display: flex;
  align-items: center;
  gap: 0.45rem;
  padding: 0.28rem 0.35rem;
  cursor: pointer;
  font-size: 0.86rem;
  color: var(--ink);
}

.menu-check:hover {
  background: var(--gold-soft);
}

.menu-check input {
  accent-color: var(--gold);
}

.chips--wrap {
  flex-wrap: wrap;
}

.actions--compact {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
  width: 100%;
}

.actions--compact .btn {
  flex: 0 1 auto;
}

.toast-host {
  position: fixed;
  z-index: 120;
  right: 1rem;
  bottom: 1rem;
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
  pointer-events: none;
  max-width: min(360px, calc(100vw - 2rem));
}

.toast {
  pointer-events: auto;
  padding: 0.65rem 0.85rem;
  border: 1px solid var(--line);
  background: rgba(18, 14, 12, 0.96);
  color: var(--ink);
  font-size: 0.88rem;
  box-shadow: 0 10px 24px rgba(0, 0, 0, 0.4);
  animation: toastIn 0.22s ease both;
}

.toast--ok {
  border-color: rgba(111, 168, 118, 0.55);
}
.toast--err {
  border-color: rgba(209, 107, 92, 0.6);
}
.toast--info {
  border-color: var(--line-strong);
}
.toast--out {
  opacity: 0;
  transform: translateY(6px);
  transition: 0.25s ease;
}

@keyframes toastIn {
  from {
    opacity: 0;
    transform: translateY(8px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.modal-effect-tier {
  margin: 0.75rem 0 0.35rem;
  padding: 0.55rem 0.65rem;
  border: 1px solid var(--line);
  background: rgba(0, 0, 0, 0.28);
}

.modal-effect-tier-label {
  margin: 0 0 0.4rem;
  font-size: 0.68rem;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--muted);
}

.modal-effect-tier .tier-btns {
  display: flex;
  gap: 0.35rem;
}

.modal-effect-tier .tier-btn {
  min-width: 2.4rem;
  padding: 0.3rem 0.45rem;
  border: 1px solid var(--line);
  background: transparent;
  color: var(--ink);
  cursor: pointer;
  font: inherit;
  font-size: 0.8rem;
}

.modal-effect-tier .tier-btn.is-on,
.modal-effect-tier .tier-btn:hover {
  border-color: var(--gold);
  background: var(--gold-soft);
  color: var(--gold);
}

.warning-line {
  margin: 0;
  line-height: 1.35;
}

@media (max-width: 720px) {
  .filter-row--menus {
    flex-direction: column;
    align-items: stretch;
  }
  .menu-dd,
  .field--compact {
    min-width: 0;
    width: 100%;
  }
  .create-controls--compact .actions--compact {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .create-controls--compact .actions--compact .btn.primary {
    grid-column: 1 / -1;
    width: 100%;
    min-width: 0;
  }
  .toast-host {
    left: 1rem;
    right: 1rem;
    max-width: none;
  }
}
`;

fs.writeFileSync(p, head + compact);

let s2 = fs.readFileSync(p, "utf8");
s2 = s2.replace(
  `.warnings {
  margin: 0 0 1rem;
  color: var(--danger);
  font-size: 0.88rem;
  min-height: 1.1em;
}`,
  `.warnings {
  margin: 0 0 1rem;
  color: var(--danger);
  font-size: 0.88rem;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  white-space: normal;
}

.warnings:empty {
  display: none;
}`,
);
fs.writeFileSync(p, s2);
console.log("ok stretch=", s2.includes("align-items: stretch"));
