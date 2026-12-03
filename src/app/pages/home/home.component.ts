import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';

import { UserProfile } from '@interfaces/user-profile';
import { KeycloackService } from '@services/keycloack.service';

@Component({
  selector: 'app-home',
  imports: [],
  templateUrl: './home.component.html',
  styleUrl: './home.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class HomeComponent implements OnInit {

  private readonly keycloakService = inject(KeycloackService);

  public readonly userProfile = signal<UserProfile | undefined>(undefined);
  public readonly token = signal<string | undefined>(undefined);

  ngOnInit(): void {
    this.userProfile.set(this.keycloakService.keycloak.profile);
    this.token.set(this.keycloakService.keycloak.token);
  }

  isLogged(): boolean | undefined {
    return this.keycloakService.keycloak.authenticated;
  }

}
