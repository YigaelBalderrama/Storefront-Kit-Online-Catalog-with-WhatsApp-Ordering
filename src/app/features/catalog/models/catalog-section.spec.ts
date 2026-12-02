import { mergeCatalogSections, resolveCatalogSection } from './catalog-section';

describe('Catalog section matching', () => {
  it('returns canonical names for recognized section aliases', () => {
    expect(resolveCatalogSection('Pokemon TCG', ['Pokémon'])).toBe('Pokémon');
    expect(resolveCatalogSection('Pokémon', ['Pokemon TCG'])).toBe('Pokémon');
    expect(resolveCatalogSection('magic the gathering', ['MTG'])).toBe('MTG');
    expect(resolveCatalogSection('YU GI OH', ['Yu-Gi-Oh!'])).toBe('Yu-Gi-Oh!');
    expect(resolveCatalogSection('YGO', [])).toBe('Yu-Gi-Oh!');
  });

  it('merges new sections in their first-seen order without merging distinct editions', () => {
    expect(
      mergeCatalogSections(
        ['Pokémon'],
        [
          ' pokemon tcg ',
          'One Piece TCG',
          'ONE PIECE',
          'Pokémon Japan',
          'Colección especial',
          'COLECCION ESPECIAL',
        ],
      ),
    ).toEqual(['Pokémon', 'One Piece TCG', 'Pokémon Japan', 'Colección especial']);
    expect(resolveCatalogSection('---', [])).toBeUndefined();
  });
});
