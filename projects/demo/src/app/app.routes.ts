import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () =>
      import('./pages/features/features.component').then((m) => m.FeaturesComponent),
  },
  {
    path: 'quick-start',
    loadComponent: () =>
      import('./pages/quick-start/quick-start.component').then((m) => m.QuickStartComponent),
  },
  {
    path: 'api',
    loadComponent: () => import('./pages/api/api.component').then((m) => m.ApiComponent),
  },
  {
    path: 'examples',
    loadComponent: () =>
      import('./pages/examples/examples.component').then((m) => m.ExamplesComponent),
  },
];
