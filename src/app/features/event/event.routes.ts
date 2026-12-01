import { Routes } from '@angular/router';
import { EVENT_COPY } from './event.copy';
export const eventRoutes: Routes = [
  {
    path: 'crear',
    title: 'Crear evento',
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
