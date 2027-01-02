import { describe, expect, it } from 'vitest';
import { buildZipUint8Array, crc32 } from '../zipBuilder';

describe('zipBuilder zero-dep archive creator', () => {
  it('computes standard IEEE CRC32 accurately', () => {
    const bytes = new TextEncoder().encode('123456789');
    expect(crc32(bytes)).toBe(0xcbf43926);
  });

  it('produces valid store-mode ZIP headers and deduplicates filenames', () => {
    const data = new TextEncoder().encode('hello');
    const zip = buildZipUint8Array([
      { name: 'track.mp3', data },
      { name: 'track.mp3', data },
    ]);
    const view = new DataView(zip.buffer, zip.byteOffset, zip.byteLength);
    expect(view.getUint32(0, true)).toBe(0x04034b50); // Local header
    const text = new TextDecoder().decode(zip);
    expect(text).toContain('track.mp3');
    expect(text).toContain('track-2.mp3');
    expect(view.getUint32(zip.length - 22, true)).toBe(0x06054b50); // EOCD
    expect(view.getUint16(zip.length - 12, true)).toBe(2); // 2 entries
  });
});
