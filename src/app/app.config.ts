import { APP_BASE_HREF, registerLocaleData } from '@angular/common';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import localePt from '@angular/common/locales/pt';
import { ApplicationConfig, inject, LOCALE_ID, provideAppInitializer, provideBrowserGlobalErrorListeners, provideZonelessChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';

import { httpTokenInterceptor } from '@core/auth/http-token.interceptor';
import { KeycloakService } from '@core/auth/keycloak.service';
import envConfig from '@env/env.config';
import { ApiConfiguration } from '@shared/services/api/api-configuration';
import { routes } from './app.routes';

registerLocaleData(localePt);

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideZonelessChangeDetection(),
    provideHttpClient(withInterceptors([httpTokenInterceptor])),
    provideRouter(routes),
    provideAppInitializer(() => {
      inject(ApiConfiguration).rootUrl = envConfig.backend;
      return inject(KeycloakService).init();
    }),
    { provide: LOCALE_ID, useValue: 'pt-BR' },
    { provide: APP_BASE_HREF, useValue: '/angular-pacla-monit-premio-informado' }
  ]
};
