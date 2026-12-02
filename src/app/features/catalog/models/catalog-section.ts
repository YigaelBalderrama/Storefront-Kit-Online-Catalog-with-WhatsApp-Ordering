export const CATALOG_SECTIONS = ['Yu-Gi-Oh!', 'MTG', 'Pokémon'] as const;

export type CatalogSection = (typeof CATALOG_SECTIONS)[number];

const SECTION_ALIASES: Readonly<Record<string, CatalogSection>> = {
  yugioh: 'Yu-Gi-Oh!',
  ygo: 'Yu-Gi-Oh!',
  mtg: 'MTG',
  magic: 'MTG',
  magicthegathering: 'MTG',
  pokemon: 'Pokémon',
  pokemontcg: 'Pokémon',
};

export function parseCatalogSection(value: unknown): CatalogSection | undefined {
  if (typeof value !== 'string') return undefined;
  const normalized = value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
  return Object.hasOwn(SECTION_ALIASES, normalized) ? SECTION_ALIASES[normalized] : undefined;
}

export function sectionName(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const name = value.normalize('NFKC').trim().replace(/\s+/g, ' ');
  return /[\p{L}\p{N}]/u.test(name) ? name : undefined;
}

function sectionKey(name: string): string {
  return (parseCatalogSection(name) ?? name)
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/\s+(?:tcg|trading card game|card game)$/, '')
    .replace(/[^\p{L}\p{N}]/gu, '');
}

export function resolveCatalogSection(
  value: unknown,
  existing: readonly string[],
): string | undefined {
  const name = sectionName(value);
  if (!name) return undefined;
  const canonical = parseCatalogSection(name);
  if (canonical) return canonical;
  const key = sectionKey(name);
  return existing.find((section) => sectionKey(section) === key) ?? name;
}

export function mergeCatalogSections(
  existing: readonly string[],
  incoming: readonly string[],
): readonly string[] {
  const sections: string[] = [];
  for (const value of [...existing, ...incoming]) {
    const name = resolveCatalogSection(value, sections);
    if (name && !sections.includes(name)) sections.push(name);
  }
  return sections;
}
