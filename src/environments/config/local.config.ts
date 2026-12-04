import { EnvironmentConfig } from './environment-config';

const localConfig: EnvironmentConfig = {
  backend: 'http://localhost:8081/v1',
  authUrl: 'https://sso-interno.authcorp.dev.awsporto/auth',
  authUrlRedirect: 'http://localhost:4300/angular-pacla-monit-premio-informado/',
  realm: 'addev',
  // TODO AUTOR3-34114: substituir pelo clientId criado na Tech Store
  clientId: 'addev',
};

export default localConfig;
