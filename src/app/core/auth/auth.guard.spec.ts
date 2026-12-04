import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, provideRouter, Router, RouterStateSnapshot, UrlTree } from '@angular/router';

import { authGuard } from './auth.guard';
import { KeycloakService } from './keycloak.service';

describe('authGuard', () => {
  let keycloakServiceMock: {
    keycloak: {
      authenticated: boolean;
      hasRealmRole: ReturnType<typeof vi.fn>;
      hasResourceRole: ReturnType<typeof vi.fn>;
    };
    login: ReturnType<typeof vi.fn>;
  };

  const executar = (data: Record<string, unknown> = {}) => {
    const route = { data } as unknown as ActivatedRouteSnapshot;
    const state = {} as RouterStateSnapshot;
    return TestBed.runInInjectionContext(() => authGuard(route, state));
  };

  beforeEach(() => {
    keycloakServiceMock = {
      keycloak: {
        authenticated: true,
        hasRealmRole: vi.fn().mockReturnValue(false),
        hasResourceRole: vi.fn().mockReturnValue(false),
      },
      login: vi.fn().mockResolvedValue(undefined),
    };

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: KeycloakService, useValue: keycloakServiceMock },
      ],
    });
  });

  it('deve liberar a rota quando autenticado e a rota nao exige roles', async () => {
    await expect(executar()).resolves.toBe(true);
  });

  it('deve redirecionar para o login e bloquear quando nao autenticado', async () => {
    keycloakServiceMock.keycloak.authenticated = false;

    await expect(executar()).resolves.toBe(false);
    expect(keycloakServiceMock.login).toHaveBeenCalled();
  });

  it('deve redirecionar para /forbidden quando o usuario nao tem nenhuma das roles exigidas', async () => {
    const resultado = await executar({ roles: ['monitor-premio'] });

    expect(resultado).toBeInstanceOf(UrlTree);
    expect(TestBed.inject(Router).serializeUrl(resultado as UrlTree)).toBe('/forbidden');
  });

  it('deve liberar a rota quando o usuario tem role de realm exigida', async () => {
    keycloakServiceMock.keycloak.hasRealmRole.mockReturnValue(true);

    await expect(executar({ roles: ['monitor-premio'] })).resolves.toBe(true);
  });

  it('deve liberar a rota quando o usuario tem role de client exigida', async () => {
    keycloakServiceMock.keycloak.hasResourceRole.mockReturnValue(true);

    await expect(executar({ roles: ['monitor-premio'] })).resolves.toBe(true);
  });

  it('deve aceitar uma unica role informada como texto', async () => {
    keycloakServiceMock.keycloak.hasRealmRole.mockReturnValue(true);

    await expect(executar({ roles: 'monitor-premio' })).resolves.toBe(true);
    expect(keycloakServiceMock.keycloak.hasRealmRole).toHaveBeenCalledWith('monitor-premio');
  });
});
