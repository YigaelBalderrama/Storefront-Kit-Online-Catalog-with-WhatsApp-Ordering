import { ScryfallCardResponse } from '../interfaces/scryfall-response';
import { ScryfallCard } from '../models/scryfall-card';

export const SCRYFALL_RESPONSE: ScryfallCardResponse = {
  id: 'test-sol-ring',
  name: 'Sol Ring',
  scryfall_uri: 'https://scryfall.com/card/cmm/396/sol-ring',
  image_uris: { normal: 'https://cards.scryfall.io/normal/front/test.jpg' },
  type_line: 'Artifact',
  oracle_text: '{T}: Add {C}{C}.',
  set_name: 'Commander Masters',
  collector_number: '396',
};

export const SCRYFALL_CARD: ScryfallCard = {
  id: SCRYFALL_RESPONSE.id,
  name: SCRYFALL_RESPONSE.name,
  image: SCRYFALL_RESPONSE.image_uris!.normal!,
  url: SCRYFALL_RESPONSE.scryfall_uri,
  typeLine: SCRYFALL_RESPONSE.type_line,
  oracleText: SCRYFALL_RESPONSE.oracle_text!,
  setName: SCRYFALL_RESPONSE.set_name,
  collectorNumber: SCRYFALL_RESPONSE.collector_number,
};
