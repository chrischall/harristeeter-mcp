import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { checkPackaging, checkReleaseFiles } from '@chrischall/mcp-utils/test';

const root = join(import.meta.dirname, '..');
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));

// These only fail once a tag exists (npm provenance, a blank mcp-host wizard,
// a skill that never ships, a version file release-please never bumps), so pin
// them here.
describe('packaging', () => {
  it('passes the fleet packaging checks (manifest schema, server.json, plugin files, npm files)', () => {
    // The npm tarball carries the skill and the hosting manifest.
    const requireFiles = ['dist', 'skills', 'mint.yaml', 'server.json', '.claude-plugin', '.mcp.json'];
    expect(checkPackaging({ root, requireFiles })).toEqual([]);
    expect(existsSync(join(root, 'skills/harristeeter-fpx/SKILL.md'))).toBe(true);
  });

  it('registers every version-carrying file with release-please', () => {
    expect(checkReleaseFiles({ root, versionFiles: ['src/version.ts'] })).toEqual([]);
  });

  it('declares the repository provenance is checked against', () => {
    expect(pkg.repository.url).toBe('git+https://github.com/chrischall/harristeeter-mcp.git');
  });

  it('publishes publicly under the @chrischall scope', () => {
    expect(pkg.name).toBe('@chrischall/harristeeter-mcp');
    expect(pkg.publishConfig.access).toBe('public');
  });
});
