import { NEW_PRODUCT_IMAGE } from '../models/inventory';
import type { CatalogSection } from '../models/catalog-section';

export const PRODUCT_SECTION_IMAGES_CONFIG = {
  images: {
    MTG: '/images/mtgCommander.svg',
    Pokémon: '/images/pokemonAcademic.svg',
    'Yu-Gi-Oh!': '/images/yugiohLogo.svg',
  } satisfies Readonly<Record<CatalogSection, string>>,
  defaultImage: NEW_PRODUCT_IMAGE,
} as const;
