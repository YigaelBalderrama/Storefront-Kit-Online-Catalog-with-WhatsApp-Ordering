import { Injectable } from '@angular/core';
import { ADMIN_COPY } from '../admin.copy';
import { ADMIN_IMPORT_CONFIG } from '../admin.config';
import { parseImportRows } from '../mappers/inventory-import';
import { InventoryImport } from '../models/inventory-import';

@Injectable({ providedIn: 'root' })
export class ExcelImport {
  async read(file: File, abortSignal: AbortSignal): Promise<InventoryImport> {
    if (!file.name.toLowerCase().endsWith('.xlsx')) throw new Error(ADMIN_COPY.errors.format);
    if (file.size > ADMIN_IMPORT_CONFIG.maxFileBytes) throw new Error(ADMIN_COPY.errors.size);
    try {
      const { readSheet } = await import('read-excel-file/browser');
      abortSignal.throwIfAborted();
      const rows = await readSheet(file);
      abortSignal.throwIfAborted();
      return parseImportRows(rows);
    } catch (error) {
      abortSignal.throwIfAborted();
      throw new Error(ADMIN_COPY.errors.read, { cause: error });
    }
  }
}
