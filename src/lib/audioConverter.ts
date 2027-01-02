export type AudioEngineMode = 'fast' | 'full';
export type AudioOutputFormat = 'wav' | 'mp3' | 'm4a' | 'ogg' | 'opus' | 'flac';
export type WavBitDepth = 16 | 24;
export type Mp3Bitrate = 128 | 192 | 256 | 320;
export type ChannelMode = 'keep' | 'mono' | 'stereo';

export interface AudioFormatInfo {
  id: AudioOutputFormat;
  label: string;
  short: string;
  fastSupported: boolean;
}

export const AUDIO_FORMATS: AudioFormatInfo[] = [
  { id: 'wav', label: 'WAV — Lossless PCM (Best for editing)', short: 'WAV', fastSupported: true },
  { id: 'mp3', label: 'MP3 — Compressed (Small universal file)', short: 'MP3', fastSupported: true },
  { id: 'm4a', label: 'M4A (AAC) — Modern Apple / YouTube audio', short: 'M4A', fastSupported: false },
  { id: 'flac', label: 'FLAC — Lossless compressed (~50% smaller)', short: 'FLAC', fastSupported: false },
  { id: 'ogg', label: 'OGG (Vorbis) — Web & game audio', short: 'OGG', fastSupported: false },
  { id: 'opus', label: 'OPUS — Ultra-small crisp voice', short: 'OPUS', fastSupported: false },
];

export function isFormatSupportedByEngine(format: AudioOutputFormat, engine: AudioEngineMode): boolean {
  if (engine === 'full') return true;
  return AUDIO_FORMATS.find((f) => f.id === format)?.fastSupported ?? false;
}

export interface AudioConvertOptions {
  engine: AudioEngineMode;
  format: AudioOutputFormat;
  wavBitDepth: WavBitDepth;
  mp3Bitrate: Mp3Bitrate;
  sampleRate: number | 'keep';
  channels: ChannelMode;
  normalize: boolean;
  trimStartSec: number | null;
  trimEndSec: number | null;
}

