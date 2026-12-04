import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    coverage: {
      enabled: true,
      reporter: ['text-summary', 'lcov'],
      reportsDirectory: 'coverage',
      exclude: ['src/app/shared/services/api/**'],
    },
  },
});
