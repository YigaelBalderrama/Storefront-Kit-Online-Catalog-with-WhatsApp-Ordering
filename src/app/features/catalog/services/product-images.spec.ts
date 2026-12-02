import { NEW_PRODUCT_IMAGE } from '../models/inventory';
import { ProductImages } from './product-images';

describe('Product images by section', () => {
  const images = new ProductImages();

  it('resolves canonical sections and their writing variants', () => {
    expect(images.resolve('MTG')).toBe('/images/mtgCommander.svg');
    expect(images.resolve('Magic: The Gathering')).toBe('/images/mtgCommander.svg');
    expect(images.resolve('Pokemon')).toBe('/images/pokemonAcademic.svg');
    expect(images.resolve('Pokémon')).toBe('/images/pokemonAcademic.svg');
    expect(images.resolve('Yu-Gi-Oh!')).toBe('/images/yugiohLogo.svg');
    expect(images.resolve('yu gi oh')).toBe('/images/yugiohLogo.svg');
    expect(images.resolve('YGO')).toBe('/images/yugiohLogo.svg');
  });

  it('uses the existing default image for unknown or empty sections', () => {
    expect(images.resolve('One Piece TCG')).toBe(NEW_PRODUCT_IMAGE);
    expect(images.resolve('')).toBe(NEW_PRODUCT_IMAGE);
    expect(images.resolve(undefined)).toBe(NEW_PRODUCT_IMAGE);
  });

  it('preserves explicit images and resolves legacy default images by section', () => {
    expect(images.resolveExisting('/images/custom.svg', 'MTG')).toBe('/images/custom.svg');
    expect(images.resolveExisting(NEW_PRODUCT_IMAGE, 'MTG')).toBe('/images/mtgCommander.svg');
  });
});
