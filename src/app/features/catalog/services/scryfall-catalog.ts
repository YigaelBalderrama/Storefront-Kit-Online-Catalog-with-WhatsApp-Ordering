import { Injectable } from '@angular/core';
import { SCRYFALL_CONFIG } from '../../../core/config/scryfall.config';
import { mapScryfallCollection } from '../mappers/scryfall';
import { normalizeProductName } from '../models/inventory';
import { ScryfallCard } from '../models/scryfall-card';

@Injectable({ providedIn: 'root' })
export class ScryfallCatalog {
  private nextRequestAt = 0;
  private readonly cache = new Map<string, ScryfallCard>();

  async find(
    names: readonly string[],
    abortSignal: AbortSignal,
  ): Promise<ReadonlyMap<string, ScryfallCard>> {
    const unique = [...new Set(names.map(normalizeProductName))];
    const result = new Map<string, ScryfallCard>();
    const missing = unique.filter((name) => {
      const card = this.cache.get(name);
      if (!card) return true;
      result.set(name, card);
      return false;
    });
    for (let index = 0; index < missing.length; index += SCRYFALL_CONFIG.batchSize) {
      abortSignal.throwIfAborted();
      const now = Date.now();
      const startAt = Math.max(now, this.nextRequestAt);
      this.nextRequestAt = startAt + SCRYFALL_CONFIG.requestIntervalMs;
      await this.wait(startAt - now, abortSignal);
      const batch = missing.slice(index, index + SCRYFALL_CONFIG.batchSize);
      const response = await fetch(SCRYFALL_CONFIG.collectionUrl, {
        method: 'POST',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
        credentials: 'omit',
        body: JSON.stringify({ identifiers: batch.map((name) => ({ name })) }),
        signal: AbortSignal.any([
          abortSignal,
          AbortSignal.timeout(SCRYFALL_CONFIG.requestTimeoutMs),
        ]),
      });
      if (!response.ok) throw new Error(`SCRYFALL_${response.status}`);
      const payload: unknown = await response.json();
      abortSignal.throwIfAborted();
      for (const [name, card] of mapScryfallCollection(payload, batch)) {
        this.cache.set(name, card);
        result.set(name, card);
      }
    }
    abortSignal.throwIfAborted();
    return result;
  }

  private wait(delay: number, abortSignal: AbortSignal): Promise<void> {
    abortSignal.throwIfAborted();
    return new Promise((resolve, reject) => {
      const cancel = () => {
        clearTimeout(timer);
        reject(abortSignal.reason);
      };
      const timer = setTimeout(() => {
        abortSignal.removeEventListener('abort', cancel);
        resolve();
      }, delay);
      abortSignal.addEventListener('abort', cancel, { once: true });
    });
  }
}
