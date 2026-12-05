import { describe, it, expect, beforeAll } from 'vitest';
import { join } from 'node:path';
import {
  checkManifestRoster,
  checkPackaging,
  checkReleaseFiles,
  listBundleTools,
  type ListedTool,
} from '@chrischall/mcp-utils/test';

// The publish-time invariants that only fail once a tag exists: plugin.json's
// `mcpServers` key, `.mcp.json` launching the published package with npx
// (fleet-audit#1195), server.json and manifest.json schema, the manifest's
// tool roster, and every version-bearing file registered with release-please.
const ROOT = join(import.meta.dirname, '..');

describe('packaging', () => {
  let tools: ListedTool[];
  beforeAll(async () => {
    tools = await listBundleTools({ root: ROOT });
  }, 120_000);

  it('package.json, plugin.json, .mcp.json, server.json and manifest.json are publishable', () => {
    expect(checkPackaging({ root: ROOT })).toEqual([]);
  });

  it('manifest.json lists exactly the served tools', () => {
    expect(checkManifestRoster({ root: ROOT, registered: tools })).toEqual([]);
  });

  it('every version-bearing file is registered with release-please', () => {
    expect(checkReleaseFiles({ root: ROOT, versionFiles: ['src/version.ts'] })).toEqual([]);
  });
});
