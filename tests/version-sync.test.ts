import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { versionSyncTest } from '@chrischall/mcp-utils/test';

// The manifests' versions and their release-please registration are checked by
// checkReleaseFiles in packaging.test.ts.
const ROOT = join(import.meta.dirname, '..');

describe('version sync', () => {
  it('every x-release-please-version marker in src matches package.json', () => {
    expect(versionSyncTest({ srcDir: join(ROOT, 'src'), pkgPath: join(ROOT, 'package.json') })).toEqual([]);
  });

  it('lets a breaking change cut a major (no bump-minor-pre-major)', () => {
    // It kept this server on 0.x through the SDK v2 migration — a breaking
    // change with its own warning section in the changelog. It was removed
    // deliberately, so release-please may propose the version the repo earned.
    const cfg = JSON.parse(readFileSync(join(ROOT, 'release-please-config.json'), 'utf8')).packages['.'];
    expect(cfg['bump-minor-pre-major']).toBeUndefined();
  });
});
