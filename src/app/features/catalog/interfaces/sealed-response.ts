export interface SealedSetResponse {
  readonly id: number;
  readonly name: string;
  readonly abbreviation?: string | null;
}

export interface SealedProductResponse {
  readonly id: number;
  readonly name: string;
  readonly image_url: string;
  readonly rarity?: string | null;
  readonly number?: string | null;
}
