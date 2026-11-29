import { RestockEntry } from '../../catalog';
import { ADMIN_COPY } from '../admin.copy';

export interface ImportIssue {
  readonly row: number;
  readonly code: keyof typeof ADMIN_COPY.errors;
}

export interface InventoryImport {
  readonly entries: readonly RestockEntry[];
  readonly issues: readonly ImportIssue[];
}
