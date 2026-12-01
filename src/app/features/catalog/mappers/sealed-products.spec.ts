import {
  parseSealedProducts,
  parseSealedSets,
  rankSealedProducts,
  selectProductSets,
} from './sealed-products';
import { SEALED_PRODUCT, SEALED_RESPONSE } from '../testing/sealed-product-fixture';

describe('Sealed product image matching', () => {
  it('finds expansions by full name or code without matching unrelated sets', () => {
    const sets = [
      { id: 1, name: 'SV08: Surging Sparks', abbreviation: 'SSP' },
      { id: 2, name: 'Starter Deck 01: Heroic Beginnings', abbreviation: 'ST01' },
      { id: 3, name: 'Foundations', abbreviation: 'FDN' },
    ];
    expect(selectProductSets('Pokémon Surging Sparks Booster Box', sets)).toEqual([sets[0]]);
    expect(selectProductSets('Gundam ST01 Starter Deck', sets)).toEqual([sets[1]]);
    expect(selectProductSets('Heroic Beginnings Starter Deck', sets)).toEqual([sets[1]]);
    expect(selectProductSets('Unknown Booster Box', sets)).toEqual([]);
  });

  it('ranks the exact package ahead of cases and ignores unrelated images', () => {
    const caseProduct = { ...SEALED_PRODUCT, id: 2, name: 'Surging Sparks Booster Box Case' };
    const unrelated = { ...SEALED_PRODUCT, id: 3, name: 'Foundations Beginner Box' };
    expect(
      rankSealedProducts('Pokémon Surging Sparks Booster Box', [
        caseProduct,
        unrelated,
        SEALED_PRODUCT,
      ]),
    ).toEqual([SEALED_PRODUCT, caseProduct]);
  });

  it('accepts only sealed data and trusted product images', () => {
    expect(
      parseSealedProducts(
        { ...SEALED_RESPONSE, products: [{ ...SEALED_RESPONSE.products[0], rarity: 'None' }] },
        'Pokemon TCG',
      ),
    ).toEqual([SEALED_PRODUCT]);
    expect(parseSealedProducts(SEALED_RESPONSE, 'Pokemon TCG')).toEqual([SEALED_PRODUCT]);
    expect(() =>
      parseSealedProducts({ ...SEALED_RESPONSE, product_type: 'cards' }, 'Pokemon TCG'),
    ).toThrow();
    expect(
      parseSealedProducts(
        {
          ...SEALED_RESPONSE,
          products: [{ ...SEALED_RESPONSE.products[0], image_url: 'https://evil.test/image.jpg' }],
        },
        'Pokemon TCG',
      ),
    ).toEqual([]);
    expect(
      parseSealedProducts(
        { ...SEALED_RESPONSE, products: [{ ...SEALED_RESPONSE.products[0], rarity: 'Rare' }] },
        'Pokemon TCG',
      ),
    ).toEqual([]);
    expect(() => parseSealedSets({ sets: [{ id: '../bad', name: 'Bad' }] })).toThrow();
  });

  it('expands set codes when ranking product names', () => {
    expect(
      rankSealedProducts(
        'SSP Booster Box',
        [SEALED_PRODUCT],
        [{ id: 1, name: SEALED_PRODUCT.setName, abbreviation: 'SSP' }],
      ),
    ).toEqual([SEALED_PRODUCT]);
  });
});
