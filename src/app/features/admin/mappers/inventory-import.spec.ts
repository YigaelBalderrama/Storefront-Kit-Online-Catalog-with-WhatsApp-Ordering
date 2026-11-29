import { parseImportRows } from './inventory-import';
import { ADMIN_IMPORT_CONFIG } from '../admin.config';

const headers = ['nombre del producto', 'cantidad', 'precio'];

describe('Excel inventory validation', () => {
  it('maps reordered columns, normalizes spaces and accepts decimal commas', () => {
    const result = parseImportRows([
      [' PRECIO ', 'Nombre del producto', 'Cantidad', 'observación'],
      ['12,50', '  Mochila   urbana ', '3', 'ignored'],
      [0, 'Gratis', 0],
      [null, null, null],
    ]);
    expect(result.issues).toEqual([]);
    expect(result.entries).toEqual([
      { name: 'Mochila urbana', quantity: 3, price: 12.5 },
      { name: 'Gratis', quantity: 0, price: 0 },
    ]);
  });

  it('rejects missing or repeated headers and empty data', () => {
    expect(parseImportRows([]).issues[0].code).toBe('headers');
    expect(parseImportRows([[...headers, 'precio']]).issues[0].code).toBe('headers');
    expect(parseImportRows([headers]).issues[0].code).toBe('empty');
  });

  it('reports invalid cells and duplicate names with original row numbers', () => {
    const result = parseImportRows([
      headers,
      ['Mochila urbana', 1, 5],
      [null, null, null],
      [' MOCHILA  URBANA ', 2, 5],
      ['', -1, 1.999],
      ['Otra', 1.5, '1.234,56'],
      [true, true, new Date()],
    ]);
    expect(result.issues).toEqual(
      expect.arrayContaining([
        { row: 4, code: 'duplicate' },
        { row: 5, code: 'name' },
        { row: 5, code: 'quantity' },
        { row: 5, code: 'price' },
        { row: 6, code: 'quantity' },
        { row: 6, code: 'price' },
        { row: 7, code: 'name' },
      ]),
    );
  });

  it('rejects oversized sheets and unsafe numeric values', () => {
    expect(
      parseImportRows(Array.from({ length: ADMIN_IMPORT_CONFIG.maxRows + 2 }, () => [])).issues[0]
        .code,
    ).toBe('rows');
    const result = parseImportRows([headers, ['A', Number.MAX_SAFE_INTEGER + 1, Infinity]]);
    expect(result.issues.map((issue) => issue.code)).toEqual(['quantity', 'price']);
  });
});
