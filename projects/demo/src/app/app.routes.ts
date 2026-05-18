import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () => import('./pages/home/home.component').then((m) => m.HomeComponent),
  },
  {
    path: 'live-demo',
    loadComponent: () =>
      import('./pages/live-demo/live-demo.component').then((m) => m.LiveDemoComponent),
  },
];
