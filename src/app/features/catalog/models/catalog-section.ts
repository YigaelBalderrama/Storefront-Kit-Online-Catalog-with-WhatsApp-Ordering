export const CATALOG_SECTIONS = ['Magic the Gathering', 'Gundam Card Game', 'Pokemon TCG'] as const;

export type CatalogSection = (typeof CATALOG_SECTIONS)[number];

export function parseCatalogSection(value: unknown): CatalogSection | undefined {
  if (typeof value !== 'string') return undefined;
  const normalized = value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/:/g, '')
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase();
  return CATALOG_SECTIONS.find((section) => section.toLowerCase() === normalized);
}