export interface AudioConvertResult {
  blob: Blob;
  filename: string;
  sampleRate: number;
  channels: number;
  durationSeconds: number;
  outputSize: number;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.round(seconds);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function buildOutputFilename(originalName: string, format: AudioOutputFormat): string {
  const base = originalName.replace(/\.[^./\\]+$/, '').trim() || 'audio';
  return `${base}.${format}`;
}

export function sliceChannels(
  channels: Float32Array[],
  sampleRate: number,
  startSec: number | null,
  endSec: number | null,
): Float32Array[] {
  const total = channels[0]?.length ?? 0;
  if (total === 0) return channels;
  const start = startSec !== null && Number.isFinite(startSec) ? Math.max(0, Math.floor(startSec * sampleRate)) : 0;
  const end =
    endSec !== null && Number.isFinite(endSec) && endSec > 0
      ? Math.min(total, Math.floor(endSec * sampleRate))
      : total;
  if (end <= start) return channels;
  return channels.map((ch) => ch.slice(start, end));
}

export function mixChannels(channels: Float32Array[], mode: ChannelMode): Float32Array[] {
  if (channels.length === 0) return [];
  if (mode === 'keep') return channels.length > 2 ? channels.slice(0, 2) : channels;
  const len = channels[0].length;
  if (mode === 'mono') {
    if (channels.length === 1) return [channels[0]];
    const out = new Float32Array(len);
    const inv = 1 / channels.length;
    for (let i = 0; i < len; i += 1) {
      let sum = 0;
      for (let c = 0; c < channels.length; c += 1) sum += channels[c][i];
      out[i] = sum * inv;
    }
    return [out];
  }
  // stereo
  if (channels.length >= 2) return [channels[0], channels[1]];
  return [channels[0], channels[0].slice()];
}

export function normalizeChannels(channels: Float32Array[], targetDb = -1): Float32Array[] {
  let peak = 0;
  for (const ch of channels) {
    for (let i = 0; i < ch.length; i += 1) {
      const a = Math.abs(ch[i]);
      if (a > peak) peak = a;
    }
  }
  if (peak < 1e-6) return channels;
  const targetLinear = 10 ** (targetDb / 20);
  const gain = targetLinear / peak;
  return channels.map((ch) => {
    const out = new Float32Array(ch.length);
    for (let i = 0; i < ch.length; i += 1) {
      out[i] = Math.max(-1, Math.min(1, ch[i] * gain));
    }
    return out;
  });
}

function floatToInt16(src: Float32Array): Int16Array {
  const out = new Int16Array(src.length);
  for (let i = 0; i < src.length; i += 1) {
    const s = Math.max(-1, Math.min(1, src[i]));
    out[i] = s < 0 ? Math.round(s * 0x8000) : Math.round(s * 0x7fff);
  }
  return out;
}

export function encodeWavBuffer(
  channels: Float32Array[],
  sampleRate: number,
  bitDepth: WavBitDepth = 16,
): ArrayBuffer {
  const numChannels = Math.max(1, Math.min(2, channels.length));
  const numFrames = channels[0]?.length ?? 0;
  const bytesPerSample = bitDepth / 8;
  const blockAlign = numChannels * bytesPerSample;
  const dataSize = numFrames * blockAlign;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  const writeAscii = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i += 1) view.setUint8(offset + i, str.charCodeAt(i));
  };

  writeAscii(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeAscii(8, 'WAVE');
  writeAscii(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitDepth, true);
  writeAscii(36, 'data');
  view.setUint32(40, dataSize, true);

  let offset = 44;
  if (bitDepth === 16) {
    for (let i = 0; i < numFrames; i += 1) {
      for (let c = 0; c < numChannels; c += 1) {
        const s = Math.max(-1, Math.min(1, channels[c][i]));
        view.setInt16(offset, s < 0 ? Math.round(s * 0x8000) : Math.round(s * 0x7fff), true);
        offset += 2;
      }
    }
  } else {
    for (let i = 0; i < numFrames; i += 1) {
      for (let c = 0; c < numChannels; c += 1) {
        const s = Math.max(-1, Math.min(1, channels[c][i]));
        const intVal = s < 0 ? Math.round(s * 0x800000) : Math.round(s * 0x7fffff);
        view.setUint8(offset, intVal & 0xff);
        view.setUint8(offset + 1, (intVal >> 8) & 0xff);
        view.setUint8(offset + 2, (intVal >> 16) & 0xff);
        offset += 3;
      }
    }
  }

  return buffer;
}

export async function encodeMp3Blob(
  channels: Float32Array[],
  sampleRate: number,
  bitrate: Mp3Bitrate,
  onProgress?: (pct: number) => void,
): Promise<Blob> {
  const { Mp3Encoder } = await import('@breezystack/lamejs');
  const numChannels = Math.max(1, Math.min(2, channels.length));
  const encoder = new Mp3Encoder(numChannels, sampleRate, bitrate);
  const left = floatToInt16(channels[0]);
  const right = numChannels === 2 ? floatToInt16(channels[1]) : undefined;
  const blockSize = 1152;
  const chunks: Uint8Array<ArrayBuffer>[] = [];

  for (let i = 0; i < left.length; i += blockSize) {
    const lChunk = left.subarray(i, i + blockSize);
    const rChunk = right ? right.subarray(i, i + blockSize) : undefined;
    const mp3Buf = encoder.encodeBuffer(lChunk, rChunk);
    if (mp3Buf.length > 0) chunks.push(new Uint8Array(mp3Buf));
    if (i % (blockSize * 40) === 0) {
      onProgress?.(Math.min(98, Math.round((i / left.length) * 100)));
      await new Promise<void>((r) => window.setTimeout(r, 0));
    }
  }

  const tail = encoder.flush();
  if (tail.length > 0) chunks.push(new Uint8Array(tail));
  onProgress?.(100);
  return new Blob(chunks, { type: 'audio/mpeg' });
}

