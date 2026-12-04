import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { KeycloakService } from './keycloak.service';

export const authGuard: CanActivateFn = async (route) => {

  const keycloakService = inject(KeycloakService);
  const router = inject(Router);

  if (!keycloakService.keycloak.authenticated) {
    await keycloakService.login();
    return false;
  }

  const roles: unknown = route.data['roles'];
  const requiredRoles: string[] = Array.isArray(roles) ? roles : typeof roles === 'string' ? [roles] : [];
  if (requiredRoles.length === 0) {
    return true;
  }

  const hasRole = requiredRoles.some((role) => keycloakService.keycloak.hasRealmRole(role)
    || keycloakService.keycloak.hasResourceRole(role));

  return hasRole ? true : router.parseUrl('/forbidden');
};
