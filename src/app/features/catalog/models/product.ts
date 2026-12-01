import { ScryfallCard } from './scryfall-card';
import { StoredSealedProduct } from './sealed-product';

export interface Product {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly category: string;
  readonly image: string;
  readonly price: number;
  readonly stock: number;
  readonly isNew?: boolean;
  readonly scryfall?: ScryfallCard;
  readonly sealedProduct?: StoredSealedProduct;
}