async function probeDurationFallback(blob: Blob): Promise<number> {
  return new Promise<number>((resolve) => {
    const url = URL.createObjectURL(blob);
    const audio = new Audio();
    audio.preload = 'metadata';
    audio.onloadedmetadata = () => {
      const d = Number.isFinite(audio.duration) ? audio.duration : 0;
      URL.revokeObjectURL(url);
      resolve(d);
    };
    audio.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(0);
    };
    audio.src = url;
  });
}

async function resampleBuffer(decoded: AudioBuffer, targetRate: number): Promise<AudioBuffer> {
  if (decoded.sampleRate === targetRate) return decoded;
  const length = Math.max(1, Math.ceil(decoded.duration * targetRate));
  const offline = new OfflineAudioContext(decoded.numberOfChannels, length, targetRate);
  const src = offline.createBufferSource();
  src.buffer = decoded;
  src.connect(offline.destination);
  src.start(0);
  return offline.startRendering();
}

export async function convertAudioFile(
  file: File,
  opts: AudioConvertOptions,
  onProgress?: (pct: number, stage: string) => void,
): Promise<AudioConvertResult> {
  if (opts.engine === 'full') {
    const { convertWithFfmpeg } = await import('./audioFfmpeg');
    const { blob } = await convertWithFfmpeg(file, opts, onProgress);
    const durationSeconds = await probeDurationFallback(blob);
    return {
      blob,
      filename: buildOutputFilename(file.name, opts.format),
      sampleRate: opts.sampleRate === 'keep' ? 0 : opts.sampleRate,
      channels: opts.channels === 'mono' ? 1 : opts.channels === 'stereo' ? 2 : 0,
      durationSeconds,
      outputSize: blob.size,
    };
  }

  if (!isFormatSupportedByEngine(opts.format, 'fast')) {
    throw new Error(`${opts.format.toUpperCase()} requires the Full Engine. Switch Engine to Full Engine first.`);
  }

  onProgress?.(10, 'Reading audio file...');
  const arrayBuf = await file.arrayBuffer();
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new AudioCtx();

  let decoded: AudioBuffer;
  try {
    decoded = await ctx.decodeAudioData(arrayBuf.slice(0));
  } catch {
    await ctx.close().catch(() => {});
    throw new Error('Could not decode this file. Try MP3, WAV, M4A, AAC, OGG, FLAC, or WebM.');
  } finally {
    await ctx.close().catch(() => {});
  }

  onProgress?.(30, 'Processing audio...');
  const targetRate = opts.sampleRate === 'keep' ? decoded.sampleRate : opts.sampleRate;
  const resampled = await resampleBuffer(decoded, targetRate);

  let chData: Float32Array[] = [];
  for (let c = 0; c < resampled.numberOfChannels; c += 1) {
    chData.push(resampled.getChannelData(c).slice());
  }

  chData = sliceChannels(chData, resampled.sampleRate, opts.trimStartSec, opts.trimEndSec);
  chData = mixChannels(chData, opts.channels);
  if (opts.normalize) chData = normalizeChannels(chData, -1);

  const durationSeconds = (chData[0]?.length ?? 0) / resampled.sampleRate;
  let blob: Blob;

  if (opts.format === 'wav') {
    onProgress?.(70, 'Encoding WAV...');
    const wavBuf = encodeWavBuffer(chData, resampled.sampleRate, opts.wavBitDepth);
    blob = new Blob([wavBuf], { type: 'audio/wav' });
    onProgress?.(100, 'Done');
  } else {
    onProgress?.(45, 'Encoding MP3...');
    blob = await encodeMp3Blob(chData, resampled.sampleRate, opts.mp3Bitrate, (pct) => {
      onProgress?.(45 + Math.round(pct * 0.55), 'Encoding MP3...');
    });
  }

  return {
    blob,
    filename: buildOutputFilename(file.name, opts.format),
    sampleRate: resampled.sampleRate,
    channels: chData.length,
    durationSeconds,
    outputSize: blob.size,
  };
}
