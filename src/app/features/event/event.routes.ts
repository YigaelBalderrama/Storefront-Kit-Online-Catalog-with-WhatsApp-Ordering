import { Routes } from '@angular/router';
import { EVENT_COPY } from './event.copy';
import { adminGuard } from '../../core/auth/admin.guard';
export const eventRoutes: Routes = [
  {
    path: 'crear',
    title: EVENT_COPY.create,
    canActivate: [adminGuard],
    loadComponent: () => import('./event-form/event-form').then((m) => m.EventForm),
  },
  {
    path: '',
    title: EVENT_COPY.pageTitle,
    loadComponent: () => import('./pages/event-page/event-page').then((m) => m.EventPage),
  },
  {
    path: EVENT_COPY.specialEvent,
    pathMatch: 'full',
    redirectTo: '',
  },
];
