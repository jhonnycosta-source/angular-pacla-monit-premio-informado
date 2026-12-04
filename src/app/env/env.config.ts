import environment from '../../environment';
import devConfig from '../../environments/config/dev.config';
import { EnvironmentConfig } from '../../environments/config/environment-config';
import hmlConfig from '../../environments/config/hml.config';
import localConfig from '../../environments/config/local.config';
import prdConfig from '../../environments/config/prd.config';

export function resolveEnvConfig(profile: string): EnvironmentConfig {
  /**
   * A variável $profile é carregada no momento de compilação da imagem
   * Ela é configurada nos arquivos (values_dev.yaml, values_hml.yaml, values_prd.yaml) da pasta config
   */
  switch (profile.toUpperCase()) {
    case 'PRD':
      return prdConfig;
    case 'HML':
      return hmlConfig;
    case 'DEV':
      return devConfig;
    default:
      return localConfig;
  }
}

export default resolveEnvConfig(environment.profile);
