import { ScryfallCardResponse } from '../interfaces/scryfall-response';
import { normalizeProductName } from '../models/inventory';
import { ScryfallCard, isScryfallCard } from '../models/scryfall-card';

export function mapScryfallCollection(
  response: unknown,
  names: readonly string[],
): ReadonlyMap<string, ScryfallCard> {
  if (
    !response ||
    typeof response !== 'object' ||
    !('data' in response) ||
    !Array.isArray(response.data)
  )
    throw new Error('INVALID_SCRYFALL_RESPONSE');
  const requested = new Set(names.map(normalizeProductName));
  const matches = new Map<string, ScryfallCard>();
  for (const value of response.data as unknown[]) {
    if (!value || typeof value !== 'object') throw new Error('INVALID_SCRYFALL_RESPONSE');
    const source = value as ScryfallCardResponse;
    if (source.card_faces !== undefined && !Array.isArray(source.card_faces))
      throw new Error('INVALID_SCRYFALL_RESPONSE');
    const faces = source.card_faces ?? [];
    const card: ScryfallCard = {
      id: source.id,
      name: source.name,
      image: source.image_uris?.normal ?? faces[0]?.image_uris?.normal ?? '',
      url: source.scryfall_uri,
      typeLine: source.type_line,
      oracleText: source.oracle_text ?? faces.map((face) => face?.oracle_text ?? '').join('\n\n'),
      setName: source.set_name,
      collectorNumber: source.collector_number,
    };
    if (!isScryfallCard(card)) throw new Error('INVALID_SCRYFALL_RESPONSE');
    const aliases = [
      source.name,
      source.printed_name,
      ...faces.flatMap((face) => [face?.name, face?.printed_name]),
    ];
    for (const alias of aliases) {
      if (typeof alias !== 'string') continue;
      const key = normalizeProductName(alias);
      if (requested.has(key)) matches.set(key, card);
    }
  }
  return matches;
}
