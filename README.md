# @porto/angular-pacla-monit-premio-informado

Frontend do **Monitoramento de Prêmio Informado** (subgrupo `cota`). Gerado via [Porto Backstage](https://portostage.portoseguro.brasil/).

Requer Node ≥ 22.22. Para instalar as dependências:

```bash
npm install
```

O `.npmrc` usa `legacy-peer-deps=true`, porque o `design-system-angular@8.4.2` ainda declara peer `@angular/* <20`.

| Comando | Descrição |
| --- | --- |
| `npm run start` | Gera os services do BFF e sobe o servidor local em `http://localhost:4300/angular-pacla-monit-premio-informado/`. |
| `npm run build` | Gera os services do BFF e o build de produção em `dist/`. |
| `npm run watch` | Build em modo `development` com rebuild automático a cada alteração. |
| `npm run test` | Gera os services do BFF e executa os testes unitários via [Vitest](https://vitest.dev). A cobertura fica em `coverage/`. |
| `npm run generate:premio-informado-bff` | Gera os services e models do BFF com o [ng-openapi-gen](https://github.com/cyclosproject/ng-openapi-gen). |

## Estrutura

```
src/app/
├── core/                 carregado uma vez na inicialização
│   ├── auth/             KeycloakService, authGuard, httpTokenInterceptor
│   └── layout/           MainComponent (header + menu + conteúdo + footer), header, footer
├── features/             funcionalidades de negócio (lazy load)
│   ├── painel/           painel (dashboard) de cotações com prêmio informado
│   └── cotacoes/         listagem das cotações
├── shared/               reutilizáveis
│   ├── components/       forbidden, not-found
│   ├── interfaces/
│   └── services/
│       ├── apidescriptor/premio-informadobff.yaml   contrato do BFF (cópia manual)
│       └── api/          gerado pelo ng-openapi-gen (não versionado)
└── env/env.config.ts     seleciona a configuração pelo profile
```

## Rotas

| Path | Componente | Proteção |
| --- | --- | --- |
| `/` | `MainComponent` (redireciona para `/painel`) | `authGuard` |
| `/painel` | `PainelComponent` | herdada de `/` |
| `/cotacoes` | `CotacoesComponent` | herdada de `/` |
| `/forbidden` | `ForbiddenComponent` | — |
| `/not-found` e `**` | `NotFoundComponent` | — |

O `authGuard` manda para o login do SSO quando não há sessão. Se a rota declarar `data: { roles: [...] }` e o usuário não tiver nenhuma delas (role de realm ou de client), redireciona para `/forbidden`.

## Contrato do BFF

O contrato do `sboot-auto-cota-premio-informado-bff` é copiado manualmente para [src/app/shared/services/apidescriptor/premio-informadobff.yaml](src/app/shared/services/apidescriptor/premio-informadobff.yaml).

- **Origem:** `java-lib-auto-cota-contratos`, arquivo `src/main/resources/api/premio-informadobff.yaml` (branch `master`, commit `bd749196`).
- **Para atualizar:** copie o arquivo novo por cima do atual e rode `npm run generate:premio-informado-bff` (ou `npm run build`).

A saída em `src/app/shared/services/api/` não é versionada. A URL base dos services (`ApiConfiguration.rootUrl`) vem do campo `backend` da configuração do ambiente e é definida em [app.config.ts](src/app/app.config.ts).

## Configuração por ambiente

Durante o deploy, a variável `profile` definida em `config/values_{dev,hml,prd}.yaml` substitui o `'${profile}'` de [src/environment.ts](src/environment.ts). Em tempo de execução, [src/app/env/env.config.ts](src/app/env/env.config.ts) escolhe a configuração:

| `profile` | Arquivo de configuração |
| --- | --- |
| `dev` | [src/environments/config/dev.config.ts](src/environments/config/dev.config.ts) |
| `hml` | [src/environments/config/hml.config.ts](src/environments/config/hml.config.ts) |
| `prd` | [src/environments/config/prd.config.ts](src/environments/config/prd.config.ts) |
| qualquer outro valor (ex.: local) | [src/environments/config/local.config.ts](src/environments/config/local.config.ts) |

Campos: `backend` (URL do BFF), `authUrl`, `authUrlRedirect`, `realm` e `clientId` do Keycloak.

> ⚠️ `clientId`, `authUrlRedirect` (host on-premise) e as URLs do BFF estão marcados com `TODO AUTOR3-34114` até haver o client definitivo na Tech Store, o host de DEV e o BFF publicado.
>
> ⚠️ Os services do BFF são gerados (não versionados): a esteira precisa rodar `npm run build`. Um `ng build` direto falha por não encontrar `src/app/shared/services/api/`.

## Aliases do `tsconfig.json`

| Alias | Pasta |
| --- | --- |
| `@core/*` | `src/app/core/*` |
| `@features/*` | `src/app/features/*` |
| `@shared/*` | `src/app/shared/*` |
| `@env/*` | `src/app/env/*` |
