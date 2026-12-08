import { ComponentFixture, TestBed } from '@angular/core/testing';

import { KeycloakService } from '@core/auth/keycloak.service';
import { CotacoesComponent } from './cotacoes.component';

describe('CotacoesComponent', () => {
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

    await TestBed.configureTestingModule({
      imports: [CotacoesComponent],
      providers: [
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

  function criar(): ComponentFixture<CotacoesComponent> {
    const fixture = TestBed.createComponent(CotacoesComponent);
    fixture.detectChanges();
    return fixture;
  }

  it('deve exibir titulo, subtitulo, contador e as cinco cotacoes do mes vigente', () => {
    const fixture = criar();
    const componente = fixture.componentInstance;
    const texto: string = fixture.nativeElement.textContent ?? '';

    expect(texto).toContain('Cotações do prêmio informado');
    expect(texto).toContain('Prêmio informado pelos analistas na flexibilização');
    expect(texto).toContain('5 cotações');
    expect(texto).toContain('2026100620');
    expect(texto).toContain('Ativa');
    expect(texto).toContain('Descartada');
    expect(texto).toContain('Itaú Seguros Auto');
    expect(componente.contador).toBe('5 cotações');
    expect(componente.linhas).toHaveLength(5);
    expect(componente.tipoPeriodo).toBe('mes');
  });

  it('deve exibir o usuario em maiusculas e o rotulo do perfil', () => {
    const fixture = criar();
    const componente = fixture.componentInstance;
    const texto: string = fixture.nativeElement.textContent ?? '';

    expect(componente.usuario).toBe('F234567');
    expect(componente.perfil).toBe('Supervisor');
    expect(texto).toContain('Usuário: F234567');
    expect(texto).toContain('Perfil: Supervisor');
  });

  it('deve filtrar pela situacao descartada', () => {
    const componente = criar().componentInstance;

    componente.definirSituacao({ value: 'DESCARTADA' });

    expect(componente.linhas).toHaveLength(1);
    expect(componente.linhas[0].situacao.texto).toBe('Descartada');
  });

  it('deve filtrar pelo analista informado', () => {
    const componente = criar().componentInstance;

    componente.definirAnalista('f234567');

    expect(componente.linhas).toHaveLength(5);
  });

  it('deve retornar lista vazia quando o analista nao corresponde', () => {
    const componente = criar().componentInstance;

    componente.definirAnalista('outro');

    expect(componente.linhas).toHaveLength(0);
  });

  it('deve manter somente digitos na cotacao', () => {
    const componente = criar().componentInstance;

    componente.definirCotacao('20a26');

    expect(componente.cotacao).toBe('2026');
    expect(componente.linhas).toHaveLength(5);
  });

  it('deve retornar lista vazia quando a cotacao nao existe', () => {
    const componente = criar().componentInstance;

    componente.definirCotacao('999');

    expect(componente.linhas).toHaveLength(0);
  });

  it('deve normalizar a susep para maiusculas', () => {
    const componente = criar().componentInstance;

    componente.definirSusep('24630f');

    expect(componente.susep).toBe('24630F');
    expect(componente.linhas).toHaveLength(5);
  });

  it('deve filtrar pelo mes selecionado', () => {
    const componente = criar().componentInstance;
    const outroMes = componente.mes === '01' ? '02' : '01';

    componente.definirMes({ value: outroMes });

    expect(componente.mes).toBe(outroMes);
    expect(componente.linhas).toHaveLength(0);
  });

  it('deve filtrar pelo ano selecionado', () => {
    const componente = criar().componentInstance;

    componente.definirAno({ value: String(new Date().getFullYear() - 1) });

    expect(componente.linhas).toHaveLength(0);
  });

  it('deve filtrar pelo periodo informado', () => {
    const componente = criar().componentInstance;

    componente.definirTipo('periodo');
    componente.definirPeriodo({
      startDate: new Date(2000, 0, 1),
      endDate: new Date(2000, 0, 2),
    });

    expect(componente.linhas).toHaveLength(0);
  });

  it('deve restaurar o mes vigente e as cinco cotacoes ao limpar', () => {
    const componente = criar().componentInstance;

    componente.definirTipo('periodo');
    componente.definirSituacao({ value: 'DESCARTADA' });
    componente.definirAnalista('outro');
    componente.limpar();

    expect(componente.tipoPeriodo).toBe('mes');
    expect(componente.mes).toBe(String(new Date().getMonth() + 1).padStart(2, '0'));
    expect(componente.ano).toBe(String(new Date().getFullYear()));
    expect(componente.situacao).toBe('TODAS');
    expect(componente.analista).toBe('');
    expect(componente.cotacao).toBe('');
    expect(componente.susep).toBe('');
    expect(componente.linhas).toHaveLength(5);
  });

  it('deve montar o csv com as colunas da tabela e traco na cotacao descartada', () => {
    const csv = criar().componentInstance.conteudoCsv();

    expect(csv.split('\n')[0]).toBe(
      'Cotação;Susep;Analista;Última movimentação;Situação;Movimentações;Oferta;Original;Informado;Desconto',
    );
    expect(csv).toContain('2026100620;24630F;F234567');
    expect(csv).toContain('Descartada;1;Itaú Seguros Auto;-;-;-');
  });
});
