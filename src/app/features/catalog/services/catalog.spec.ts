import { TestBed } from '@angular/core/testing';
import { ApplicationRef, signal } from '@angular/core';
import { AuthService } from '../../../core/auth/auth.service';
import { Catalog } from './catalog';
import { Cart } from '../../cart';
import { INVENTORY_STORAGE_KEY, parseInventory } from '../models/inventory';
import { PRODUCTS } from '../data/products';
import { SCRYFALL_CARD } from '../testing/scryfall-fixture';
import { SEALED_PRODUCT } from '../testing/sealed-product-fixture';

const inventory = () => ({ version: 1, products: PRODUCTS, pricesVisible: true });
const authenticated = signal(true);
const admin = signal(true);

async function setup() {
  TestBed.configureTestingModule({
    providers: [
      {
        provide: AuthService,
        useValue: {
          validateSession: () => authenticated(),
          isAdmin: admin,
        },
      },
    ],
  });
  const catalog = TestBed.inject(Catalog);
  TestBed.tick();
  await TestBed.inject(ApplicationRef).whenStable();
  TestBed.tick();
  expect(catalog.loading()).toBe(false);
  return catalog;
}

beforeEach(() => {
  localStorage.clear();
  authenticated.set(true);
  admin.set(true);
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe('Catalog inventory', () => {
  it('creates new sections once, gives existing labels priority and persists their order', async () => {
    localStorage.setItem(
      INVENTORY_STORAGE_KEY,
      JSON.stringify({ ...inventory(), sections: ['Yu-Gi-Oh!', 'MTG', 'Pokemon TCG'] }),
    );
    const catalog = await setup();
    catalog.restock([
      { name: 'Pokemon box', quantity: 1, price: 10, category: 'Pokémon' },
      { name: 'One Piece box', quantity: 1, price: 10, category: 'One Piece TCG' },
      { name: 'One Piece deck', quantity: 1, price: 10, category: 'one piece' },
    ]);
    expect(catalog.sections()).toEqual(['Yu-Gi-Oh!', 'MTG', 'Pokémon', 'One Piece TCG']);
    expect(catalog.products().find((product) => product.name === 'Pokemon box')?.category).toBe(
      'Pokémon',
    );
    expect(catalog.products().find((product) => product.name === 'One Piece deck')?.category).toBe(
      'one piece',
    );
    const restored = parseInventory(localStorage.getItem(INVENTORY_STORAGE_KEY)!);
    expect(restored.sections).toEqual(catalog.sections());
    expect(restored.products).toEqual(catalog.products());
  });

  it('assigns section images to new products and keeps the default for unknown or empty sections', async () => {
    const catalog = await setup();
    catalog.restock([
      { name: 'Magic box', quantity: 1, price: 10, category: 'Magic: The Gathering' },
      { name: 'Pokemon box', quantity: 1, price: 10, category: 'pokemon' },
      { name: 'YGO deck', quantity: 1, price: 10, category: 'YGO' },
      { name: 'Unknown product', quantity: 1, price: 10, category: ' New Game ' },
      { name: 'Empty section', quantity: 1, price: 10, category: '' },
    ]);
    expect(catalog.products()).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          name: 'Magic box',
          category: 'MTG',
          image: '/images/mtgCommander.svg',
        }),
        expect.objectContaining({
          name: 'Pokemon box',
          category: 'Pokémon',
          image: '/images/pokemonAcademic.svg',
        }),
        expect.objectContaining({
          name: 'YGO deck',
          category: 'Yu-Gi-Oh!',
          image: '/images/yugiohLogo.svg',
        }),
        expect.objectContaining({
          name: 'Unknown product',
          category: ' New Game ',
          image: '/images/product-placeholder.svg',
        }),
        expect.objectContaining({
          name: 'Empty section',
          category: 'Novedades',
          image: '/images/product-placeholder.svg',
        }),
      ]),
    );
  });

  it('does not create sections when saving fails', async () => {
    const catalog = await setup();
    const before = catalog.sections();
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceeded');
    });
    expect(() =>
      catalog.restock([{ name: 'New box', quantity: 1, price: 10, category: 'New Game' }]),
    ).toThrow();
    expect(catalog.sections()).toEqual(before);
    expect(catalog.products().some((product) => product.name === 'New box')).toBe(false);
  });
  it('restores old image metadata without losing stock or resetting the inventory', () => {
    const products = ['Pokemon TCG', 'Magic the Gathering', 'Gundam Card Game'].map(
      (category, index) => ({
        ...PRODUCTS[index],
        category,
        image: SEALED_PRODUCT.image,
        sealedProduct: { ...SEALED_PRODUCT, category },
      }),
    );
    const restored = parseInventory(JSON.stringify({ ...inventory(), products }));
    expect(restored.products.map((product) => product.category)).toEqual([
      'Pokémon',
      'MTG',
      'Gundam Card Game',
    ]);
    expect(restored.products.map((product) => product.sealedProduct?.category)).toEqual([
      'Pokémon',
      'MTG',
      'Gundam Card Game',
    ]);
    expect(restored.products.map((product) => product.stock)).toEqual(
      products.map((product) => product.stock),
    );
    expect(restored.products.every((product) => product.image === SEALED_PRODUCT.image)).toBe(true);
  });
  it('persists a sealed image, honors the Excel section and preserves images on subsequent restocks', async () => {
    const catalog = await setup();
    catalog.restock([
      {
        name: SEALED_PRODUCT.name,
        quantity: 2,
        price: 10,
        category: 'Yu-Gi-Oh!',
        sealedProduct: SEALED_PRODUCT,
      },
    ]);
    const product = catalog.products().find((item) => item.name === SEALED_PRODUCT.name)!;
    expect(product).toMatchObject({
      image: SEALED_PRODUCT.image,
      category: 'Yu-Gi-Oh!',
      stock: 2,
      price: 10,
    });
    expect(parseInventory(localStorage.getItem(INVENTORY_STORAGE_KEY)!).products).toContainEqual(
      product,
    );
    catalog.restock([{ name: SEALED_PRODUCT.name, quantity: 0, price: 20 }]);
    expect(catalog.products().find((item) => item.id === product.id)).toMatchObject({
      image: SEALED_PRODUCT.image,
      stock: 2,
      price: 20,
    });
    expect(() =>
      catalog.restock([
        {
          name: 'Invalid',
          quantity: 1,
          price: 1,
          sealedProduct: { ...SEALED_PRODUCT, image: 'https://evil.test/image.jpg' },
        },
      ]),
    ).toThrow('INVALID_IMPORT');
  });
  it('assigns imported sections, preserves them in legacy imports and can recategorize without adding stock', async () => {
    const catalog = await setup();
    catalog.restock([{ name: 'Caja sellada', quantity: 2, price: 100, category: 'Yu-Gi-Oh!' }]);
    const created = catalog.products().find((product) => product.name === 'Caja sellada')!;
    expect(created.category).toBe('Yu-Gi-Oh!');
    catalog.restock([{ name: 'Caja sellada', quantity: 1, price: 120 }]);
    expect(catalog.products().find((product) => product.id === created.id)).toMatchObject({
      stock: 3,
      category: 'Yu-Gi-Oh!',
    });
    catalog.restock([{ name: 'Caja sellada', quantity: 0, price: 120, category: 'Pokémon' }]);
    expect(
      parseInventory(localStorage.getItem(INVENTORY_STORAGE_KEY)!).products.find(
        (product) => product.id === created.id,
      ),
    ).toMatchObject({
      stock: 3,
      category: 'Pokémon',
      image: '/images/pokemonAcademic.svg',
    });
  });

  it('normalizes saved Magic sections without changing product identities or stock', () => {
    const product = { ...PRODUCTS[0], category: 'Magic: The Gathering' };
    const restored = parseInventory(JSON.stringify({ ...inventory(), products: [product] }));
    expect(restored.products[0]).toEqual({ ...product, category: 'MTG' });
  });
  it('persists Scryfall details while preserving Excel names, prices and stock rules', async () => {
    const catalog = await setup();
    catalog.restock([{ name: 'SOL RING', quantity: 2, price: 25.5, scryfall: SCRYFALL_CARD }]);
    const product = catalog.products().find((entry) => entry.name === 'SOL RING')!;
    expect(product).toMatchObject({
      stock: 2,
      price: 25.5,
      image: SCRYFALL_CARD.image,
      isNew: true,
    });
    expect(parseInventory(localStorage.getItem(INVENTORY_STORAGE_KEY)!).products).toContainEqual(
      product,
    );
    catalog.restock([{ name: 'sol ring', quantity: 0, price: 30 }]);
    expect(catalog.products().find((entry) => entry.id === product.id)).toMatchObject({
      name: 'SOL RING',
      stock: 2,
      price: 30,
      scryfall: SCRYFALL_CARD,
    });
  });

  it('rejects untrusted persisted and imported card metadata without changing inventory', async () => {
    const catalog = await setup();
    const scryfall = { ...SCRYFALL_CARD, image: 'https://untrusted.test/card.jpg' };
    expect(() => catalog.restock([{ name: 'Sol Ring', quantity: 1, price: 1, scryfall }])).toThrow(
      'INVALID_IMPORT',
    );
    expect(localStorage.getItem(INVENTORY_STORAGE_KEY)).toBeNull();
    expect(() =>
      parseInventory(JSON.stringify({ ...inventory(), products: [{ ...PRODUCTS[0], scryfall }] })),
    ).toThrow('INVALID_INVENTORY');
  });
  it('restocks by normalized name, creates products, and refreshes cart prices', async () => {
    const catalog = await setup();
    const cart = TestBed.inject(Cart);
    cart.add('backpack');
    catalog.restock([
      { name: ' MOCHILA   URBANA ', quantity: 5, price: 205.5 },
      { name: 'Nuevo producto', quantity: 2, price: 12.3 },
    ]);
    const backpack = catalog.products().find((product) => product.id === 'backpack');
    expect(backpack).toMatchObject({ stock: 13, price: 205.5, image: '/images/backpack.svg' });
    expect(catalog.products().find((product) => product.name === 'Nuevo producto')).toMatchObject({
      stock: 2,
      isNew: true,
    });
    expect(catalog.products()).toHaveLength(PRODUCTS.length + 1);
    expect(cart.count()).toBe(1);
    expect(cart.total()).toBe(205.5);
    expect(cart.availableProducts().find((product) => product.id === 'backpack')?.stock).toBe(12);
    expect(parseInventory(localStorage.getItem(INVENTORY_STORAGE_KEY)!).products).toEqual(
      catalog.products(),
    );
  });

  it('rejects a whole import on invalid, duplicate, or overflowing entries', async () => {
    const catalog = await setup();
    const before = catalog.products();
    for (const entries of [
      [
        { name: 'Mochila urbana', quantity: 2, price: 5 },
        { name: 'Bad', quantity: -1, price: 5 },
      ],
      [
        { name: 'Mochila urbana', quantity: 2, price: 5 },
        { name: ' MOCHILA URBANA ', quantity: 1, price: 3 },
      ],
      [{ name: 'Mochila urbana', quantity: Number.MAX_SAFE_INTEGER, price: 5 }],
      [],
    ]) {
      expect(() => catalog.restock(entries)).toThrow();
      expect(catalog.products()).toEqual(before);
      expect(localStorage.getItem(INVENTORY_STORAGE_KEY)).toBeNull();
    }
  });

  it('blocks writes without a valid administrator session', async () => {
    const catalog = await setup();
    admin.set(false);
    expect(() => catalog.setPricesVisible(false)).toThrow('ADMIN_REQUIRED');
    admin.set(true);
    authenticated.set(false);
    expect(() => catalog.restock([{ name: 'A', quantity: 1, price: 1 }])).toThrow('ADMIN_REQUIRED');
  });

  it('persists visibility and restores it alongside stock', async () => {
    localStorage.setItem(
      INVENTORY_STORAGE_KEY,
      JSON.stringify({ ...inventory(), pricesVisible: false }),
    );
    const catalog = await setup();
    expect(catalog.pricesVisible()).toBe(false);
    catalog.setPricesVisible(true);
    expect(parseInventory(localStorage.getItem(INVENTORY_STORAGE_KEY)!).pricesVisible).toBe(true);
  });

  it('does not mutate state when persistence fails', async () => {
    const catalog = await setup();
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceeded');
    });
    expect(() => catalog.setPricesVisible(false)).toThrow('QuotaExceeded');
    expect(catalog.pricesVisible()).toBe(true);
  });

  it('rejects stale writes when another tab changes inventory', async () => {
    const catalog = await setup();
    localStorage.setItem(
      INVENTORY_STORAGE_KEY,
      JSON.stringify({ ...inventory(), pricesVisible: false }),
    );
    expect(() => catalog.restock([{ name: 'A', quantity: 1, price: 1 }])).toThrow(
      'INVENTORY_CHANGED',
    );
    expect(parseInventory(localStorage.getItem(INVENTORY_STORAGE_KEY)!).pricesVisible).toBe(false);
  });

  it('validates stored inventory and falls back safely', async () => {
    for (const raw of [
      'invalid',
      '{}',
      JSON.stringify({ ...inventory(), products: [{ ...PRODUCTS[0], stock: -1 }] }),
      JSON.stringify({ ...inventory(), products: [PRODUCTS[0], PRODUCTS[0]] }),
    ]) {
      expect(() => parseInventory(raw)).toThrow();
    }
    localStorage.setItem(INVENTORY_STORAGE_KEY, 'invalid');
    const catalog = await setup();
    expect(catalog.restoreWarning()).toBe(true);
    expect(catalog.products()).toEqual(PRODUCTS);
  });
});
