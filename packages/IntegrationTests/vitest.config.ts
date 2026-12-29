import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const here = dirname(fileURLToPath(import.meta.url));
const serverRequire = createRequire(resolve(here, '../Server/package.json'));

export default defineConfig({
  resolve: {
    alias: {
      '@memberjunction/server': serverRequire.resolve('@memberjunction/server'),
    },
  },
  test: {
    include: ['src/__tests__/**/*.spec.ts'],
    testTimeout: 30000,
    hookTimeout: 30000,
    server: {
      deps: {
        inline: [/packages\/Server\/dist\//, /@mj-biz-apps\/secure-messaging-server/],
      },
    },
  },
});
