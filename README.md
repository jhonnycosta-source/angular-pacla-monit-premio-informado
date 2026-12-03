# @porto/angular-pacla-monit-premio-informado

Esse projeto foi gerando via [Porto Backstage](https://portostage.portoseguro.brasil/).

Para execução dos comandos `npm` é necessário a instalação das dependências do projeto.

```bash
npm install
```


| Comando | Descrição |
| --- | --- |
| `npm run start` | Sobe o servidor local em `http://localhost:4300/`. |
| `npm run build` | Gera o build de produção em `dist/`. |
| `npm run watch` | Build em modo `development` com rebuild automático a cada alteração. |
| `npm run test` | Executa os testes unitários via [Vitest](https://vitest.dev). Os resultados de cobertura são armazenados em `coverage/`. |


Durante o processo de deploy, é lida a variável `profile` definida nos arquivos `config/values_dev.yaml`, `config/values_hml.yaml` e `config/values_prd.yaml`. De acordo com o valor lido, é feito um replace nos chunks gerados pelo build, substituindo-os pelos valores definidos em [src/environments/dev.environments.ts](src/environments/dev.environments.ts), [src/environments/hml.environments.ts](src/environments/hml.environments.ts) e [src/environments/prd.environments.ts](src/environments/prd.environments.ts).

| `profile` | Arquivo de configuração |
| --- | --- |
| `dev` | [src/environments/dev.environments.ts](src/environments/dev.environments.ts) |
| `hml` | [src/environments/hml.environments.ts](src/environments/hml.environments.ts) |
| `prd` | [src/environments/prd.environments.ts](src/environments/prd.environments.ts) |
| qualquer outro valor (ex: local) | [src/environments/local.environments.ts](src/environments/local.environments.ts) |

Ao rodar `npm run start`, o `profile` não é definido e o template usa `local.environments.ts` por padrão, selecionado em tempo de execução por [src/app/env/env.config.ts](src/app/env/env.config.ts).


A autenticação é feita via Keycloak, integrada pelos seguintes arquivos:

- [KeycloackService](src/app/shared/services/keycloack.service.ts) — encapsula o client `keycloak-js`, expondo `login()`, `logout()`, `refresh()` e o estado de autenticação.
- [authGuard](src/app/shared/guards/auth.guard.ts) — `CanActivateFn` aplicado nas rotas que exigem usuário autenticado (ver [app.routes.ts](src/app/app.routes.ts)).
- [httpTokenInterceptor](src/app/shared/interceptors/http-token.interceptor.ts) — anexa o `Authorization: Bearer` nas requisições HTTP e tenta renovar o token em respostas `401`.


O `tsconfig.json` define aliases para evitar imports relativos profundos:

| Alias | Pasta |
| --- | --- |
| `@components/*` | `src/app/shared/components/*` |
| `@guards/*` | `src/app/shared/guards/*` |
| `@interceptors/*` | `src/app/shared/interceptors/*` |
| `@interfaces/*` | `src/app/shared/interfaces/*` |
| `@services/*` | `src/app/shared/services/*` |
| `@env/*` | `src/app/env/*` |

Páginas da aplicação ficam em `src/app/pages/*`, cada uma com seu próprio componente standalone.
