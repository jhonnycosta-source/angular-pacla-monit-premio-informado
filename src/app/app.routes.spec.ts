import { authGuard } from '@core/auth/auth.guard';
import { MainComponent } from '@core/layout/main/main.component';
import { CotacoesComponent } from '@features/cotacoes/cotacoes.component';
import { PainelComponent } from '@features/painel/painel.component';
import { ForbiddenComponent } from '@shared/components/forbidden/forbidden.component';
import { NotFoundComponent } from '@shared/components/not-found/not-found.component';
import { routes } from './app.routes';

describe('routes', () => {
  const raiz = routes.find((r) => r.path === '')!;
  const filho = (path: string) => raiz.children!.find((r) => r.path === path)!;

  it('deve proteger a rota raiz com o MainComponent e o authGuard', () => {
    expect(raiz.component).toBe(MainComponent);
    expect(raiz.canActivate).toEqual([authGuard]);
  });

  it('deve redirecionar a raiz para o painel', () => {
    expect(filho('')).toMatchObject({ redirectTo: 'painel', pathMatch: 'full' });
  });

  it('deve carregar o painel e as cotacoes sob demanda', async () => {
    await expect(filho('painel').loadComponent!()).resolves.toBe(PainelComponent);
    await expect(filho('cotacoes').loadComponent!()).resolves.toBe(CotacoesComponent);
  });

  it('deve expor as paginas forbidden, not-found e o coringa fora do guard', () => {
    expect(routes.find((r) => r.path === 'forbidden')?.component).toBe(ForbiddenComponent);
    expect(routes.find((r) => r.path === 'not-found')?.component).toBe(NotFoundComponent);
    expect(routes.at(-1)).toMatchObject({ path: '**', component: NotFoundComponent });
  });
});
