import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Three.js alone is about 600 kB, so the default warning would always fire.
  build: { chunkSizeWarningLimit: 800 },
  test: { include: ['tests/**/*.test.ts'] },
});
