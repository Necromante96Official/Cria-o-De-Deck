/** Paths for attribute / type / rarity icon packs under assets/. */

export function attrIconPath(iconeAtributo?: string): string | null {
  const key = (iconeAtributo || "").trim();
  if (!key) return null;
  return `./assets/atributos/${encodeURIComponent(key)}.webp`;
}

export function tipoIconPath(iconeTipo?: string): string | null {
  const key = (iconeTipo || "").trim().toLowerCase();
  if (!key) return null;
  return `./assets/tipos/${encodeURIComponent(key)}.webp`;
}

/** Uses raridade_arquivo (N→C) so Common maps to rarity_C.webp. */
export function rarityIconPath(raridadeArquivo?: string): string | null {
  const key = (raridadeArquivo || "").trim().toUpperCase();
  if (!key) return null;
  return `./assets/raridade/rarity_${encodeURIComponent(key)}.webp`;
}
