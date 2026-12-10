import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Observable, of, Subject, throwError, TimeoutError } from 'rxjs';

import { KeycloakService } from '@core/auth/keycloak.service';
import { ATRASO_DIGITACAO_MS, CotacoesComponent, validarPeriodo } from './cotacoes.component';
import { Cotacao, CotacoesService, FiltroCotacoes, PaginaCotacoes } from './cotacoes.service';

function cotacao(parcial: Partial<Cotacao> = {}): Cotacao {
  return {
    numeroCotacao: '2026100620',
    susep: '24630F',
    analista: 'F234567',
    ultimaMovimentacao: new Date(2026, 10, 8, 15, 55),
    situacao: 'ATIVA',
    movimentacoes: 1,
    oferta: 'Porto Seguro Auto',
    original: 3849.57,
    informado: 3849.57,
    desconto: 467.1,
    ...parcial,
  };
}

function pagina(cotacoes: Cotacao[], total = cotacoes.length): PaginaCotacoes {
  return { cotacoes, pagina: 1, totalPaginas: Math.ceil(total / 5), total };
}

const PADRAO = pagina([
  cotacao(),
  cotacao({ situacao: 'DESCARTADA', oferta: 'Itaú Seguros Auto', original: null, informado: null, desconto: null }),
], 12);

function erroHttp(status: number, corpo: unknown = null): HttpErrorResponse {
  return new HttpErrorResponse({ status, error: corpo });
}

