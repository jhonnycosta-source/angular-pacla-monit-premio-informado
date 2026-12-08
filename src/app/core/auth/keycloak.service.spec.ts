import { TestBed } from '@angular/core/testing';
import Keycloak from 'keycloak-js';

import envConfig from '@env/env.config';
import { KeycloakService } from './keycloak.service';

describe('KeycloakService', () => {
  let service: KeycloakService;
  let keycloakMock: {
    init: ReturnType<typeof vi.fn>;
    loadUserProfile: ReturnType<typeof vi.fn>;
    login: ReturnType<typeof vi.fn>;
    logout: ReturnType<typeof vi.fn>;
    updateToken: ReturnType<typeof vi.fn>;
    tokenParsed?: Record<string, string>;
  };

  beforeEach(() => {
    keycloakMock = {
      init: vi.fn().mockResolvedValue(true),
      loadUserProfile: vi.fn().mockResolvedValue({ firstName: 'Maria', lastName: 'Silva' }),
      login: vi.fn().mockResolvedValue(undefined),
      logout: vi.fn().mockResolvedValue(undefined),
      updateToken: vi.fn().mockResolvedValue(true),
    };

    TestBed.configureTestingModule({});
    service = TestBed.inject(KeycloakService);
    vi.spyOn(service, 'keycloak', 'get').mockReturnValue(keycloakMock as unknown as Keycloak);
  });

  it('deve inicializar exigindo login e carregar o perfil quando autenticado', async () => {
    await service.init();

    expect(keycloakMock.init).toHaveBeenCalledWith({ onLoad: 'login-required', checkLoginIframe: false });
    expect(keycloakMock.loadUserProfile).toHaveBeenCalled();
    expect(service.profile).toEqual({ firstName: 'Maria', lastName: 'Silva' });
  });

  it('nao deve carregar o perfil quando nao autenticado', async () => {
    keycloakMock.init.mockResolvedValue(false);

    await service.init();

    expect(keycloakMock.loadUserProfile).not.toHaveBeenCalled();
    expect(service.profile).toBeUndefined();
  });

  it('deve fazer login e logout redirecionando para a URL da aplicacao', async () => {
    await service.login();
    await service.logout();

    expect(keycloakMock.login).toHaveBeenCalledWith({ redirectUri: envConfig.authUrlRedirect });
    expect(keycloakMock.logout).toHaveBeenCalledWith({ redirectUri: envConfig.authUrlRedirect });
  });

  it('deve montar o nome de exibicao com given_name e family_name do token', () => {
    keycloakMock.tokenParsed = { given_name: 'Ana', family_name: 'Souza', name: 'Outro Nome' };

    expect(service.userFullName).toBe('Ana Souza');
    expect(service.userName).toBe('Outro Nome');
  });

  it('deve usar o claim name quando o token nao tem nome e sobrenome', () => {
    keycloakMock.tokenParsed = { name: 'Ana Souza' };

    expect(service.userFullName).toBe('Ana Souza');
  });

  it('deve forcar a renovacao do token no refresh', async () => {
    await expect(service.refresh()).resolves.toBe(true);

    expect(keycloakMock.updateToken).toHaveBeenCalledWith(-1);
  });
});

describe('KeycloakService (instancia real)', () => {
  it('deve criar uma unica instancia do Keycloak sob demanda', () => {
    TestBed.configureTestingModule({});
    const service = TestBed.inject(KeycloakService);

    const keycloak = service.keycloak;

    expect(keycloak).toBeInstanceOf(Keycloak);
    expect(service.keycloak).toBe(keycloak);
  });
});
