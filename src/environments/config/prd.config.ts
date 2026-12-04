import { EnvironmentConfig } from './environment-config';

const prdConfig: EnvironmentConfig = {
  // TODO AUTOR3-34114: substituir pela URL do sboot-auto-cota-premio-informado-bff em PRD
  backend: 'https://apps.appsarquitetura.prd.awsporto/nodejs-corp-arqt-nest-template-bff/v1',
  authUrl: 'https://sso-interno.authcorp.prd.awsporto/auth',
  // TODO AUTOR3-34114: confirmar o host on-premise (namespace auto-cota) e cadastrar este redirect no client do SSO
  authUrlRedirect: 'https://apps.appsarquitetura.prd.awsporto/angular-pacla-monit-premio-informado/',
  realm: 'adprd',
  clientId: 'adprd',
};

export default prdConfig;
