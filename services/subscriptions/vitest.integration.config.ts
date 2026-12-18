import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    include: ['src/**/*.integration.spec.ts'],
    hookTimeout: 120_000,
  },
});
