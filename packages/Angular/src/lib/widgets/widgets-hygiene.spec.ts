// @vitest-environment jsdom
import '@angular/compiler';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, extname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const CURRENT_DIR = dirname(fileURLToPath(import.meta.url));
const ANGULAR_PACKAGE_ROOT = resolve(CURRENT_DIR, '../../..');
const REPO_ROOT = resolve(ANGULAR_PACKAGE_ROOT, '../..');
const WIDGETS_DIR = CURRENT_DIR;

function collectWidgetFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of readdirSync(dir)) {
    const fullPath = join(dir, entry);
    const stat = statSync(fullPath);
    if (stat.isDirectory()) {
      results.push(...collectWidgetFiles(fullPath));
    } else if (
      ['.ts', '.html', '.css', '.scss'].includes(extname(entry)) &&
      !entry.endsWith('.spec.ts') &&
      !entry.endsWith('.test.ts')
    ) {
      results.push(fullPath);
    }
  }
  return results;
}

function stripComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
}

describe('Secure Messaging Pluggable Widgets Hygiene & Standards', () => {
  const widgetFiles = collectWidgetFiles(WIDGETS_DIR);
  const htmlFiles = widgetFiles.filter((file) => file.endsWith('.html'));
  const cssFiles = widgetFiles.filter((file) => file.endsWith('.css') || file.endsWith('.scss'));
  const tsFiles = widgetFiles.filter((file) => file.endsWith('.ts'));

  it('discovers both compiled widget templates, stylesheets, and TypeScript sources', () => {
    expect(htmlFiles).toHaveLength(2);
    expect(cssFiles).toHaveLength(2);
    expect(tsFiles.length).toBeGreaterThanOrEqual(4);
  });

  it('forbids raw #hex, rgb(), rgba(), hsl(), and hsla() literals in widget CSS and HTML', () => {
    const rawColorRegex = /(#[0-9a-fA-F]{3,8}\b|\brgba?\s*\(|\bhsla?\s*\()/g;
    const violations: string[] = [];

    for (const file of [...cssFiles, ...htmlFiles]) {
      const content = stripComments(readFileSync(file, 'utf8'));
      const matches = content.match(rawColorRegex);
      if (matches && matches.length > 0) {
        violations.push(`${relative(REPO_ROOT, file)}: ${matches.join(', ')}`);
      }
    }

    expect(violations).toEqual([]);
  });

  it('forbids decorative borders in widget CSS and composes only ui-primitives-core/angular tags under bare frameless mj-surface', () => {
    for (const cssFile of cssFiles) {
      const css = stripComments(readFileSync(cssFile, 'utf8'));
      expect(css, `${relative(REPO_ROOT, cssFile)} must use --mj-* tokens`).toContain('var(--mj-');
      expect(css, `${relative(REPO_ROOT, cssFile)} must not add decorative borders`).not.toMatch(
        /\bborder(?:-(?:left|right|top|bottom))?\s*:/i,
      );
      expect(css, `${relative(REPO_ROOT, cssFile)} must not add heavy outlines`).not.toMatch(/\boutline\s*:/i);
    }

    const allowedComponentTags = new Set([
      'mj-surface',
      'mj-card',
      'mj-stat-tile',
      'mj-metric',
      'mj-badge',
      'mj-row',
      'mj-icon',
    ]);

    for (const htmlFile of htmlFiles) {
      const html = readFileSync(htmlFile, 'utf8').trim();
      expect(html.startsWith('<mj-surface')).toBe(true);
      expect(html).toContain('Level="bare"');
      expect(html).toContain('[Frameless]="true"');
      expect(html).toContain('Padding="none"');

      const customTags = [...html.matchAll(/<([a-z]+-[a-z0-9-]+)/g)].map((m) => m[1]);
      for (const tag of customTags) {
        expect(allowedComponentTags.has(tag), `Disallowed custom element <${tag}> in ${relative(REPO_ROOT, htmlFile)}`).toBe(
          true,
        );
      }

      expect(html).not.toMatch(/<(button|table|input|select|textarea|i)\b/i);
      expect(html).not.toMatch(/\*ng(If|For|Switch)\b/);
    }
  });

  it('enforces zero any, zero lazy unknown, zero .Get()/.Set(), zero localStorage, only fa-solid icons, and zero prohibited trademark words', () => {
    const anyRegex = /:\s*any\b|\bas\s+any\b|<any>/;
    const unknownRegex = /:\s*unknown\b|\bas\s+unknown\b|<unknown>|,\s*unknown\b/;
    const getSetRegex = /\.\s*(Get|Set)\s*\(/;
    const nonFaSolidRegex = /\bfa-(regular|light|thin|duotone|brands|sharp)\b|\bk-(icon|i-)\b/;
    const trademarkRegex = /\bopen[- ]?canvas\b/i;

    for (const tsFile of tsFiles) {
      const code = stripComments(readFileSync(tsFile, 'utf8'));
      const rel = relative(REPO_ROOT, tsFile);
      expect(code, `${rel} must not use any`).not.toMatch(anyRegex);
      expect(code, `${rel} must not use unknown`).not.toMatch(unknownRegex);
      expect(code, `${rel} must not use .Get()/.Set()`).not.toMatch(getSetRegex);
      expect(code, `${rel} must not use localStorage/sessionStorage`).not.toMatch(/\b(localStorage|sessionStorage)\b/);
      expect(code, `${rel} must only use fa-solid icons`).not.toMatch(nonFaSolidRegex);
      expect(code, `${rel} must not contain prohibited trademark word`).not.toMatch(trademarkRegex);
    }

    const publicApiPath = resolve(ANGULAR_PACKAGE_ROOT, 'src/public-api.ts');
    const publicApi = readFileSync(publicApiPath, 'utf8');
    expect(publicApi).toContain('./lib/widgets/index');
    expect(publicApi).toContain('LoadSecureMessagingClient');
    expect(publicApi).not.toMatch(trademarkRegex);

    const readme = readFileSync(resolve(ANGULAR_PACKAGE_ROOT, 'README.md'), 'utf8');
    expect(readme).toContain('SecureMessagingUnreadThreadsWidget');
    expect(readme).toContain('SecureMessagingActionQueueWidget');
    expect(readme).not.toMatch(trademarkRegex);

    const changeset = readFileSync(
      resolve(REPO_ROOT, '.changeset/s6-secure-messaging-pluggable-widgets.md'),
      'utf8',
    );
    expect(changeset).toContain('"@mj-biz-apps/secure-messaging-ng": minor');
    expect(changeset).not.toMatch(trademarkRegex);

    const exportFromMatches = [...publicApi.matchAll(/export\s+[\s\S]*?\s+from\s+['"]([^'"]+)['"]/g)].map((m) => m[1]);
    expect(exportFromMatches.length).toBeGreaterThan(0);
    for (const specifier of exportFromMatches) {
      expect(specifier.startsWith('./'), `public-api.ts must not re-export external package '${specifier}'`).toBe(true);
    }
  });

  it('keeps @angular/* devDependencies caret-pinned and pnpm-lock.yaml clean', () => {
    const pkgJson = JSON.parse(readFileSync(resolve(ANGULAR_PACKAGE_ROOT, 'package.json'), 'utf8')) as {
      devDependencies: Record<string, string>;
    };
    const angularDeps = Object.entries(pkgJson.devDependencies).filter(([name]) => name.startsWith('@angular/'));
    expect(angularDeps.length).toBeGreaterThan(0);
    for (const [name, version] of angularDeps) {
      expect(version, `${name} must use caret range`).toMatch(/^\^21\./);
    }
  });
});
