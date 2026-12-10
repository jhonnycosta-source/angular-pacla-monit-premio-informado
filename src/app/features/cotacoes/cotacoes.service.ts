import { inject, Injectable } from '@angular/core';
import { EMPTY, expand, map, Observable, reduce, timeout } from 'rxjs';

import { CotacaoAlteradaItem } from '@shared/services/api/models/cotacao-alterada-item';
import { CotacoesAlteradasPaginadoResponse } from '@shared/services/api/models/cotacoes-alteradas-paginado-response';
import { SituacaoCotacaoAlterada } from '@shared/services/api/models/situacao-cotacao-alterada';
import { ConsultarCotacoesAlteradas$Params } from '@shared/services/api/fn/cotacoes-alteradas/consultar-cotacoes-alteradas';
import { CotacoesAlteradasService } from '@shared/services/api/services/cotacoes-alteradas.service';

/** Limite de registros por página aceito pelo BFF (contrato: size maximum 200). */
export const TAMANHO_MAXIMO_PAGINA = 200;

/** Tempo máximo de espera de uma chamada ao BFF antes de tratar como falha de comunicação. */
export const TEMPO_LIMITE_MS = 30000;

export type SituacaoFiltro = 'TODAS' | 'ATIVA' | 'DESCARTADA';

export interface FiltroCotacoes {
  dataInicio: Date;
  dataFim: Date;
  numeroCotacao?: string;
  susep?: string;
  situacao: SituacaoFiltro;
}

export interface Cotacao {
  numeroCotacao: string;
  susep: string;
  analista: string;
  ultimaMovimentacao: Date | null;
  situacao: 'ATIVA' | 'DESCARTADA';
  movimentacoes: number;
  oferta: string;
  original: number | null;
  informado: number | null;
  desconto: number | null;
}

export interface PaginaCotacoes {
  cotacoes: Cotacao[];
  pagina: number;
  totalPaginas: number;
  total: number;
}

@Injectable({ providedIn: 'root' })
export class CotacoesService {

  private readonly api = inject(CotacoesAlteradasService);

  consultar(filtro: FiltroCotacoes, pagina: number, tamanhoPagina: number): Observable<PaginaCotacoes> {
    const tamanho = Math.min(Math.max(tamanhoPagina, 1), TAMANHO_MAXIMO_PAGINA);
    return this.api.consultarCotacoesAlteradas(paraParametros(filtro, pagina, tamanho)).pipe(
      timeout(TEMPO_LIMITE_MS),
      map((resposta) => paraPagina(resposta, pagina)),
    );
  }

  /** Percorre todas as páginas do BFF no tamanho máximo permitido. Usado na exportação CSV. */
  consultarTodas(filtro: FiltroCotacoes): Observable<Cotacao[]> {
    return this.consultar(filtro, 1, TAMANHO_MAXIMO_PAGINA).pipe(
      expand((pagina) => pagina.pagina < pagina.totalPaginas
        ? this.consultar(filtro, pagina.pagina + 1, TAMANHO_MAXIMO_PAGINA)
        : EMPTY),
      reduce((cotacoes, pagina) => cotacoes.concat(pagina.cotacoes), [] as Cotacao[]),
    );
  }
}

function paraParametros(filtro: FiltroCotacoes, pagina: number, tamanho: number): ConsultarCotacoesAlteradas$Params {
  const parametros: ConsultarCotacoesAlteradas$Params = {
    dataInicio: formatarDataIso(filtro.dataInicio),
    dataFim: formatarDataIso(filtro.dataFim),
    page: pagina,
    size: tamanho,
  };
  const numeroCotacao = (filtro.numeroCotacao ?? '').replace(/\D/g, '');
  if (numeroCotacao) {
    parametros.numeroCotacao = Number(numeroCotacao);
  }
  const susep = (filtro.susep ?? '').trim();
  if (susep) {
    parametros.susep = susep;
  }
  if (filtro.situacao !== 'TODAS') {
    parametros.situacao = filtro.situacao === 'ATIVA' ? SituacaoCotacaoAlterada.Ativa : SituacaoCotacaoAlterada.Descartada;
  }
  return parametros;
}

function paraPagina(resposta: CotacoesAlteradasPaginadoResponse | null | undefined, pagina: number): PaginaCotacoes {
  const metadados = resposta?.metadata;
  return {
    cotacoes: (resposta?.data ?? []).map(paraCotacao),
    pagina,
    totalPaginas: metadados?.totalPages ?? 0,
    total: metadados?.totalElements ?? 0,
  };
}

function paraCotacao(item: CotacaoAlteradaItem): Cotacao {
  return {
    numeroCotacao: item.numeroCotacao != null ? String(item.numeroCotacao) : '',
    susep: item.susep ?? '',
    analista: item.ultimoAnalista ?? '',
    ultimaMovimentacao: item.ultimaMovimentacao ? new Date(item.ultimaMovimentacao) : null,
    situacao: item.situacao === SituacaoCotacaoAlterada.Descartada ? 'DESCARTADA' : 'ATIVA',
    movimentacoes: item.quantidadeMovimentacoes ?? 0,
    oferta: item.nomeOferta ?? '',
    original: item.premioTotalTarifado ?? null,
    informado: item.premioTotalInformado ?? null,
    desconto: item.desconto ?? null,
  };
}

function formatarDataIso(data: Date): string {
  const mes = String(data.getMonth() + 1).padStart(2, '0');
  const dia = String(data.getDate()).padStart(2, '0');
  return `${data.getFullYear()}-${mes}-${dia}`;
}
