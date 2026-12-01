import { Routes } from '@angular/router';
import { adminGuard } from '../../core/auth/admin.guard';
import { CONTACT_COPY } from './contact.copy';

export const contactRoutes: Routes = [
  {
    path: '',
    title: CONTACT_COPY.title,
    loadComponent: () => import('./pages/contact-page/contact-page').then((m) => m.ContactPage),
  },
  {
    path: 'editar',
    title: CONTACT_COPY.edit,
    canActivate: [adminGuard],
    loadComponent: () =>
      import('./pages/contact-editor/contact-editor').then((m) => m.ContactEditor),
  },
];
