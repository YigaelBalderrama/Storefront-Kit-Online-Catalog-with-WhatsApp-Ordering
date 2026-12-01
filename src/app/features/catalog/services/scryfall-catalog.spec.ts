import { TestBed } from '@angular/core/testing';
import { ScryfallCatalog } from './scryfall-catalog';
import { SCRYFALL_RESPONSE } from '../testing/scryfall-fixture';
import { SCRYFALL_CONFIG } from '../../../core/config/scryfall.config';

describe('Scryfall catalog lookup', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('batches names only, throttles requests, and reuses successful matches', async () => {
    const calls: number[] = [];
    const fetchMock = vi.fn(async (_url: string, options: RequestInit) => {
      calls.push(Date.now());
      const body = JSON.parse(options.body as string) as { identifiers: { name: string }[] };
      return {
        ok: true,
        json: async () => ({
          data: body.identifiers.map(({ name }) => ({ ...SCRYFALL_RESPONSE, name })),
        }),
      };
    });
    vi.stubGlobal('fetch', fetchMock);
    const service = TestBed.inject(ScryfallCatalog);
    const names = Array.from({ length: 76 }, (_, index) => `Card ${index}`);
    const search = service.find(names, new AbortController().signal);
    await vi.runAllTimersAsync();
    expect((await search).size).toBe(76);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(calls[1] - calls[0]).toBeGreaterThanOrEqual(SCRYFALL_CONFIG.requestIntervalMs);
    const options = fetchMock.mock.calls[0][1];
    expect(options.credentials).toBe('omit');
    expect(JSON.parse(options.body as string).identifiers).toHaveLength(75);
    expect(JSON.parse(options.body as string).identifiers[0]).toEqual({ name: 'card 0' });
    await service.find(['Card 0'], new AbortController().signal);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('stops on rate limits without automatic retries', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: false, status: 429 });
    vi.stubGlobal('fetch', fetchMock);
    const search = TestBed.inject(ScryfallCatalog).find(['Sol Ring'], new AbortController().signal);
    const expectation = expect(search).rejects.toThrow('SCRYFALL_429');
    await vi.runAllTimersAsync();
    await expectation;
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('cancels before a queued request and sends no names', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const controller = new AbortController();
    const search = TestBed.inject(ScryfallCatalog).find(['Sol Ring'], controller.signal);
    const expectation = expect(search).rejects.toMatchObject({ name: 'AbortError' });
    controller.abort();
    await vi.runAllTimersAsync();
    await expectation;
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
