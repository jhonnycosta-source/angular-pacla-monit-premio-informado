import { APP_BASE_HREF } from '@angular/common';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { ApplicationConfig, inject, provideAppInitializer, provideBrowserGlobalErrorListeners, provideZonelessChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';

import { httpTokenInterceptor } from '@interceptors/http-token.interceptor';
import { KeycloackService } from '@services/keycloack.service';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideZonelessChangeDetection(),
    provideHttpClient(withInterceptors([httpTokenInterceptor])),
    provideRouter(routes),
    provideAppInitializer(() => {
      return inject(KeycloackService).init();
    }),
    { provide: APP_BASE_HREF, useValue: '/angular-pacla-monit-premio-informado' }
  ]
};
