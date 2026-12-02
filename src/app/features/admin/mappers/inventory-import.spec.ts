import { parseImportRows } from './inventory-import';
import { ADMIN_IMPORT_CONFIG } from '../admin.config';

const headers = ['nombre del producto', 'cantidad', 'precio', 'seccion'];

describe('Excel inventory validation', () => {
  it('reads reordered columns and canonicalizes recognized section aliases', () => {
    const result = parseImportRows([
      ['SECCIÓN', 'precio', 'cantidad', 'nombre del producto'],
      [' Magic: The Gathering ', 100, 2, 'MTG caja'],
      ['yugioh', 100, 3, 'Yu-Gi-Oh mazo'],
      ['Pokémon TCG', 100, 4, 'Pokemon colección'],
    ]);
    expect(result.issues).toEqual([]);
    expect(result.entries.map((entry) => entry.category)).toEqual(['MTG', 'Yu-Gi-Oh!', 'Pokémon']);
  });

  it('accepts an absent section column and warns without rejecting invalid section cells', () => {
    const absent = parseImportRows([headers.slice(0, 3), ['Caja', 1, 100]]);
    expect(absent.entries).toEqual([{ name: 'Caja', quantity: 1, price: 100 }]);
    expect(absent.issues).toEqual([{ row: 2, code: 'section' }]);
    for (const section of ['', '  ', null, 123, true, '---']) {
      const result = parseImportRows([headers, ['Caja', 1, 100, section]]);
      expect(result.entries).toHaveLength(1);
      expect(result.issues).toContainEqual({
        row: 2,
        code: 'section',
      });
    }
    expect(
      parseImportRows([headers, ['Caja', 1, 100, '  One   Piece TCG ']]).entries[0].category,
    ).toBe('  One   Piece TCG ');
    expect(parseImportRows([headers, ['Caja', 1, 100, 'Gundam Card Game']]).issues).toEqual([
      { row: 2, code: 'section' },
    ]);
    expect(
      parseImportRows([
        [...headers, 'sección'],
        ['Caja', 1, 100, 'Pokemon TCG', 'Pokemon TCG'],
      ]).issues,
    ).toEqual([{ row: 1, code: 'sectionHeader' }]);
  });
  it('does not interpret section as a section column header', () => {
    const result = parseImportRows([
      ['precio', 'nombre del producto', 'cantidad', 'section'],
      [12, 'Caja inglesa', 1, 'Magic: The Gathering'],
    ]);
    expect(result.entries[0]).toEqual({ name: 'Caja inglesa', quantity: 1, price: 12 });
    expect(result.issues).toEqual([{ row: 2, code: 'section' }]);
  });
  it('maps reordered columns, normalizes spaces and accepts decimal commas', () => {
    const result = parseImportRows([
      [' PRECIO ', 'Nombre del producto', 'Cantidad', 'observación', 'seccion'],
      ['12,50', '  Caja   sellada ', '3', 'ignored', 'mtg'],
      [0, 'Gratis', 0, null, 'pokemon'],
      [null, null, null],
    ]);
    expect(result.issues).toEqual([]);
    expect(result.entries).toEqual([
      { name: 'Caja sellada', quantity: 3, price: 12.5, category: 'MTG' },
      { name: 'Gratis', quantity: 0, price: 0, category: 'Pokémon' },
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
    const result = parseImportRows([
      headers,
      ['A', Number.MAX_SAFE_INTEGER + 1, Infinity, 'yugioh'],
    ]);
    expect(result.issues.map((issue) => issue.code)).toEqual(['quantity', 'price']);
  });
});
