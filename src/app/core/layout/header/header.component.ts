import { ChangeDetectionStrategy, Component, inject, Input } from '@angular/core';
import { DsAngularModule } from 'design-system-angular';

import { KeycloakService } from '@core/auth/keycloak.service';

@Component({
  selector: 'app-header',
  imports: [DsAngularModule],
  templateUrl: './header.component.html',
  styleUrl: './header.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class HeaderComponent {

  private readonly keycloakService = inject(KeycloakService);

  @Input() logo: '' | 'Holding' = '';

  readonly sair = (): Promise<void> => this.keycloakService.logout();

  get autenticado(): boolean {
    return this.keycloakService.keycloak.authenticated === true;
  }

  get nomeUsuario(): string {
    return this.obterNomeExibicao();
  }

  private obterNomeExibicao(): string {
    return this.keycloakService.userFullName || this.keycloakService.userName || '';
  }

  get emailUsuario(): string {
    return this.keycloakService.profile?.email ?? '';
  }

}
