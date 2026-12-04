import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { httpTokenInterceptor } from './http-token.interceptor';
import { KeycloakService } from './keycloak.service';

describe('httpTokenInterceptor', () => {
  let http: HttpClient;
  let httpTesting: HttpTestingController;
  let keycloakServiceMock: {
    keycloak: { token: string | undefined };
    refresh: ReturnType<typeof vi.fn>;
    logout: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    keycloakServiceMock = {
      keycloak: { token: 'token-1' },
      refresh: vi.fn().mockResolvedValue(true),
      logout: vi.fn().mockResolvedValue(undefined),
    };

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([httpTokenInterceptor])),
        provideHttpClientTesting(),
        { provide: KeycloakService, useValue: keycloakServiceMock },
      ],
    });

    http = TestBed.inject(HttpClient);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpTesting.verify());

  it('deve enviar o header Authorization quando existe token', () => {
    http.get('/cotacoes').subscribe();

    const req = httpTesting.expectOne('/cotacoes');
    expect(req.request.headers.get('Authorization')).toBe('Bearer token-1');
    req.flush({});
  });

  it('deve preservar os headers ja definidos na requisicao', () => {
    http.get('/cotacoes', { headers: { Accept: 'application/json', 'X-Correlation-Id': 'abc' } }).subscribe();

    const req = httpTesting.expectOne('/cotacoes');
    expect(req.request.headers.get('Accept')).toBe('application/json');
    expect(req.request.headers.get('X-Correlation-Id')).toBe('abc');
    expect(req.request.headers.get('Authorization')).toBe('Bearer token-1');
    expect(req.request.headers.has('Content-Type')).toBe(false);
    req.flush({});
  });

  it('nao deve enviar o header Authorization quando nao existe token', () => {
    keycloakServiceMock.keycloak.token = undefined;

    http.get('/cotacoes').subscribe();

    const req = httpTesting.expectOne('/cotacoes');
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush({});
  });

  it('deve renovar o token e repetir a requisicao quando recebe 401', async () => {
    const resposta = new Promise((resolve) => http.get('/cotacoes').subscribe(resolve));

    httpTesting.expectOne('/cotacoes').flush(null, { status: 401, statusText: 'Unauthorized' });
    keycloakServiceMock.keycloak.token = 'token-2';
    await Promise.resolve();

    const retry = httpTesting.expectOne('/cotacoes');
    expect(retry.request.headers.get('Authorization')).toBe('Bearer token-2');
    retry.flush({ ok: true });

    await expect(resposta).resolves.toEqual({ ok: true });
    expect(keycloakServiceMock.refresh).toHaveBeenCalled();
  });

  it('deve fazer logout quando a renovacao do token falha', async () => {
    keycloakServiceMock.refresh.mockRejectedValue(new Error('refresh expirado'));
    const erro = new Promise((resolve) => http.get('/cotacoes').subscribe({ error: resolve }));

    httpTesting.expectOne('/cotacoes').flush(null, { status: 401, statusText: 'Unauthorized' });

    await expect(erro).resolves.toBeInstanceOf(Error);
    expect(keycloakServiceMock.logout).toHaveBeenCalled();
  });

  it('deve propagar erros diferentes de 401 sem renovar o token', async () => {
    const erro = new Promise<{ status: number }>((resolve) => http.get('/cotacoes').subscribe({ error: resolve }));

    httpTesting.expectOne('/cotacoes').flush(null, { status: 500, statusText: 'Server Error' });

    await expect(erro).resolves.toMatchObject({ status: 500 });
    expect(keycloakServiceMock.refresh).not.toHaveBeenCalled();
  });
});
