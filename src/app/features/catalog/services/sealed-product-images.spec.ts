import { TestBed } from '@angular/core/testing';
import { SealedProductImages } from './sealed-product-images';
import { SEALED_PRODUCT, SEALED_RESPONSE } from '../testing/sealed-product-fixture';

describe('Sealed image lookup', () => {
  it('skips unsupported new sections without requesting an invalid provider category', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const result = await TestBed.inject(SealedProductImages).find(
      [{ name: 'New box', category: 'One Piece', quantity: 1, price: 10 }],
      new AbortController().signal,
    );
    expect(result.get('new box')).toEqual([]);
    expect(fetchMock).not.toHaveBeenCalled();
  });
  afterEach(() => vi.unstubAllGlobals());

  it('limits lookups to the Excel section, reuses responses and returns ranked images', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ sets: [{ id: 23651, name: 'SV08: Surging Sparks' }] })),
      )
      .mockResolvedValueOnce(new Response(JSON.stringify(SEALED_RESPONSE)));
    vi.stubGlobal('fetch', fetchMock);
    const service = TestBed.inject(SealedProductImages);
    const entries = [{ name: SEALED_PRODUCT.name, category: 'pokemon tcg', quantity: 1, price: 1 }];
    const result = await service.find(entries, new AbortController().signal);
    expect(result.get('surging sparks booster box')).toEqual([SEALED_PRODUCT]);
    await service.find(entries, new AbortController().signal);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls[0][0]).toContain('/3/sets');
    expect(fetchMock.mock.calls[1][0]).toContain('/3/sets/23651/sealed');
  });

  it('allows retry after errors and honors cancellation before a request', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response('', { status: 429 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ sets: [] })));
    vi.stubGlobal('fetch', fetchMock);
    const service = TestBed.inject(SealedProductImages);
    const entries = [{ name: 'Unknown', category: SEALED_PRODUCT.category, quantity: 1, price: 1 }];
    await expect(service.find(entries, new AbortController().signal)).rejects.toThrow('IMAGES_429');
    expect((await service.find(entries, new AbortController().signal)).get('unknown')).toEqual([]);
    const controller = new AbortController();
    controller.abort();
    await expect(service.find(entries, controller.signal)).rejects.toThrow();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
