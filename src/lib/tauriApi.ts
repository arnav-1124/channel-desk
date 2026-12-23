import { invoke } from '@tauri-apps/api/core';
import { open as openDialog } from '@tauri-apps/plugin-dialog';
import { revealItemInDir } from '@tauri-apps/plugin-opener';
import { WorkspaceScanSchema, type WorkspaceScan } from './schemas';

/** True only when running inside the native Tauri v2 desktop shell */
export function isTauriRuntime(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
}

/** Open the native OS folder picker (works across any local or cloud-synced drive) */
export async function pickWorkspaceFolder(): Promise<string | null> {
  if (!isTauriRuntime()) {
    throw new Error('Native folder picker requires running inside Tauri (`npm run tauri dev`).');
  }
  const selected = await openDialog({
    directory: true,
    multiple: false,
    title: 'Connect ChannelDesk Root Folder',
  });
  return typeof selected === 'string' ? selected : null;
}

/** Scan a connected root folder via the Rust backend and validate with Zod v4 */
export async function scanWorkspaceFolder(rootPath: string): Promise<WorkspaceScan> {
  if (!isTauriRuntime()) {
    throw new Error('Folder scanning runs through the Tauri Rust backend (`npm run tauri dev`).');
  }
  const raw = await invoke<unknown>('scan_workspace', { rootPath });
  return WorkspaceScanSchema.parse(raw);
}

/** Reveal any item folder directly inside OS File Explorer / Finder */
export async function revealFolder(targetPath: string): Promise<void> {
  if (!isTauriRuntime()) {
    throw new Error('Opening folders requires the Tauri desktop shell.');
  }
  await revealItemInDir(targetPath);
}
