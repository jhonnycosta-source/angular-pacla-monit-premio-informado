import { HttpErrorResponse } from '@angular/common/http';
import {
  AfterViewChecked,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  signal,
  ViewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DateRangePickerComponent, DsAngularModule, InputTextComponent } from 'design-system-angular';
import { catchError, defer, EMPTY, finalize, Observable, Subject, switchMap, tap, timer } from 'rxjs';

import { KeycloakService } from '@core/auth/keycloak.service';
import { Cotacao, CotacoesService, FiltroCotacoes, SituacaoFiltro } from './cotacoes.service';

type TipoPeriodo = 'mes' | 'periodo';

interface Periodo {
  startDate: Date | null;
  endDate: Date | null;
}

interface Feedback {
  titulo: string;
  descricao: string;
  variacao: 'error' | 'attention';
  permiteNovaTentativa: boolean;
}

/** Espera após a digitação em Cotação/SUSEP antes de consultar o BFF. */
export const ATRASO_DIGITACAO_MS = 500;

const MESES_LIMITE_PERIODO = 12;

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
  private readonly cotacoesService = inject(CotacoesService);
  private readonly destroyRef = inject(DestroyRef);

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
  cotacao = '';
  susep = '';
  situacao: SituacaoFiltro = 'TODAS';
  pagina = 1;
  tamanhoPagina = 5;

  readonly linhas = signal<ReturnType<typeof paraLinha>[]>([]);
  readonly totalItens = signal(0);
  readonly carregando = signal(false);
  readonly exportando = signal(false);
  readonly feedback = signal<Feedback | null>(null);
  readonly contador = computed(() => `${this.totalItens()} ${this.totalItens() === 1 ? 'cotação' : 'cotações'}`);
  readonly linhasCarregando = Array.from({ length: 5 }, (_, indice) => indice);

  private inicioPeriodo: Date | null = null;
  private fimPeriodo: Date | null = null;
  private readonly consultas = new Subject<number>();

  constructor() {
    this.consultas.pipe(
      switchMap((atraso) => atraso > 0
        ? timer(atraso).pipe(switchMap(() => this.buscar()))
        : defer(() => this.buscar())),
      takeUntilDestroyed(),
    ).subscribe();
    this.consultar();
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

  /** Dispara a consulta ao BFF. Uma nova chamada cancela a anterior ainda em andamento. */
  consultar(atraso = 0): void {
    this.consultas.next(atraso);
  }

  definirTipo(tipo: TipoPeriodo): void {
    this.tipoPeriodo = tipo;
    this.filtrar();
  }

  definirMes(opcao: { value: string }): void {
    this.mes = opcao.value;
    this.filtrar();
  }

  definirAno(opcao: { value: string }): void {
    this.ano = opcao.value;
    this.filtrar();
  }

  definirCotacao(valor: string): void {
    const digitos = (valor ?? '').replace(/\D/g, '');
    if (digitos !== valor) {
      this.cotacaoInput?.writeValue(digitos);
    }
    if (digitos === this.cotacao) {
      return;
    }
    this.cotacao = digitos;
    this.filtrar(ATRASO_DIGITACAO_MS);
  }

  definirSusep(valor: string): void {
    const normalizado = (valor ?? '').toUpperCase();
    if (normalizado !== valor) {
      this.susepInput?.writeValue(normalizado);
    }
    if (normalizado === this.susep) {
      return;
    }
    this.susep = normalizado;
    this.filtrar(ATRASO_DIGITACAO_MS);
  }

  definirSituacao(opcao: { value: string }): void {
    this.situacao = opcao.value as SituacaoFiltro;
    this.filtrar();
  }

  definirPeriodo(periodo: Periodo | null): void {
    this.inicioPeriodo = periodo?.startDate ?? null;
    this.fimPeriodo = periodo?.endDate ?? null;
    this.filtrar();
  }

  mudarPagina(pagina: number): void {
    this.pagina = pagina;
    this.consultar();
  }

  mudarTamanho(tamanho: number | string): void {
    this.tamanhoPagina = Number(tamanho);
    this.pagina = 1;
    this.consultar();
  }

  limpar(): void {
    this.tipoPeriodo = 'mes';
    this.mes = mesVigente();
    this.ano = String(new Date().getFullYear());
    this.cotacao = '';
    this.susep = '';
    this.situacao = 'TODAS';
    this.inicioPeriodo = null;
    this.fimPeriodo = null;
    this.cotacaoInput?.writeValue('');
    this.susepInput?.writeValue('');
    this.calendario?.clearDates();
    this.filtrar();
  }

  conteudoCsv(cotacoes: Cotacao[]): string {
    const cabecalho = COLUNAS.map((coluna) => coluna.title);
    const linhas = cotacoes.map((cotacao) => {
      const linha = paraLinha(cotacao);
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

  /** Exporta todos os registros do filtro aplicado, percorrendo as páginas do BFF. */
  exportarCsv(): void {
    const filtro = this.montarFiltro();
    if (typeof filtro === 'string' || this.exportando() || this.totalItens() === 0) {
      return;
    }
    this.exportando.set(true);
    this.cotacoesService.consultarTodas(filtro).pipe(
      finalize(() => this.exportando.set(false)),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: (cotacoes) => baixarCsv(this.conteudoCsv(cotacoes)),
      error: (erro: unknown) => this.feedback.set(feedbackDeErro(erro, 'exportar as cotações')),
    });
  }

  private filtrar(atraso = 0): void {
    this.pagina = 1;
    this.consultar(atraso);
  }

  private buscar(): Observable<unknown> {
    const filtro = this.montarFiltro();
    if (typeof filtro === 'string') {
      this.limparResultado();
      this.feedback.set({ titulo: 'Período inválido', descricao: filtro, variacao: 'attention', permiteNovaTentativa: false });
      return EMPTY;
    }
    this.feedback.set(null);
    this.carregando.set(true);
    return this.cotacoesService.consultar(filtro, this.pagina, this.tamanhoPagina).pipe(
      tap((resultado) => {
        this.linhas.set(resultado.cotacoes.map(paraLinha));
        this.totalItens.set(resultado.total);
      }),
      catchError((erro: unknown) => {
        this.limparResultado();
        this.feedback.set(feedbackDeErro(erro, 'carregar as cotações'));
        return EMPTY;
      }),
      finalize(() => this.carregando.set(false)),
    );
  }

  private limparResultado(): void {
    this.linhas.set([]);
    this.totalItens.set(0);
  }

  /** Devolve o filtro para o BFF ou a mensagem que impede a consulta. */
  private montarFiltro(): FiltroCotacoes | string {
    const intervalo = this.intervalo();
    if (typeof intervalo === 'string') {
      return intervalo;
    }
    return {
      dataInicio: intervalo.inicio,
      dataFim: intervalo.fim,
      numeroCotacao: this.cotacao,
      susep: this.susep,
      situacao: this.situacao,
    };
  }

  private intervalo(): { inicio: Date; fim: Date } | string {
    if (this.tipoPeriodo === 'mes') {
      const ano = Number(this.ano);
      const mes = Number(this.mes) - 1;
      return { inicio: new Date(ano, mes, 1), fim: new Date(ano, mes + 1, 0) };
    }
    if (!this.inicioPeriodo || !this.fimPeriodo) {
      return 'Informe a data de início e a data de fim do período.';
    }
    return validarPeriodo(this.inicioPeriodo, this.fimPeriodo);
  }

}

export function validarPeriodo(inicioInformado: Date, fimInformado: Date): { inicio: Date; fim: Date } | string {
  const inicio = new Date(inicioInformado.getFullYear(), inicioInformado.getMonth(), inicioInformado.getDate());
  const fim = new Date(fimInformado.getFullYear(), fimInformado.getMonth(), fimInformado.getDate());
  if (inicio > fim) {
    return 'A data de início não pode ser maior que a data de fim.';
  }
  const limite = new Date(inicio);
  limite.setMonth(limite.getMonth() + MESES_LIMITE_PERIODO);
  if (fim >= limite) {
    return 'O período não pode ser maior que 12 meses.';
  }
  return { inicio, fim };
}

function feedbackDeErro(erro: unknown, acao: string): Feedback {
  if (erro instanceof HttpErrorResponse && erro.status === 400) {
    const corpo = erro.error as { userMessage?: string; detail?: string } | null;
    return {
      titulo: 'Filtros inválidos',
      descricao: corpo?.userMessage || corpo?.detail || 'Revise os filtros informados e tente novamente.',
      variacao: 'attention',
      permiteNovaTentativa: false,
    };
  }
  if (erro instanceof HttpErrorResponse && erro.status === 403) {
    return {
      titulo: 'Acesso negado',
      descricao: 'Você não tem permissão para consultar as cotações do prêmio informado.',
      variacao: 'error',
      permiteNovaTentativa: false,
    };
  }
  return {
    titulo: `Não foi possível ${acao}`,
    descricao: 'O serviço está indisponível ou não respondeu a tempo. Tente novamente em instantes.',
    variacao: 'error',
    permiteNovaTentativa: true,
  };
}

function paraLinha(cotacao: Cotacao) {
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

function formatarData(data: Date | null): string {
  if (!data || Number.isNaN(data.getTime())) {
    return '-';
  }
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

function baixarCsv(conteudo: string): void {
  const blob = new Blob([`﻿${conteudo}`], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'cotacoes-premio-informado.csv';
  link.click();
  URL.revokeObjectURL(url);
}
