import { TestBed } from '@angular/core/testing';
import { ApplicationRef, signal } from '@angular/core';
import { AuthService } from '../../../core/auth/auth.service';
import { Catalog } from './catalog';
import { Cart } from '../../cart';
import { INVENTORY_STORAGE_KEY, parseInventory } from '../models/inventory';
import { PRODUCTS } from '../data/products';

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