describe('CotacoesComponent', () => {
  let consultar: ReturnType<typeof vi.fn<(filtro: FiltroCotacoes, pagina: number, tamanho: number) => Observable<PaginaCotacoes>>>;
  let consultarTodas: ReturnType<typeof vi.fn<(filtro: FiltroCotacoes) => Observable<Cotacao[]>>>;

  beforeEach(async () => {
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => undefined,
      removeListener: () => undefined,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      dispatchEvent: () => false,
    }));

    consultar = vi.fn(() => of(PADRAO));
    consultarTodas = vi.fn(() => of(PADRAO.cotacoes));

    await TestBed.configureTestingModule({
      imports: [CotacoesComponent],
      providers: [
        { provide: CotacoesService, useValue: { consultar, consultarTodas } },
        {
          provide: KeycloakService,
          useValue: {
            keycloak: {
              authenticated: true,
              tokenParsed: {
                preferred_username: 'F234567',
                realm_access: { roles: ['default-roles-addev', 'PerfilSupervisor'] },
              },
            },
            profile: { username: 'F234567' },
          },
        },
      ],
    }).compileComponents();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  function criar(): ComponentFixture<CotacoesComponent> {
    const fixture = TestBed.createComponent(CotacoesComponent);
    fixture.detectChanges();
    return fixture;
  }

  function texto(fixture: ComponentFixture<CotacoesComponent>): string {
    fixture.detectChanges();
    return fixture.nativeElement.textContent ?? '';
  }

  function ultimaChamada(): { filtro: FiltroCotacoes; pagina: number; tamanho: number } {
    const [filtro, numeroPagina, tamanho] = consultar.mock.calls.at(-1)!;
    return { filtro, pagina: numeroPagina, tamanho };
  }

  describe('consulta ao bff', () => {
    it('deve consultar o mes vigente ao abrir e exibir as cotacoes retornadas', () => {
      const fixture = criar();
      const componente = fixture.componentInstance;
      const hoje = new Date();

      expect(consultar).toHaveBeenCalledTimes(1);
      const { filtro, pagina: numeroPagina, tamanho } = ultimaChamada();
      expect(filtro.dataInicio).toEqual(new Date(hoje.getFullYear(), hoje.getMonth(), 1));
      expect(filtro.dataFim).toEqual(new Date(hoje.getFullYear(), hoje.getMonth() + 1, 0));
      expect(filtro.situacao).toBe('TODAS');
      expect(numeroPagina).toBe(1);
      expect(tamanho).toBe(5);

      const conteudo = texto(fixture);
      expect(conteudo).toContain('Cotações do prêmio informado');
      expect(conteudo).toContain('12 cotações');
      expect(conteudo).toContain('2026100620');
      expect(conteudo).toContain('Itaú Seguros Auto');
      expect(componente.linhas()).toHaveLength(2);
      expect(componente.linhas()[1].original).toBe('-');
      expect(componente.totalItens()).toBe(12);
      expect(componente.carregando()).toBe(false);
    });

    it('deve exibir o contador no singular', () => {
      consultar.mockReturnValue(of(pagina([cotacao()])));

      expect(criar().componentInstance.contador()).toBe('1 cotação');
    });

    it('deve exibir o usuario em maiusculas e o rotulo do perfil', () => {
      const fixture = criar();

      expect(fixture.componentInstance.usuario).toBe('F234567');
      expect(fixture.componentInstance.perfil).toBe('Supervisor');
      expect(texto(fixture)).toContain('Perfil: Supervisor');
    });

    it('nao deve exibir o filtro de analista, que o bff nao recebe', () => {
      expect(texto(criar())).not.toContain('Analista (matrícula)');
    });

    it('deve enviar a situacao selecionada e voltar para a primeira pagina', () => {
      const componente = criar().componentInstance;
      componente.mudarPagina(3);

      componente.definirSituacao({ value: 'DESCARTADA' });

      expect(ultimaChamada().filtro.situacao).toBe('DESCARTADA');
      expect(ultimaChamada().pagina).toBe(1);
    });

    it('deve consultar o mes e o ano selecionados', () => {
      const componente = criar().componentInstance;

      componente.definirAno({ value: '2025' });
      componente.definirMes({ value: '02' });

      expect(ultimaChamada().filtro.dataInicio).toEqual(new Date(2025, 1, 1));
      expect(ultimaChamada().filtro.dataFim).toEqual(new Date(2025, 1, 28));
    });

    it('deve esperar a digitacao da cotacao e enviar somente digitos', () => {
      vi.useFakeTimers();
      const componente = criar().componentInstance;

      componente.definirCotacao('20a26');

      expect(componente.cotacao).toBe('2026');
      expect(consultar).toHaveBeenCalledTimes(1);
      vi.advanceTimersByTime(ATRASO_DIGITACAO_MS);
      expect(consultar).toHaveBeenCalledTimes(2);
      expect(ultimaChamada().filtro.numeroCotacao).toBe('2026');
    });

    it('deve consultar uma unica vez quando a susep e digitada em sequencia', () => {
      vi.useFakeTimers();
      const componente = criar().componentInstance;

      componente.definirSusep('2');
      vi.advanceTimersByTime(ATRASO_DIGITACAO_MS / 2);
      componente.definirSusep('24630f');
      vi.advanceTimersByTime(ATRASO_DIGITACAO_MS);

      expect(componente.susep).toBe('24630F');
      expect(consultar).toHaveBeenCalledTimes(2);
      expect(ultimaChamada().filtro.susep).toBe('24630F');
    });

    it('deve consultar a pagina escolhida mantendo os filtros', () => {
      const componente = criar().componentInstance;

      componente.mudarPagina(2);

      expect(ultimaChamada().pagina).toBe(2);
      expect(ultimaChamada().tamanho).toBe(5);
    });

    it('deve voltar para a primeira pagina ao mudar o tamanho', () => {
      const componente = criar().componentInstance;
      componente.mudarPagina(2);

      componente.mudarTamanho('20');

      expect(ultimaChamada().pagina).toBe(1);
      expect(ultimaChamada().tamanho).toBe(20);
    });

    it('deve restaurar os filtros e consultar novamente ao limpar', () => {
      const componente = criar().componentInstance;
      componente.definirTipo('periodo');
      componente.definirSituacao({ value: 'DESCARTADA' });

      componente.limpar();

      expect(componente.tipoPeriodo).toBe('mes');
      expect(componente.situacao).toBe('TODAS');
      expect(componente.cotacao).toBe('');
      expect(componente.susep).toBe('');
      expect(ultimaChamada().filtro.situacao).toBe('TODAS');
      expect(componente.feedback()).toBeNull();
    });
  });

  describe('validacao do periodo', () => {
    it('nao deve consultar enquanto o periodo estiver incompleto', () => {
      const fixture = criar();

      fixture.componentInstance.definirTipo('periodo');

      expect(consultar).toHaveBeenCalledTimes(1);
      expect(fixture.componentInstance.linhas()).toHaveLength(0);
      expect(texto(fixture)).toContain('Informe a data de início e a data de fim do período.');
    });

    it('deve bloquear periodo maior que 12 meses sem chamar o bff', () => {
      const fixture = criar();
      fixture.componentInstance.definirTipo('periodo');

      fixture.componentInstance.definirPeriodo({ startDate: new Date(2025, 0, 1), endDate: new Date(2026, 0, 1) });

      expect(consultar).toHaveBeenCalledTimes(1);
      expect(fixture.componentInstance.feedback()?.variacao).toBe('attention');
      expect(texto(fixture)).toContain('O período não pode ser maior que 12 meses.');
    });

    it('deve consultar o periodo valido informado', () => {
      const componente = criar().componentInstance;
      componente.definirTipo('periodo');

      componente.definirPeriodo({ startDate: new Date(2025, 0, 1, 10), endDate: new Date(2025, 11, 31, 8) });

      expect(ultimaChamada().filtro.dataInicio).toEqual(new Date(2025, 0, 1));
      expect(ultimaChamada().filtro.dataFim).toEqual(new Date(2025, 11, 31));
      expect(componente.feedback()).toBeNull();
    });

    it('deve aceitar exatamente 12 meses e recusar um dia a mais', () => {
      expect(validarPeriodo(new Date(2025, 2, 15), new Date(2026, 2, 14))).toEqual({
        inicio: new Date(2025, 2, 15),
        fim: new Date(2026, 2, 14),
      });
      expect(validarPeriodo(new Date(2025, 2, 15), new Date(2026, 2, 15))).toBe('O período não pode ser maior que 12 meses.');
    });

    it('deve recusar inicio maior que o fim', () => {
      expect(validarPeriodo(new Date(2025, 5, 2), new Date(2025, 5, 1)))
        .toBe('A data de início não pode ser maior que a data de fim.');
    });
  });

  describe('estados da tela', () => {
    it('deve exibir o carregamento enquanto o bff nao responde', () => {
      const resposta = new Subject<PaginaCotacoes>();
      consultar.mockReturnValue(resposta);
      const fixture = criar();

      expect(fixture.componentInstance.carregando()).toBe(true);
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('.cotacoes__carregando')).not.toBeNull();
      expect(fixture.nativeElement.querySelector('porto-data-table')).toBeNull();

      resposta.next(PADRAO);
      resposta.complete();
      fixture.detectChanges();
      expect(fixture.componentInstance.carregando()).toBe(false);
      expect(fixture.nativeElement.querySelector('.cotacoes__carregando')).toBeNull();
      expect(fixture.nativeElement.querySelector('porto-data-table')).not.toBeNull();
    });

    it('deve exibir mensagem amigavel quando nao houver cotacoes', () => {
      consultar.mockReturnValue(of(pagina([])));
      const fixture = criar();

      expect(texto(fixture)).toContain('Nenhuma cotação encontrada');
      expect(texto(fixture)).toContain('0 cotações');
      expect(fixture.nativeElement.querySelector('porto-data-table')).toBeNull();
    });

    it('deve exibir a mensagem do bff no erro 400', () => {
      consultar.mockReturnValue(throwError(() => erroHttp(400, { userMessage: 'O intervalo não pode passar de 12 meses.' })));
      const fixture = criar();

      expect(fixture.componentInstance.feedback()).toEqual({
        titulo: 'Filtros inválidos',
        descricao: 'O intervalo não pode passar de 12 meses.',
        variacao: 'attention',
        permiteNovaTentativa: false,
      });
      expect(texto(fixture)).not.toContain('Nenhuma cotação encontrada');
    });

    it('deve usar mensagem padrao no erro 400 sem corpo', () => {
      consultar.mockReturnValue(throwError(() => erroHttp(400)));

      expect(criar().componentInstance.feedback()?.descricao).toBe('Revise os filtros informados e tente novamente.');
    });

    it('deve informar falta de permissao no erro 403', () => {
      consultar.mockReturnValue(throwError(() => erroHttp(403)));
      const fixture = criar();

      expect(fixture.componentInstance.feedback()?.titulo).toBe('Acesso negado');
      expect(fixture.componentInstance.feedback()?.permiteNovaTentativa).toBe(false);
      expect(fixture.componentInstance.linhas()).toHaveLength(0);
    });

    it('deve permitir nova tentativa na falha de comunicacao', () => {
      consultar.mockReturnValueOnce(throwError(() => erroHttp(500)));
      const fixture = criar();

      expect(fixture.componentInstance.feedback()).toMatchObject({
        titulo: 'Não foi possível carregar as cotações',
        variacao: 'error',
        permiteNovaTentativa: true,
      });
      expect(texto(fixture)).toContain('Tentar novamente');

      (fixture.nativeElement.querySelector('.cotacoes__tentar') as HTMLAnchorElement).click();

      expect(consultar).toHaveBeenCalledTimes(2);
      expect(fixture.componentInstance.feedback()).toBeNull();
      expect(fixture.componentInstance.linhas()).toHaveLength(2);
    });

    it('deve recriar a notificacao com a cor da nova mensagem', () => {
      const fixture = criar();
      fixture.componentInstance.definirTipo('periodo');
      fixture.detectChanges();
      const aviso = fixture.nativeElement.querySelector('porto-notification');
      consultar.mockReturnValue(throwError(() => erroHttp(500)));

      fixture.componentInstance.definirPeriodo({ startDate: new Date(2025, 0, 1), endDate: new Date(2025, 0, 31) });
      fixture.detectChanges();

      const erro = fixture.nativeElement.querySelector('porto-notification');
      expect(erro).not.toBe(aviso);
      expect(erro.querySelector('.error')).not.toBeNull();
    });

    it('deve tratar o tempo esgotado como falha de comunicacao', () => {
      consultar.mockReturnValue(throwError(() => new TimeoutError()));

      expect(criar().componentInstance.feedback()?.permiteNovaTentativa).toBe(true);
    });
  });

  describe('exportacao csv', () => {
    it('deve montar o csv com as colunas da tabela e traco na cotacao descartada', () => {
      const componente = criar().componentInstance;

      const conteudo = componente.conteudoCsv(PADRAO.cotacoes);

      expect(conteudo.split('\n')[0]).toBe(
        'Cotação;Susep;Analista;Última movimentação;Situação;Movimentações;Oferta;Original;Informado;Desconto',
      );
      expect(conteudo).toContain('2026100620;24630F;F234567;08/11/2026 15:55;Ativa');
      expect(conteudo).toContain('Descartada;1;Itaú Seguros Auto;-;-;-');
    });

    it('deve exportar todos os registros do filtro aplicado', () => {
      const criarUrl = vi.fn(() => 'blob:csv');
      vi.stubGlobal('URL', { createObjectURL: criarUrl, revokeObjectURL: vi.fn() });
      const clique = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
      const componente = criar().componentInstance;
      componente.definirSituacao({ value: 'ATIVA' });

      componente.exportarCsv();

      expect(consultarTodas).toHaveBeenCalledTimes(1);
      expect(consultarTodas.mock.calls[0][0].situacao).toBe('ATIVA');
      expect(criarUrl).toHaveBeenCalledTimes(1);
      expect(clique).toHaveBeenCalledTimes(1);
      expect(componente.exportando()).toBe(false);
      clique.mockRestore();
    });

    it('nao deve exportar quando nao houver cotacoes', () => {
      consultar.mockReturnValue(of(pagina([])));
      const componente = criar().componentInstance;

      componente.exportarCsv();

      expect(consultarTodas).not.toHaveBeenCalled();
    });

    it('deve manter a tabela e avisar quando a exportacao falhar', () => {
      consultarTodas.mockReturnValue(throwError(() => erroHttp(500)));
      const componente = criar().componentInstance;

      componente.exportarCsv();

      expect(componente.feedback()?.titulo).toBe('Não foi possível exportar as cotações');
      expect(componente.linhas()).toHaveLength(2);
      expect(componente.exportando()).toBe(false);
    });
  });
});
