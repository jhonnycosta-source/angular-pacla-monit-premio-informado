import environment from '../../environment';
import devEnvironments from '../../environments/dev.environments';
import hmlEnvironments from '../../environments/hml.environments';
import localEnvironments from '../../environments/local.environments';
import prdEnvironments from '../../environments/prd.environments';

class EnvConfig {

  static getEnvConfig() {
    /**
     * A variável $profile é carregada no momento de complicação da imagem
     * Ela é configurada nos arquivos (values_dev.yaml, values_hml.yaml, values_prd.yaml) da pasta config
     */
    let profile = environment.profile.toUpperCase();
    switch (profile) {
      case ('PRD'):
        return prdEnvironments;
      case ('HML'):
        return hmlEnvironments;
      case ('DEV'):
        return devEnvironments;
      default:
        return localEnvironments;
    }
  }
}

export default EnvConfig.getEnvConfig();
