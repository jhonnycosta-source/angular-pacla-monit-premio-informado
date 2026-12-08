import { Injectable } from '@angular/core';
import Keycloak from 'keycloak-js';

import envConfig from '@env/env.config';
import { UserProfile } from '@shared/interfaces/user-profile';

@Injectable({
  providedIn: 'root'
})
export class KeycloakService {

  private _keycloak: Keycloak | undefined;
  private _profile: UserProfile | undefined;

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

  get profile(): UserProfile | undefined {
    return this._profile;
  }

  get userName(): string | undefined {
    return this.keycloak.tokenParsed?.['name'] as string | undefined;
  }

  get userFullName(): string | undefined {
    const token = this.keycloak.tokenParsed;
    const givenName = token?.['given_name'] as string | undefined;
    const familyName = token?.['family_name'] as string | undefined;
    if (givenName && familyName) {
      return `${givenName} ${familyName}`;
    }
    return token?.['name'] as string | undefined;
  }

  async init(): Promise<void> {

    const authenticated = await this.keycloak.init({
      onLoad: 'login-required',
      checkLoginIframe: false,
    });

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
