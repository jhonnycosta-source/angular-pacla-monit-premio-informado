import { Routes } from '@angular/router';

import { authGuard } from '@core/auth/auth.guard';
import { MainComponent } from '@core/layout/main/main.component';
import { ForbiddenComponent } from '@shared/components/forbidden/forbidden.component';
import { NotFoundComponent } from '@shared/components/not-found/not-found.component';

export const routes: Routes = [
  {
    path: 'forbidden',
    component: ForbiddenComponent,
  },
  {
    path: 'not-found',
    component: NotFoundComponent,
  },
  {
    path: '',
    component: MainComponent,
    canActivate: [authGuard],
    children: [
      {
        path: '',
        redirectTo: 'painel',
        pathMatch: 'full',
      },
      {
        path: 'painel',
        loadComponent: () => import('@features/painel/painel.component').then((m) => m.PainelComponent),
      },
      {
        path: 'cotacoes',
        loadComponent: () => import('@features/cotacoes/cotacoes.component').then((m) => m.CotacoesComponent),
      },
    ],
  },
  {
    path: '**',
    component: NotFoundComponent,
  },
];
