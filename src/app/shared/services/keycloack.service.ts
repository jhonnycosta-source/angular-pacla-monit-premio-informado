import { Injectable } from '@angular/core';
import Keycloak from 'keycloak-js';

import envConfig from '@env/env.config';
import { UserProfile } from '@interfaces/user-profile';

@Injectable({
  providedIn: 'root'
})
export class KeycloackService {

  private _keycloak: Keycloak | undefined;
  private _profile: UserProfile | undefined;

  constructor() { }

  get keycloak() {
    if (!this._keycloak) {
      this._keycloak = new Keycloak({
        url: envConfig.authUrl,
        realm: envConfig.realm,
        clientId: envConfig.clientId,
      });
    }

    return this._keycloak;
  }

  async init(): Promise<void> {

    const authenticated = await this.keycloak.init(
      { onLoad: 'check-sso' }
    );

    if (authenticated) {
      this._profile = (await this.keycloak.loadUserProfile()) as UserProfile;
    }
  }

  login(): Promise<void> {
    return this.keycloak.login({ redirectUri: envConfig.authUrlRedirect });
  }

  refresh(): Promise<boolean> {
    return this.keycloak.updateToken(-1);
  }

  logout(): Promise<void> {
    return this.keycloak.logout({ redirectUri: envConfig.authUrlRedirect });
  }

}
