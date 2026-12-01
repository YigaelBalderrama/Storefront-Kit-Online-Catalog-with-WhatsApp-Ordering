import { ScryfallCard } from './scryfall-card';
import { SealedProduct } from './sealed-product';

export interface RestockEntry {
  readonly name: string;
  readonly quantity: number;
  readonly price: number;
  readonly scryfall?: ScryfallCard;
  readonly category?: string;
  readonly sealedProduct?: SealedProduct;
}
