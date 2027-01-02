import { describe, expect, it } from 'vitest';
import {
  buildOutputFilename,
  encodeWavBuffer,
  formatBytes,
  formatDuration,
  isFormatSupportedByEngine,
  mixChannels,
  normalizeChannels,
  sliceChannels,
} from '../audioConverter';
import { buildFfmpegAudioArgs } from '../audioFfmpeg';

describe('audioConverter pure helpers', () => {
  it('encodes valid 16-bit and 24-bit RIFF WAVE headers with exact byte lengths', () => {
    const sample = new Float32Array([0, 0.5, -0.5, 1, -1]);
    const buf16 = encodeWavBuffer([sample, sample], 48000, 16);
    const v16 = new DataView(buf16);
    expect(String.fromCharCode(v16.getUint8(0), v16.getUint8(1), v16.getUint8(2), v16.getUint8(3))).toBe('RIFF');
    expect(String.fromCharCode(v16.getUint8(8), v16.getUint8(9), v16.getUint8(10), v16.getUint8(11))).toBe('WAVE');
    expect(v16.getUint16(22, true)).toBe(2);
    expect(v16.getUint32(24, true)).toBe(48000);
    expect(v16.getUint16(34, true)).toBe(16);
    expect(buf16.byteLength).toBe(44 + 5 * 2 * 2);

    const buf24 = encodeWavBuffer([sample], 44100, 24);
    const v24 = new DataView(buf24);
    expect(v24.getUint16(22, true)).toBe(1);
    expect(v24.getUint16(34, true)).toBe(24);
    expect(buf24.byteLength).toBe(44 + 5 * 1 * 3);
  });

  it('mixes stereo to mono, mono to stereo, slices, and normalizes peaks', () => {
    const l = new Float32Array([0.2, 0.4, 0.6, 0.2]);
    const r = new Float32Array([0.0, 0.2, 0.4, 0.0]);
    const mono = mixChannels([l, r], 'mono');
    expect(mono.length).toBe(1);
    expect(mono[0][1]).toBeCloseTo(0.3, 5);

    const stereo = mixChannels(mono, 'stereo');
    expect(stereo.length).toBe(2);

    const sliced = sliceChannels([l], 2, 0.5, 1.5);
    expect(sliced[0].length).toBe(2);

    const norm = normalizeChannels([new Float32Array([0.25, -0.5])], -1);
    const peak = Math.max(...Array.from(norm[0]).map(Math.abs));
    expect(peak).toBeCloseTo(10 ** (-1 / 20), 4);
  });

  it('formats filenames, durations, and byte sizes cleanly', () => {
    expect(buildOutputFilename('voiceover.mp3', 'wav')).toBe('voiceover.wav');
    expect(buildOutputFilename('my.track.ogg', 'mp3')).toBe('my.track.mp3');
    expect(buildOutputFilename('clip.mp4', 'flac')).toBe('clip.flac');
    expect(formatDuration(125)).toBe('2:05');
    expect(formatBytes(1536)).toBe('1.5 KB');
    expect(formatBytes(2 * 1024 * 1024)).toBe('2.00 MB');
  });

  it('gates extra formats to Full Engine and strips all metadata traces in ffmpeg args', () => {
    expect(isFormatSupportedByEngine('wav', 'fast')).toBe(true);
    expect(isFormatSupportedByEngine('mp3', 'fast')).toBe(true);
    expect(isFormatSupportedByEngine('flac', 'fast')).toBe(false);
    expect(isFormatSupportedByEngine('m4a', 'fast')).toBe(false);
    expect(isFormatSupportedByEngine('ogg', 'fast')).toBe(false);
    expect(isFormatSupportedByEngine('opus', 'fast')).toBe(false);
    expect(isFormatSupportedByEngine('flac', 'full')).toBe(true);

    const args = buildFfmpegAudioArgs('in.mp4', 'out.mp3', {
      engine: 'full',
      format: 'mp3',
      wavBitDepth: 16,
      mp3Bitrate: 192,
      sampleRate: 48000,
      channels: 'mono',
      normalize: true,
      trimStartSec: 2,
      trimEndSec: 12,
    });
    expect(args).toContain('-vn');
    expect(args).toContain('-map_metadata');
    expect(args).toContain('-1');
    expect(args).toContain('+bitexact');
    expect(args).toContain('-write_xing');
    expect(args).toContain('-id3v2_version');
    expect(args).toContain('48000');
    expect(args).toContain('1');
  });
});
