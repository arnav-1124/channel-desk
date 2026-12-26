export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

export function splitCsvTokens(raw: string): string[] {
  return Array.from(
    new Set(
      raw
        .split(/[,\n]/)
        .map((s) => s.trim())
        .filter(Boolean)
    )
  );
}

export function normalizeHashtag(raw: string): string {
  const clean = raw.trim().replace(/\s+/g, '');
  if (!clean) return '';
  return clean.startsWith('#') ? clean : `#${clean}`;
}

/** Strips Windows verbatim `\\?\` prefix returned by Rust canonicalize() for clean UI display. */
export function formatDisplayPath(raw: string): string {
  return raw.replace(/^\\\\\?\\/, '');
}
