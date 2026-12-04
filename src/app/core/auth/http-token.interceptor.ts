import { HttpErrorResponse, HttpEvent, HttpHandlerFn, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, from, Observable, switchMap } from 'rxjs';

import { KeycloakService } from './keycloak.service';

export const httpTokenInterceptor: HttpInterceptorFn = (req, next) => {

  const keycloakService = inject(KeycloakService);
  const token = keycloakService.keycloak.token;

  if (token) {
    req = addAuthorizationHeader(req, keycloakService);
  }

  return next(req)
    .pipe(
      catchError((error: HttpErrorResponse) => {
        if (error.status === 401) {
          return handleRefreshToken(req, next, keycloakService);
        }
        throw (error);
      })
    );
};

function addAuthorizationHeader(req: HttpRequest<unknown>, keycloakService: KeycloakService) {

  const token = keycloakService.keycloak.token;

  return req.clone({
    setHeaders: { Authorization: `Bearer ${token}` }
  });
}

function handleRefreshToken(req: HttpRequest<unknown>, next: HttpHandlerFn, keycloakService: KeycloakService): Observable<HttpEvent<unknown>> {

  return from(keycloakService.refresh())
    .pipe(
      switchMap(() => {
        return next(addAuthorizationHeader(req, keycloakService));
      }),
      catchError((error) => {
        keycloakService.logout();
        throw (error);
      }),
    );
}
