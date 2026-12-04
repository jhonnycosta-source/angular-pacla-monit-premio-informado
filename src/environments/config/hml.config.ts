import { EnvironmentConfig } from './environment-config';

const hmlConfig: EnvironmentConfig = {
  // TODO AUTOR3-34114: substituir pela URL do sboot-auto-cota-premio-informado-bff em HML
  backend: 'https://apps.appsarquitetura.hml.awsporto/nodejs-corp-arqt-nest-template-bff/v1',
  authUrl: 'https://sso-interno.authcorp.hml.awsporto/auth',
  // TODO AUTOR3-34114: confirmar o host on-premise (namespace auto-cota) e cadastrar este redirect no client do SSO
  authUrlRedirect: 'https://apps.appsarquitetura.hml.awsporto/angular-pacla-monit-premio-informado/',
  realm: 'adhml',
  clientId: 'adhml',
};

export default hmlConfig;
