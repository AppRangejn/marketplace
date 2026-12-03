import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['src/**/*.spec.ts'],
    setupFiles: ['./test/setup-unit.ts'],
    coverage: {
      include: ['src/**/*.ts'],
      exclude: [
        'src/generated/**',
        'src/**/*.dto.ts',
        'src/**/*.module.ts',
        'src/main.ts',
      ],
    },
  },
});
