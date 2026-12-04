import { EnvironmentConfig } from './environment-config';

const devConfig: EnvironmentConfig = {
  // TODO AUTOR3-34114: confirmar a URL do sboot-auto-cota-premio-informado-bff em DEV
  backend: 'https://auto-cota-tst.apps.autoen01.tst.platform.porto/sboot-auto-cota-premio-informado-bff/v1',
  authUrl: 'https://sso-interno.authcorp.dev.awsporto/auth',
  // TODO AUTOR3-34114: confirmar o host on-premise (namespace auto-cota) e cadastrar este redirect no client do SSO
  authUrlRedirect: 'https://apps.appsarquitetura.dev.awsporto/angular-pacla-monit-premio-informado/',
  realm: 'addev',
  // TODO AUTOR3-34114: substituir pelo clientId criado na Tech Store
  clientId: 'addev',
};

export default devConfig;
