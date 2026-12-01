import { ScryfallCard } from './scryfall-card';
import { CatalogSection } from './catalog-section';
import { SealedProduct } from './sealed-product';

export interface RestockEntry {
  readonly name: string;
  readonly quantity: number;
  readonly price: number;
  readonly scryfall?: ScryfallCard;
  readonly category?: CatalogSection;
  readonly sealedProduct?: SealedProduct;
}
