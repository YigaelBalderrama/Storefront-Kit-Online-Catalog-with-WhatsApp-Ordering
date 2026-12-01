import { Routes } from '@angular/router';
import { ADMIN_COPY } from './admin.copy';

export const adminRoutes: Routes = [
  {
    path: '',
    title: ADMIN_COPY.pageTitle,
    loadComponent: () => import('./pages/admin-page/admin-page').then((m) => m.AdminPage),
  },
];
