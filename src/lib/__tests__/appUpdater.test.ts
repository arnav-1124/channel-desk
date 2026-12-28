import { describe, expect, it } from 'vitest';
import { compareSemver, pickWindowsInstaller } from '../appUpdater';

describe('appUpdater', () => {
  it('compares semantic versions accurately including multi-digit segments', () => {
    expect(compareSemver('1.1.0', '1.2.0')).toBe(-1);
    expect(compareSemver('v1.2.0', '1.10.0')).toBe(-1);
    expect(compareSemver('1.1.0', 'v1.1.0')).toBe(0);
    expect(compareSemver('2.0.0', '1.9.9')).toBe(1);
    expect(compareSemver('1.1.0', '1.1.1-beta.1')).toBe(-1);
  });

  it('prefers NSIS setup.exe installer over msi when both exist', () => {
    const assets = [
      { name: 'ChannelDesk_1.2.0_x64_en-US.msi', size: 4800000, browser_download_url: 'https://example.com/app.msi' },
      { name: 'ChannelDesk_1.2.0_x64-setup.exe', size: 3400000, browser_download_url: 'https://example.com/setup.exe' },
    ];
    expect(pickWindowsInstaller(assets)?.name).toBe('ChannelDesk_1.2.0_x64-setup.exe');
    expect(pickWindowsInstaller([assets[0]])?.name).toBe('ChannelDesk_1.2.0_x64_en-US.msi');
    expect(pickWindowsInstaller([])).toBeNull();
  });
});
