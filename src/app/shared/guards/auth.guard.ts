import { inject } from '@angular/core';
import { CanActivateFn } from '@angular/router';

import { KeycloackService } from '@services/keycloack.service';

export const authGuard: CanActivateFn = async (route, state) => {

  const keycloackService = inject(KeycloackService);

  if (!keycloackService.keycloak.authenticated) {
    await keycloackService.logout();
    return false;
  }

  return true;
};
