import { AfterViewChecked, ChangeDetectionStrategy, Component, ElementRef, inject, ViewChild } from '@angular/core';
import { DateRangePickerComponent, DsAngularModule, InputTextComponent } from 'design-system-angular';

import { KeycloakService } from '@core/auth/keycloak.service';

type TipoPeriodo = 'mes' | 'periodo';
type Situacao = 'ATIVA' | 'DESCARTADA';

interface Cotacao {
  numeroCotacao: string;
  susep: string;
  analista: string;
  ultimaMovimentacao: Date;
  situacao: Situacao;
  movimentacoes: number;
  oferta: string;
  original: number | null;
  informado: number | null;
  desconto: number | null;
}

interface Periodo {
  startDate: Date | null;
  endDate: Date | null;
}

const MESES = [
  { value: '01', label: 'Janeiro' },
  { value: '02', label: 'Fevereiro' },
  { value: '03', label: 'Março' },
  { value: '04', label: 'Abril' },
  { value: '05', label: 'Maio' },
  { value: '06', label: 'Junho' },
  { value: '07', label: 'Julho' },
  { value: '08', label: 'Agosto' },
  { value: '09', label: 'Setembro' },
  { value: '10', label: 'Outubro' },
  { value: '11', label: 'Novembro' },
  { value: '12', label: 'Dezembro' },
];

const SITUACOES = [
  { value: 'TODAS', label: 'Todas' },
  { value: 'ATIVA', label: 'Ativa' },
  { value: 'DESCARTADA', label: 'Descartada' },
];

const COLUNAS = [
  { key: 'cotacao', title: 'Cotação', type: 'link' },
  { key: 'susep', title: 'Susep', type: 'text' },
  { key: 'analista', title: 'Analista', type: 'text' },
  { key: 'ultimaMovimentacao', title: 'Última movimentação', type: 'text' },
  { key: 'situacao', title: 'Situação', type: 'tag' },
  { key: 'movimentacoes', title: 'Movimentações', type: 'text' },
  { key: 'oferta', title: 'Oferta', type: 'text' },
  { key: 'original', title: 'Original', type: 'text' },
  { key: 'informado', title: 'Informado', type: 'text' },
  { key: 'desconto', title: 'Desconto', type: 'text' },
];

