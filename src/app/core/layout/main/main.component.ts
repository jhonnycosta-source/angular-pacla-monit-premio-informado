import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';
import { DsAngularModule } from 'design-system-angular';

import { HeaderComponent } from '../header/header.component';

@Component({
  selector: 'app-main',
  imports: [DsAngularModule, HeaderComponent, RouterOutlet],
  templateUrl: './main.component.html',
  styleUrl: './main.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class MainComponent {

  private readonly router = inject(Router);

  readonly opcoesMenu = {
    items: [
      {
        id: 1,
        desc: 'Painel',
        icon: 'icon-Grid',
        route: '/painel',
        onClick: () => {
          void this.router.navigate(['painel']);
        },
      },
      {
        id: 2,
        desc: 'Cotações',
        icon: 'icon-Document-search',
        route: '/cotacoes',
        onClick: () => {
          void this.router.navigate(['cotacoes']);
        },
      },
    ],
  };

}
