import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    include: ['src/**/*.spec.ts'],
    // Need Docker: run with `pnpm test:integration`.
    exclude: ['src/**/*.integration.spec.ts'],
    passWithNoTests: true,
  },
});