@Component({
  selector: 'app-cotacoes',
  imports: [DsAngularModule],
  templateUrl: './cotacoes.component.html',
  styleUrl: './cotacoes.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class CotacoesComponent implements AfterViewChecked {

  private readonly host = inject(ElementRef<HTMLElement>);
  private readonly keycloakService = inject(KeycloakService);

  get usuario(): string {
    const token = this.keycloakService.keycloak.tokenParsed as { preferred_username?: string } | undefined;
    return (this.keycloakService.profile?.username ?? token?.preferred_username ?? '').toUpperCase();
  }

  get perfil(): string {
    const token = this.keycloakService.keycloak.tokenParsed as {
      realm_access?: { roles?: string[] };
    } | undefined;
    const papeis = (token?.realm_access?.roles ?? []).filter((role) => !role.startsWith('default-roles')
      && role !== 'offline_access'
      && role !== 'uma_authorization');
    const papel = papeis.find((role) => /perfil|supervis/i.test(role)) ?? papeis[0];
    return rotuloPerfil(papel);
  }

  @ViewChild('analistaInput') private analistaInput?: InputTextComponent;
  @ViewChild('cotacaoInput') private cotacaoInput?: InputTextComponent;
  @ViewChild('susepInput') private susepInput?: InputTextComponent;
  @ViewChild('calendario') private calendario?: DateRangePickerComponent;

  readonly meses = MESES;
  readonly anos = anosDisponiveis();
  readonly situacoes = SITUACOES;
  readonly colunas = COLUNAS;

  tipoPeriodo: TipoPeriodo = 'mes';
  mes = mesVigente();
  ano = String(new Date().getFullYear());
  analista = '';
  cotacao = '';
  susep = '';
  situacao = 'TODAS';
  pagina = 1;
  tamanhoPagina = 5;

  private inicioPeriodo: Date | null = null;
  private fimPeriodo: Date | null = null;
  private readonly cotacoes = criarCotacoes();
  private filtradas = this.cotacoes;

  linhas = this.cotacoes.map((cotacao) => this.paraLinha(cotacao));

  get contador(): string {
    return `${this.totalItens} cotações`;
  }

  get totalItens(): number {
    return this.filtradas.length;
  }

  ngAfterViewChecked(): void {
    const campos = this.host.nativeElement.querySelectorAll(
      'porto-date-range-picker input',
    ) as NodeListOf<HTMLInputElement>;
    campos.forEach((campo) => {
      if (campo.placeholder !== '01/01/0000') {
        campo.placeholder = '01/01/0000';
      }
    });
  }

  definirTipo(tipo: TipoPeriodo): void {
    this.tipoPeriodo = tipo;
    this.aplicarFiltros();
  }

  definirMes(opcao: { value: string }): void {
    this.mes = opcao.value;
    this.aplicarFiltros();
  }

  definirAno(opcao: { value: string }): void {
    this.ano = opcao.value;
    this.aplicarFiltros();
  }

  definirAnalista(valor: string): void {
    this.analista = valor ?? '';
    this.aplicarFiltros();
  }

  definirCotacao(valor: string): void {
    const digitos = (valor ?? '').replace(/\D/g, '');
    if (digitos !== valor) {
      this.cotacaoInput?.writeValue(digitos);
    }
    this.cotacao = digitos;
    this.aplicarFiltros();
  }

  definirSusep(valor: string): void {
    const normalizado = (valor ?? '').toUpperCase();
    if (normalizado !== valor) {
      this.susepInput?.writeValue(normalizado);
    }
    this.susep = normalizado;
    this.aplicarFiltros();
  }

  definirSituacao(opcao: { value: string }): void {
    this.situacao = opcao.value;
    this.aplicarFiltros();
  }

  definirPeriodo(periodo: Periodo | null): void {
    this.inicioPeriodo = periodo?.startDate ?? null;
    this.fimPeriodo = periodo?.endDate ?? null;
    this.aplicarFiltros();
  }

  mudarPagina(pagina: number): void {
    this.pagina = pagina;
  }

  mudarTamanho(tamanho: number | string): void {
    this.tamanhoPagina = Number(tamanho);
    this.pagina = 1;
  }

  limpar(): void {
    this.tipoPeriodo = 'mes';
    this.mes = mesVigente();
    this.ano = String(new Date().getFullYear());
    this.analista = '';
    this.cotacao = '';
    this.susep = '';
    this.situacao = 'TODAS';
    this.inicioPeriodo = null;
    this.fimPeriodo = null;
    this.analistaInput?.writeValue('');
    this.cotacaoInput?.writeValue('');
    this.susepInput?.writeValue('');
    this.calendario?.clearDates();
    this.aplicarFiltros();
  }

  conteudoCsv(): string {
    const cabecalho = COLUNAS.map((coluna) => coluna.title);
    const linhas = this.filtradas.map((cotacao) => {
      const linha = this.paraLinha(cotacao);
      return [
        cotacao.numeroCotacao,
        linha.susep,
        linha.analista,
        linha.ultimaMovimentacao,
        linha.situacao.texto,
        linha.movimentacoes,
        linha.oferta,
        linha.original,
        linha.informado,
        linha.desconto,
      ];
    });
    return [cabecalho, ...linhas].map((campos) => campos.map(csv).join(';')).join('\n');
  }

  exportarCsv(): void {
    const blob = new Blob([`\uFEFF${this.conteudoCsv()}`], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'cotacoes-premio-informado.csv';
    link.click();
    URL.revokeObjectURL(url);
  }

  private aplicarFiltros(): void {
    const intervalo = this.intervalo();
    this.filtradas = this.cotacoes.filter((cotacao) => this.corresponde(cotacao, intervalo));
    this.linhas = this.filtradas.map((cotacao) => this.paraLinha(cotacao));
    this.pagina = 1;
  }

  private intervalo(): { inicio: Date; fim: Date } | null {
    if (this.tipoPeriodo === 'mes') {
      const ano = Number(this.ano);
      const mes = Number(this.mes) - 1;
      return {
        inicio: new Date(ano, mes, 1, 0, 0, 0, 0),
        fim: new Date(ano, mes + 1, 0, 23, 59, 59, 999),
      };
    }
    if (!this.inicioPeriodo || !this.fimPeriodo) {
      return null;
    }
    const inicio = new Date(this.inicioPeriodo);
    inicio.setHours(0, 0, 0, 0);
    const fim = new Date(this.fimPeriodo);
    fim.setHours(23, 59, 59, 999);
    return { inicio, fim };
  }

  private corresponde(cotacao: Cotacao, intervalo: { inicio: Date; fim: Date } | null): boolean {
    if (intervalo && (cotacao.ultimaMovimentacao < intervalo.inicio || cotacao.ultimaMovimentacao > intervalo.fim)) {
      return false;
    }
    if (this.analista && !cotacao.analista.toLowerCase().includes(this.analista.trim().toLowerCase())) {
      return false;
    }
    if (this.cotacao && !cotacao.numeroCotacao.includes(this.cotacao)) {
      return false;
    }
    if (this.susep && !cotacao.susep.includes(this.susep.trim())) {
      return false;
    }
    return this.situacao === 'TODAS' || cotacao.situacao === this.situacao;
  }

  private paraLinha(cotacao: Cotacao) {
    const ativa = cotacao.situacao === 'ATIVA';
    return {
      cotacao: { label: cotacao.numeroCotacao },
      susep: cotacao.susep,
      analista: cotacao.analista,
      ultimaMovimentacao: formatarData(cotacao.ultimaMovimentacao),
      situacao: {
        texto: ativa ? 'Ativa' : 'Descartada',
        icon: '',
        color: ativa ? 'blue_seguros' : 'red',
      },
      movimentacoes: String(cotacao.movimentacoes),
      oferta: cotacao.oferta,
      original: formatarValor(cotacao.original),
      informado: formatarValor(cotacao.informado),
      desconto: formatarValor(cotacao.desconto),
    };
  }

}

function rotuloPerfil(papel: string | undefined): string {
  if (!papel) {
    return '';
  }
  const trecho = papel.match(/Perfil([A-Za-z]+)/)?.[1]?.toLowerCase();
  const rotulos: Record<string, string> = { tecnico: 'Técnico', supervisor: 'Supervisor' };
  if (trecho) {
    return rotulos[trecho] ?? trecho.charAt(0).toUpperCase() + trecho.slice(1);
  }
  if (/supervis/i.test(papel)) {
    return 'Supervisão';
  }
  return papel;
}

function anosDisponiveis(): { value: string; label: string }[] {
  const atual = new Date().getFullYear();
  return Array.from({ length: 6 }, (_, indice) => {
    const ano = String(atual - indice);
    return { value: ano, label: ano };
  });
}

function mesVigente(): string {
  return String(new Date().getMonth() + 1).padStart(2, '0');
}

function dataDoMesVigente(): Date {
  const agora = new Date();
  return new Date(agora.getFullYear(), agora.getMonth(), 8, 15, 55, 0, 0);
}

function criarCotacoes(): Cotacao[] {
  const movimentacao = dataDoMesVigente();
  const ativa: Omit<Cotacao, 'situacao' | 'oferta' | 'original' | 'informado' | 'desconto'> = {
    numeroCotacao: '2026100620',
    susep: '24630F',
    analista: 'F234567',
    ultimaMovimentacao: movimentacao,
    movimentacoes: 1,
  };
  const valores = { original: 3849.57, informado: 3849.57, desconto: 467.1 };
  return [
    { ...ativa, situacao: 'ATIVA', oferta: 'Porto Seguro Auto', ...valores },
    { ...ativa, situacao: 'DESCARTADA', oferta: 'Itaú Seguros Auto', original: null, informado: null, desconto: null },
    { ...ativa, situacao: 'ATIVA', oferta: 'Porto Seguro Auto', ...valores },
    { ...ativa, situacao: 'ATIVA', oferta: 'Porto Seguro Auto', ...valores },
    { ...ativa, situacao: 'ATIVA', oferta: 'Porto Seguro Auto', ...valores },
  ];
}

function formatarData(data: Date): string {
  const dia = String(data.getDate()).padStart(2, '0');
  const mes = String(data.getMonth() + 1).padStart(2, '0');
  const hora = String(data.getHours()).padStart(2, '0');
  const minuto = String(data.getMinutes()).padStart(2, '0');
  return `${dia}/${mes}/${data.getFullYear()} ${hora}:${minuto}`;
}

function formatarValor(valor: number | null): string {
  if (valor == null) {
    return '-';
  }
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(valor);
}

function csv(campo: string): string {
  if (/[;"\n]/.test(campo)) {
    return `"${campo.replaceAll('"', '""')}"`;
  }
  return campo;
}
