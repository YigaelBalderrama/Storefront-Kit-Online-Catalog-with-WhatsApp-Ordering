export const ADMIN_IMPORT_CONFIG = {
  maxFileBytes: 5 * 1024 * 1024,
  maxRows: 1000,
  headers: ['nombre del producto', 'cantidad', 'precio'],
  templateUrl: '/templates/inventario.xlsx',
} as const;
