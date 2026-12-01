import { mapScryfallCollection } from './scryfall';
import { SCRYFALL_CARD, SCRYFALL_RESPONSE } from '../testing/scryfall-fixture';

describe('Scryfall mapping', () => {
  it('matches normalized names independently of response order and omits unknown names', () => {
    const result = mapScryfallCollection({ data: [SCRYFALL_RESPONSE] }, [
      'Unknown',
      ' SOL   RING ',
    ]);
    expect(result.size).toBe(1);
    expect(result.get('sol ring')).toEqual(SCRYFALL_CARD);
    expect(result.has('unknown')).toBe(false);
  });

  it('uses the front image and both rules texts for double faced cards', () => {
    const result = mapScryfallCollection(
      {
        data: [
          {
            ...SCRYFALL_RESPONSE,
            name: 'Front // Back',
            image_uris: undefined,
            oracle_text: undefined,
            card_faces: [
              {
                name: 'Front',
                oracle_text: 'Front rules',
                image_uris: SCRYFALL_RESPONSE.image_uris,
              },
              { name: 'Back', oracle_text: 'Back rules' },
            ],
          },
        ],
      },
      ['Front'],
    );
    expect(result.get('front')).toMatchObject({
      name: 'Front // Back',
      image: SCRYFALL_CARD.image,
      oracleText: 'Front rules\n\nBack rules',
    });
  });

  it('returns an empty result when Scryfall finds no cards', () => {
    expect(
      mapScryfallCollection({ data: [], not_found: [{ name: 'Unknown' }] }, ['Unknown']).size,
    ).toBe(0);
  });

  it('rejects malformed data and untrusted image or card URLs', () => {
    for (const response of [
      null,
      {},
      { data: [null] },
      { data: [{ ...SCRYFALL_RESPONSE, scryfall_uri: 'javascript:alert(1)' }] },
      {
        data: [
          {
            ...SCRYFALL_RESPONSE,
            image_uris: { normal: 'https://cards.scryfall.io.evil.test/image.jpg' },
          },
        ],
      },
    ]) {
      expect(() => mapScryfallCollection(response, ['Sol Ring'])).toThrow(
        'INVALID_SCRYFALL_RESPONSE',
      );
    }
  });
});
