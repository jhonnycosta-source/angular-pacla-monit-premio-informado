import { ApplicationInitStatus, LOCALE_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { KeycloakService } from '@core/auth/keycloak.service';
import envConfig from '@env/env.config';
import { ApiConfiguration } from '@shared/services/api/api-configuration';
import { appConfig } from './app.config';

describe('appConfig', () => {
  let keycloakServiceMock: { init: ReturnType<typeof vi.fn> };
  let apiConfiguration: ApiConfiguration;

  beforeEach(async () => {
    keycloakServiceMock = { init: vi.fn().mockResolvedValue(undefined) };
    apiConfiguration = { rootUrl: 'http://valor-padrao-do-gerador' };

    TestBed.configureTestingModule({
      providers: [
        ...appConfig.providers,
        { provide: KeycloakService, useValue: keycloakServiceMock },
        { provide: ApiConfiguration, useValue: apiConfiguration },
      ],
    });

    await TestBed.inject(ApplicationInitStatus).donePromise;
  });

  it('deve apontar os services gerados para o backend do ambiente na inicializacao', () => {
    expect(apiConfiguration.rootUrl).toBe(envConfig.backend);
  });

  it('deve inicializar o Keycloak antes de subir a aplicacao', () => {
    expect(keycloakServiceMock.init).toHaveBeenCalledTimes(1);
  });

  it('deve usar o locale pt-BR', () => {
    expect(TestBed.inject(LOCALE_ID)).toBe('pt-BR');
  });
});
