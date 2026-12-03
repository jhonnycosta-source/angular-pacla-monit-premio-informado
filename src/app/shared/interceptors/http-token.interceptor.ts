import { HttpErrorResponse, HttpEvent, HttpHandlerFn, HttpHeaders, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, from, Observable, switchMap } from 'rxjs';

import { KeycloackService } from '@services/keycloack.service';

export const httpTokenInterceptor: HttpInterceptorFn = (req, next) => {

  const keycloackService = inject(KeycloackService);
  const token = keycloackService.keycloak.token;

  if (token) {
    req = addAuthorizationHeader(req, keycloackService);
  }

  return next(req)
    .pipe(
      catchError((error: HttpErrorResponse) => {
        if (error.status === 401) {
          return handleRefreshToken(req, next, keycloackService);
        }
        throw (error);
      })
    );
};

function addAuthorizationHeader(req: HttpRequest<unknown>, keycloackService: KeycloackService) {

  const token = keycloackService.keycloak.token;

  return req.clone({
    headers: new HttpHeaders({
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    })
  });
}

function handleRefreshToken(req: HttpRequest<unknown>, next: HttpHandlerFn, keycloackService: KeycloackService): Observable<HttpEvent<unknown>> {

  return from(keycloackService.refresh())
    .pipe(
      switchMap(() => {
        return next(addAuthorizationHeader(req, keycloackService));
      }),
      catchError((error) => {
        keycloackService.logout();
        throw (error);
      }),
    );
}
