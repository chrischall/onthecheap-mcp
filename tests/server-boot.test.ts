import { describe, it, expect, beforeAll } from 'vitest';
import { join } from 'node:path';
import {
  annotationProblems,
  defineServerBootSuite,
  listBundleTools,
  type ListedTool,
} from '@chrischall/mcp-utils/test';

// End-to-end boot guard: the npm bin boots with node_modules, and the .mcpb
// bundle boots WITHOUT them. The sites need no credentials at all, so the
// retired single-city vars are blanked to prove a bare environment boots.
const ROOT = join(import.meta.dirname, '..');

defineServerBootSuite({
  root: ROOT,
  // A floor, never the exact count: other branches may add tools.
  minTools: 7,
  mustInclude: ['otc_healthcheck'],
  blankEnv: ['OTC_BASE_URL', 'OTC_SITE'],
});

describe('served annotations (built bundle)', () => {
  let tools: ListedTool[];
  beforeAll(async () => {
    tools = await listBundleTools({ root: ROOT });
  }, 120_000);

  it('meets the fleet annotation rules', () => {
    expect(annotationProblems(tools)).toEqual([]);
  });

  // This server only ever reads a public site. A tool advertising itself as
  // anything else would let a host offer it under write-capable handling.
  it('advertises every tool as read-only over the wire', () => {
    for (const tool of tools) {
      expect(tool.annotations?.readOnlyHint, `${tool.name} should be read-only`).toBe(true);
    }
  });
});
