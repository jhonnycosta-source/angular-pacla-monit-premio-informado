import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';

import { ApiConfiguration } from '@shared/services/api/api-configuration';
import { CotacoesAlteradasPaginadoResponse } from '@shared/services/api/models/cotacoes-alteradas-paginado-response';
import { CotacoesService, FiltroCotacoes, TAMANHO_MAXIMO_PAGINA } from './cotacoes.service';

const URL = 'http://bff/v1/cotacoes-alteradas';

function filtro(parcial: Partial<FiltroCotacoes> = {}): FiltroCotacoes {
  return {
    dataInicio: new Date(2026, 10, 1),
    dataFim: new Date(2026, 10, 30),
    situacao: 'TODAS',
    ...parcial,
  };
}

function resposta(pagina: number, totalPaginas: number, totalElementos: number, numeros: number[]): CotacoesAlteradasPaginadoResponse {
  return {
    metadata: { pageNumber: pagina, size: numeros.length, totalPages: totalPaginas, totalElements: totalElementos },
    data: numeros.map((numeroCotacao) => ({
      numeroCotacao,
      susep: 'COL10J',
      ultimoAnalista: 'F0105873',
      ultimaMovimentacao: '2026-11-25T15:00:00Z',
      situacao: 'ATIVA' as never,
      quantidadeMovimentacoes: 2,
      nomeOferta: 'Porto',
      premioTotalTarifado: 100,
      premioTotalInformado: 80,
      desconto: 20,
    })),
  };
}

describe('CotacoesService', () => {
  let service: CotacoesService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    TestBed.inject(ApiConfiguration).rootUrl = 'http://bff/v1';
    service = TestBed.inject(CotacoesService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('deve enviar periodo, paginacao e omitir filtros vazios e situacao Todas', async () => {
    const resultado = firstValueFrom(service.consultar(filtro(), 2, 10));

    const req = http.expectOne((r) => r.url === URL);
    expect(req.request.method).toBe('GET');
    expect(req.request.params.get('dataInicio')).toBe('2026-11-01');
    expect(req.request.params.get('dataFim')).toBe('2026-11-30');
    expect(req.request.params.get('page')).toBe('2');
    expect(req.request.params.get('size')).toBe('10');
    expect(req.request.params.has('numeroCotacao')).toBe(false);
    expect(req.request.params.has('susep')).toBe(false);
    expect(req.request.params.has('situacao')).toBe(false);
    req.flush(resposta(2, 3, 25, [2001305716]));

    expect(await resultado).toEqual({
      pagina: 2,
      totalPaginas: 3,
      total: 25,
      cotacoes: [{
        numeroCotacao: '2001305716',
        susep: 'COL10J',
        analista: 'F0105873',
        ultimaMovimentacao: new Date('2026-11-25T15:00:00Z'),
        situacao: 'ATIVA',
        movimentacoes: 2,
        oferta: 'Porto',
        original: 100,
        informado: 80,
        desconto: 20,
      }],
    });
  });

  it('deve enviar numero da cotacao, susep e situacao quando informados', () => {
    service.consultar(filtro({ numeroCotacao: '2001305716', susep: ' COL10J ', situacao: 'DESCARTADA' }), 1, 5).subscribe();

    const req = http.expectOne((r) => r.url === URL);
    expect(req.request.params.get('numeroCotacao')).toBe('2001305716');
    expect(req.request.params.get('susep')).toBe('COL10J');
    expect(req.request.params.get('situacao')).toBe('DESCARTADA');
    req.flush(resposta(1, 0, 0, []));
  });

  it('deve limitar o tamanho da pagina ao maximo aceito pelo bff', () => {
    service.consultar(filtro(), 1, 1000).subscribe();

    const req = http.expectOne((r) => r.url === URL);
    expect(req.request.params.get('size')).toBe(String(TAMANHO_MAXIMO_PAGINA));
    req.flush(resposta(1, 0, 0, []));
  });

  it('deve tratar resposta sem dados e campos ausentes', async () => {
    const resultado = firstValueFrom(service.consultar(filtro(), 1, 5));

    http.expectOne((r) => r.url === URL).flush({ data: [{ situacao: 'DESCARTADA' }] });

    expect(await resultado).toEqual({
      pagina: 1,
      totalPaginas: 0,
      total: 0,
      cotacoes: [{
        numeroCotacao: '',
        susep: '',
        analista: '',
        ultimaMovimentacao: null,
        situacao: 'DESCARTADA',
        movimentacoes: 0,
        oferta: '',
        original: null,
        informado: null,
        desconto: null,
      }],
    });
  });

  it('deve percorrer todas as paginas no tamanho maximo para exportacao', async () => {
    const resultado = firstValueFrom(service.consultarTodas(filtro()));

    const primeira = http.expectOne((r) => r.url === URL && r.params.get('page') === '1');
    expect(primeira.request.params.get('size')).toBe('200');
    primeira.flush(resposta(1, 2, 3, [1, 2]));
    http.expectOne((r) => r.url === URL && r.params.get('page') === '2').flush(resposta(2, 2, 3, [3]));

    const cotacoes = await resultado;
    expect(cotacoes.map((cotacao) => cotacao.numeroCotacao)).toEqual(['1', '2', '3']);
  });

  it('deve propagar o erro do bff', async () => {
    const resultado = firstValueFrom(service.consultar(filtro(), 1, 5));

    http.expectOne((r) => r.url === URL).flush({ userMessage: 'invalido' }, { status: 400, statusText: 'Bad Request' });

    await expect(resultado).rejects.toBeInstanceOf(HttpErrorResponse);
  });
});
