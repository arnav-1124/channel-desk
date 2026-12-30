import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { describe, expect, it } from 'vitest';

const extDir = path.resolve(process.cwd(), 'extension');

describe('ChannelDesk Helper MV3 extension', () => {
  it('has valid Manifest V3 config with zero extra permissions and real PNG icons', () => {
    const manifest = JSON.parse(fs.readFileSync(path.join(extDir, 'manifest.json'), 'utf8')) as {
      manifest_version: number;
      permissions: string[];
      host_permissions: string[];
      icons: Record<string, string>;
      background: { service_worker: string; type?: string };
      content_scripts: Array<{ matches: string[]; js: string[] }>;
      action: { default_popup: string; default_icon: Record<string, string> };
    };
    expect(manifest.manifest_version).toBe(3);
    expect(manifest.permissions).toEqual([]);
    expect(manifest.host_permissions).not.toContain('<all_urls>');
    expect(fs.existsSync(path.join(extDir, manifest.background.service_worker))).toBe(true);
    expect(fs.existsSync(path.join(extDir, manifest.action.default_popup))).toBe(true);
    for (const rel of Object.values(manifest.icons)) {
      const full = path.join(extDir, rel);
      expect(fs.existsSync(full)).toBe(true);
      expect(fs.statSync(full).size).toBeGreaterThan(100);
    }
    for (const cs of manifest.content_scripts) {
      for (const js of cs.js) {
        expect(fs.existsSync(path.join(extDir, js))).toBe(true);
      }
    }
    expect(fs.existsSync(path.resolve(process.cwd(), 'public/downloads/channeldesk-helper.zip'))).toBe(true);
  });

  it('parses video IDs, channel URLs, counts, and monetization clues cleanly', async () => {
    const modUrl = pathToFileURL(path.join(extDir, 'ytHelpers.js')).href;
    const helpers = (await import(/* @vite-ignore */ modUrl)) as {
      extractVideoId: (s: string) => string | null;
      normalizeChannelUrl: (s: string) => string | null;
      parseSubCountApprox: (s: string | null) => number | null;
      analyzeVideoMonetization: (
        player: Record<string, unknown>,
        watchData: Record<string, unknown>,
      ) => { hasJoin: boolean; hasAdSlots: boolean; strongSignals: string[]; weakSignals: string[] };
    };
    expect(helpers.extractVideoId('https://youtu.be/dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
    expect(helpers.extractVideoId('https://www.youtube.com/shorts/abcDEF12345')).toBe('abcDEF12345');
    expect(helpers.normalizeChannelUrl('@mkbhd')).toBe('https://www.youtube.com/@mkbhd');
    expect(helpers.parseSubCountApprox('21.5 million subscribers')).toBe(21_500_000);
    const sig = helpers.analyzeVideoMonetization(
      {
        responseContext: { serviceTrackingParams: [{ params: [{ key: 'yt_ad', value: '1' }] }] },
        adPlacements: [{}],
      },
      { sponsorButton: { buttonRenderer: {} } },
    );
    expect(sig.hasJoin).toBe(true);
    expect(sig.hasAdSlots).toBe(true);
    expect(sig.strongSignals.length).toBe(1);
    expect(sig.weakSignals.length).toBe(2);
  });
});
