import { describe, it, expect, beforeAll } from 'vitest';
import { join } from 'node:path';
import {
  expectMintHintContract,
  listBundleTools,
  mintHintReport,
  type ListedTool,
} from '@chrischall/mcp-utils/test';

/**
 * Context-group hints (`_meta.mint`, the mcp-host context-groups contract),
 * asserted against the served `tools/list` — what a host actually sees. The
 * contract rules come from the shared kit; this file keeps the decisions.
 */
const ROOT = join(import.meta.dirname, '..');

/** The intent every tool declares — this table is the assertion. */
const EXPECTED_BY_INTENT: Record<string, string[]> = {
  lookup: ['otc_get_post', 'otc_list_categories', 'otc_list_locations', 'otc_list_sites', 'otc_search_posts'],
  'whats-on': ['otc_events_month_overview', 'otc_list_events'],
};

let tools: ListedTool[];
beforeAll(async () => {
  tools = await listBundleTools({ root: ROOT });
}, 120_000);

const mintOf = (name: string) =>
  (tools.find((t) => t.name === name)?._meta as { mint?: { aliases?: string[] } } | undefined)?.mint;

describe('_meta.mint on tools/list', () => {
  it('every hint meets the host contract, in the family domain', () => {
    expectMintHintContract(tools, { prefix: 'otc', domain: 'family' });
  });

  it('names every served tool, so a new tool cannot skip the decision', () => {
    const byIntent = mintHintReport(tools, { prefix: 'otc' }).byIntent;
    const sorted = Object.fromEntries(Object.entries(byIntent).map(([k, v]) => [k, [...v].sort()]));
    expect(sorted).toEqual(EXPECTED_BY_INTENT);
  });

  it('leaves the healthcheck unhinted: it joins no group', () => {
    expect(tools.map((t) => t.name)).toContain('otc_healthcheck');
    expect(mintOf('otc_healthcheck')).toBeUndefined();
  });

  it('marks nothing canonical: every read needs a city the person has not named, and the cities are the network, not the person’s subjects', () => {
    // A canonical read is called once (or once per subject label). Every
    // events read here takes a required `site` with no default, so an unbound
    // call is refused; publishing all 13 cities as a subject enum would fan a
    // "what's on?" out over the whole network rather than the person's own
    // things. So the events reads are whats-on hints a model can route on,
    // and none of them is canonical.
    expect(mintHintReport(tools, { prefix: 'otc' }).canonical).toEqual([]);
  });

  it('the events reads carry the words a person says', () => {
    for (const name of ['otc_list_events', 'otc_events_month_overview']) {
      expect(mintOf(name)?.aliases, name).toEqual(expect.arrayContaining(['things to do', 'free events']));
    }
    expect(mintOf('otc_search_posts')?.aliases).toEqual(expect.arrayContaining(['deals', 'freebies']));
  });
});
