import { describe, expect, it } from 'vitest';
import {
  buildApaCitation,
  buildEmbedCode,
  buildRssUrl,
  buildTimestampUrl,
  calcEngagementRate,
  calcRevenueEstimate,
  calcWatchTimeProgress,
  checkPolicyRisk,
  extractYouTubeVideoId,
  parseStudioCsv,
  scoreSeoMetadata,
} from '../tools';

describe('local creator tools', () => {
  it('calculates engagement rate and watch time progress', () => {
    const eng = calcEngagementRate({ views: 1000, likes: 60, comments: 20 });
    expect(eng.rate).toBeCloseTo(8, 2);
    expect(eng.tier).toBe('Viral');

    const wt = calcWatchTimeProgress({ views: 100_000, avgDurationSec: 180, shortsViews90d: 0, subscribers: 1200 });
    expect(wt.watchHours).toBe(5000);
    expect(wt.fullYppEligible).toBe(true);
  });

  it('estimates revenue bands accurately', () => {
    const rev = calcRevenueEstimate(100_000, 1, 2, 4);
    expect(rev).toEqual({ low: 100, mid: 200, high: 400 });
  });

  it('scores complete video SEO metadata highly', () => {
    const res = scoreSeoMetadata({
      kind: 'video',
      title: 'I Beat the Hardest Level in 10 Minutes | Gaming Challenge',
      description:
        'Testing the hardest boss fight live with zero restarts, full reaction commentary, and frame-by-frame tips. Watch the entire gaming challenge run from start to finish and see how it ended!\n\n00:00 Hook\n00:40 Attempt\n02:10 Ending',
      tags: ['gaming', 'challenge', 'boss', 'live', 'walkthrough'],
      hashtags: ['#Gaming', '#Challenge'],
      hasThumbnail: true,
      hasCaption: true,
      hasScript: true,
    });
    expect(res.score).toBe(100);
    expect(res.grade).toBe('A');
  });

  it('flags advertiser-unfriendly terms locally', () => {
    expect(checkPolicyRisk('Soft horror mystery dinner story')).toHaveLength(0);
    expect(checkPolicyRisk('Guaranteed profit crack software guide').length).toBeGreaterThanOrEqual(2);
  });

  it('builds timestamp, embed, RSS, and APA outputs', () => {
    expect(extractYouTubeVideoId('https://www.youtube.com/shorts/6iLcV_vSrRs')).toBe('6iLcV_vSrRs');
    expect(buildTimestampUrl('https://youtu.be/6iLcV_vSrRs', 95)).toBe('https://www.youtube.com/watch?v=6iLcV_vSrRs&t=95s');
    expect(buildEmbedCode('6iLcV_vSrRs', { width: 560, height: 315, startSec: 12 })).toContain('youtube-nocookie.com/embed/6iLcV_vSrRs?start=12');
    expect(buildRssUrl('UCmO2MhBKRaRswFGYYY-9rSA')?.url).toContain('channel_id=UCmO2MhBKRaRswFGYYY-9rSA');
    expect(buildApaCitation({ channel: 'IShowSpeed', date: '2026-12-22', title: 'Live Gaming Challenge', url: 'https://youtu.be/abc' })).toContain('IShowSpeed. (2026, December 22).');
  });

  it('parses YouTube Studio CSV while skipping the Total row', () => {
    const csv = [
      'Content,Video title,Views,Watch time (hours),Subscribers,Estimated revenue (USD),Impressions click-through rate (%)',
      'Total,,5000,250,20,10.00,5.5',
      'abc,"Ep 1, Part A",3000,150,12,6.00,6.2',
      'def,Ep 2,2000,100,8,4.00,4.8',
    ].join('\n');
    const summary = parseStudioCsv(csv);
    expect(summary).not.toBeNull();
    expect(summary?.rowCount).toBe(2);
    expect(summary?.totalViews).toBe(5000);
    expect(summary?.totalWatchHours).toBe(250);
    expect(summary?.totalRevenue).toBe(10);
    expect(summary?.avgRpm).toBeCloseTo(2, 2);
    expect(summary?.avgCtr).toBeCloseTo(5.5, 2);
  });
});
