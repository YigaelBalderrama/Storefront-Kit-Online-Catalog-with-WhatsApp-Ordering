export interface ScryfallFaceResponse {
  readonly name: string;
  readonly printed_name?: string;
  readonly oracle_text?: string;
  readonly image_uris?: { readonly normal?: string };
}

export interface ScryfallCardResponse {
  readonly id: string;
  readonly name: string;
  readonly printed_name?: string;
  readonly scryfall_uri: string;
  readonly type_line: string;
  readonly oracle_text?: string;
  readonly set_name: string;
  readonly collector_number: string;
  readonly image_uris?: { readonly normal?: string };
  readonly card_faces?: readonly ScryfallFaceResponse[];
}
