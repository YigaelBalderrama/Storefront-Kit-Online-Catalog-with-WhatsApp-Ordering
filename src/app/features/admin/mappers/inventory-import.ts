import { isPrice, isStock, normalizeProductName, RestockEntry } from '../../catalog';
import { ADMIN_IMPORT_CONFIG } from '../admin.config';
import { ImportIssue, InventoryImport } from '../models/inventory-import';

function numberValue(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  const text = value.trim();
  return /^\d+(?:[.,]\d{1,2})?$/.test(text) ? Number(text.replace(',', '.')) : undefined;
}

export function parseImportRows(rows: readonly (readonly unknown[])[]): InventoryImport {
  const entries: RestockEntry[] = [];
  const issues: ImportIssue[] = [];
  if (rows.length > ADMIN_IMPORT_CONFIG.maxRows + 1) {
    return { entries, issues: [{ row: 0, code: 'rows' }] };
  }
  const headers = (rows[0] ?? []).map((value) =>
    typeof value === 'string' ? normalizeProductName(value) : '',
  );
  const required = ADMIN_IMPORT_CONFIG.headers;
  if (required.some((header) => headers.filter((value) => value === header).length !== 1)) {
    return { entries, issues: [{ row: 1, code: 'headers' }] };
  }
  const [nameColumn, quantityColumn, priceColumn] = required.map((header) =>
    headers.indexOf(header),
  );
  const names = new Set<string>();
  rows.slice(1).forEach((row, index) => {
    if (row.every((value) => value === null || value === undefined || value === '')) return;
    const rowNumber = index + 2;
    const name = row[nameColumn];
    const quantity = numberValue(row[quantityColumn]);
    const price = numberValue(row[priceColumn]);
    const validName = typeof name === 'string' && normalizeProductName(name).length > 0;
    if (!validName) issues.push({ row: rowNumber, code: 'name' });
    if (!isStock(quantity)) issues.push({ row: rowNumber, code: 'quantity' });
    if (!isPrice(price)) issues.push({ row: rowNumber, code: 'price' });
    if (validName) {
      const key = normalizeProductName(name);
      if (names.has(key)) issues.push({ row: rowNumber, code: 'duplicate' });
      names.add(key);
      if (isStock(quantity) && isPrice(price))
        entries.push({ name: name.trim().replace(/\s+/g, ' '), quantity, price });
    }
  });
  if (!entries.length && !issues.length) issues.push({ row: 0, code: 'empty' });
  return { entries, issues };
}
