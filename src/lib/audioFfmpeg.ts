import type { AudioConvertOptions, AudioOutputFormat } from './audioConverter';

const CORE_BASE_URL = 'https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.13.0/dist/esm';

const MIME_BY_FORMAT: Record<AudioOutputFormat, string> = {
  wav: 'audio/wav',
  mp3: 'audio/mpeg',
  m4a: 'audio/mp4',
  ogg: 'audio/ogg',
  opus: 'audio/opus',
  flac: 'audio/flac',
};

let ffmpegPromise: Promise<import('@ffmpeg/ffmpeg').FFmpeg> | null = null;

async function getFfmpegInstance(onProgress?: (pct: number, stage: string) => void) {
  if (!ffmpegPromise) {
    ffmpegPromise = (async () => {
      onProgress?.(5, 'Downloading Full Engine (one-time ~30 MB)...');
      const [{ FFmpeg }, { toBlobURL }] = await Promise.all([
        import('@ffmpeg/ffmpeg'),
        import('@ffmpeg/util'),
      ]);
      const instance = new FFmpeg();
      const [coreURL, wasmURL] = await Promise.all([
        toBlobURL(`${CORE_BASE_URL}/ffmpeg-core.js`, 'text/javascript'),
        toBlobURL(`${CORE_BASE_URL}/ffmpeg-core.wasm`, 'application/wasm'),
      ]);
      onProgress?.(28, 'Starting local audio engine...');
      await instance.load({ coreURL, wasmURL });
      return instance;
    })().catch((err) => {
      ffmpegPromise = null;
      throw err;
    });
  }
  return ffmpegPromise;
}

/**
 * Pure ffmpeg CLI arg builder - ALWAYS strips metadata & encoder tags
 * (`-map_metadata -1 -fflags +bitexact -vn`) so output files contain ZERO watermarks or traces.
 */
export function buildFfmpegAudioArgs(
  inputName: string,
  outputName: string,
  opts: AudioConvertOptions,
): string[] {
  const args: string[] = [];

  if (opts.trimStartSec !== null && Number.isFinite(opts.trimStartSec) && opts.trimStartSec > 0) {
    args.push('-ss', String(opts.trimStartSec));
  }
  args.push('-i', inputName);

  if (
    opts.trimEndSec !== null &&
    Number.isFinite(opts.trimEndSec) &&
    opts.trimEndSec > 0 &&
    (opts.trimStartSec === null || opts.trimEndSec > opts.trimStartSec)
  ) {
    args.push('-to', String(opts.trimEndSec));
  }

  // Strip video tracks, strip ALL metadata, disable encoder headers/traces
  args.push('-vn', '-map_metadata', '-1', '-fflags', '+bitexact', '-flags:a', '+bitexact');

  if (opts.normalize) {
    args.push('-af', 'loudnorm=I=-16:TP=-1:LRA=11');
  }

  if (opts.sampleRate !== 'keep') {
    args.push('-ar', String(opts.sampleRate));
  }

  if (opts.channels === 'mono') {
    args.push('-ac', '1');
  } else if (opts.channels === 'stereo') {
    args.push('-ac', '2');
  }

  switch (opts.format) {
    case 'wav':
      args.push('-c:a', opts.wavBitDepth === 24 ? 'pcm_s24le' : 'pcm_s16le');
      break;
    case 'mp3':
      args.push('-c:a', 'libmp3lame', '-b:a', `${opts.mp3Bitrate}k`, '-write_xing', '0', '-id3v2_version', '0');
      break;
    case 'm4a':
      args.push('-c:a', 'aac', '-b:a', `${opts.mp3Bitrate}k`, '-movflags', '+faststart');
      break;
    case 'ogg':
      args.push('-c:a', 'libvorbis', '-b:a', `${opts.mp3Bitrate}k`);
      break;
    case 'opus':
      args.push('-c:a', 'libopus', '-b:a', `${Math.min(opts.mp3Bitrate, 192)}k`);
      break;
    case 'flac':
      args.push('-c:a', 'flac', '-compression_level', '5');
      break;
  }

  args.push(outputName);
  return args;
}

export async function convertWithFfmpeg(
  file: File,
  opts: AudioConvertOptions,
  onProgress?: (pct: number, stage: string) => void,
): Promise<{ blob: Blob; mime: string }> {
  const ff = await getFfmpegInstance(onProgress);
  const { fetchFile } = await import('@ffmpeg/util');

  const safeExt = file.name.match(/(\.[A-Za-z0-9]{1,6})$/)?.[1]?.toLowerCase() ?? '.bin';
  const inputName = `in_${Date.now()}${safeExt}`;
  const outName = `out_${Date.now()}.${opts.format}`;

  const progressHandler = ({ progress }: { progress: number }) => {
    const pct = Math.max(0, Math.min(100, Math.round(progress * 100)));
    onProgress?.(35 + Math.round(pct * 0.62), `Converting to ${opts.format.toUpperCase()}...`);
  };
  ff.on('progress', progressHandler);

  try {
    onProgress?.(32, 'Loading file into local engine...');
    await ff.writeFile(inputName, await fetchFile(file));

    const args = buildFfmpegAudioArgs(inputName, outName, opts);
    const code = await ff.exec(args);
    if (code !== 0) {
      throw new Error(`Could not convert this file to ${opts.format.toUpperCase()}. Try another format or input file.`);
    }

    const raw = await ff.readFile(outName);
    const bytes = raw instanceof Uint8Array ? new Uint8Array(raw) : new TextEncoder().encode(String(raw));
    const mime = MIME_BY_FORMAT[opts.format];
    onProgress?.(100, 'Done');
    return { blob: new Blob([bytes], { type: mime }), mime };
  } finally {
    ff.off('progress', progressHandler);
    await ff.deleteFile(inputName).catch(() => {});
    await ff.deleteFile(outName).catch(() => {});
  }
}
