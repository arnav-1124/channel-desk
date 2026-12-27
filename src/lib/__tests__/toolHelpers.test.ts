import { describe, expect, it } from 'vitest';
import {
  analyzeTitle,
  buildSubscribeLink,
  cleanYouTubeShareUrl,
  solveAspectDimension,
} from '../toolHelpers';

describe('Wave 4 tool helpers', () => {
  it('scores strong vs weak YouTube titles deterministically', () => {
    const strong = analyzeTitle('5 YouTube SEO Mistakes Killing Views in 2026 [Honest Test]');
    expect(strong.score).toBeGreaterThanOrEqual(85);
    expect(strong.grade).toBe('A');

    const weak = analyzeTitle('HI');
    expect(weak.score).toBeLessThan(50);
    expect(weak.grade).toBe('D');
  });

  it('builds valid subscribe confirmation links and rejects video links', () => {
    expect(buildSubscribeLink('@YouTube')).toBe('https://www.youtube.com/@YouTube?sub_confirmation=1');
    expect(buildSubscribeLink('https://www.youtube.com/@mkbhd/')).toBe('https://www.youtube.com/@mkbhd?sub_confirmation=1');
    expect(buildSubscribeLink('https://www.youtube.com/watch?v=dQw4w9WgXcQ')).toBeNull();
    expect(buildSubscribeLink('not-a-channel')).toBeNull();
  });

  it('cleans tracking query params from YouTube share URLs', () => {
    const res = cleanYouTubeShareUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ&si=tracking&feature=shared');
    expect(res).toEqual({
      videoId: 'dQw4w9WgXcQ',
      shortUrl: 'https://youtu.be/dQw4w9WgXcQ',
      cleanWatchUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    });
    expect(cleanYouTubeShareUrl('https://example.com')).toBeNull();
  });

  it('solves exact aspect ratio dimensions for 16:9 and 9:16', () => {
    expect(solveAspectDimension('width', 1920, 16, 9)).toEqual({ width: 1920, height: 1080 });
    expect(solveAspectDimension('height', 1920, 9, 16)).toEqual({ width: 1080, height: 1920 });
    expect(solveAspectDimension('width', 1280, 16, 9)).toEqual({ width: 1280, height: 720 });
  });
});
