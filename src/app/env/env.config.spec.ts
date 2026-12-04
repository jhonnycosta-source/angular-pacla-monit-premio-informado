import devConfig from '../../environments/config/dev.config';
import hmlConfig from '../../environments/config/hml.config';
import localConfig from '../../environments/config/local.config';
import prdConfig from '../../environments/config/prd.config';
import envConfig, { resolveEnvConfig } from './env.config';

describe('resolveEnvConfig', () => {
  it.each([
    ['dev', devConfig],
    ['DEV', devConfig],
    ['hml', hmlConfig],
    ['prd', prdConfig],
  ])('deve usar a configuracao do profile %s', (profile, esperado) => {
    expect(resolveEnvConfig(profile)).toBe(esperado);
  });

  it('deve usar a configuracao local quando o profile nao foi substituido', () => {
    expect(resolveEnvConfig('${profile}')).toBe(localConfig);
    expect(envConfig).toBe(localConfig);
  });
});
