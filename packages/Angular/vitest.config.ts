import { existsSync, realpathSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const CURRENT_DIR = dirname(fileURLToPath(import.meta.url));

const extraAliases: Record<string, string> = {};
if (!existsSync(resolve(CURRENT_DIR, 'node_modules/pdfjs-dist'))) {
  const joinedPdfjs = resolve(CURRENT_DIR, '../../../../bizapps-secure-messaging/packages/Angular/node_modules/pdfjs-dist/build/pdf.mjs');
  if (existsSync(joinedPdfjs)) {
    extraAliases['pdfjs-dist'] = realpathSync(joinedPdfjs);
  }
}

export default defineConfig({
  resolve: {
    alias: {
      '@mj-biz-apps/secure-messaging-entities': resolve(CURRENT_DIR, '../Entities/src/index.ts'),
      '@mj-biz-apps/secure-messaging-core': resolve(CURRENT_DIR, '../Core/src/index.ts'),
      ...extraAliases,
    },
    dedupe: [
      '@angular/core',
      '@angular/common',
      '@angular/compiler',
      '@angular/forms',
      '@angular/platform-browser',
      '@angular/animations',
      'rxjs',
    ],
  },
  test: {
    include: ['src/__tests__/**/*.spec.ts', 'src/lib/**/*.spec.ts'],
    testTimeout: 15000,
    hookTimeout: 15000,
    server: {
      deps: {
        inline: [/@memberjunction\/ng-/, /@memberjunction\/ui-primitives-core/, /@angular\//],
      },
    },
  },
});
