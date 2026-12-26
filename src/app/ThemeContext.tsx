import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  THEME_PRESETS,
  applyThemeTokensToDocument,
  type ThemeMode,
  type ThemePreset,
  type ThemeTokenKey,
  type ThemeTokens,
} from '@/lib/themeEngine';

interface StoredTheme {
  mode: ThemeMode;
  presetId: string;
  light: ThemeTokens;
  dark: ThemeTokens;
  customPresets: ThemePreset[];
}

const STORAGE_KEY = 'channeldesk.theme.v2';

function loadStoredTheme(): StoredTheme {
  const fallback = THEME_PRESETS[0];
  const base: StoredTheme = {
    mode: 'dark',
    presetId: fallback.id,
    light: { ...fallback.light },
    dark: { ...fallback.dark },
    customPresets: [],
  };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY) ?? window.localStorage.getItem('channeldesk.theme.v1');
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<StoredTheme>;
    const customPresets = Array.isArray(parsed.customPresets)
      ? parsed.customPresets
          .filter((p) => p && typeof p.id === 'string' && typeof p.name === 'string' && p.light && p.dark)
          .map((p) => ({
            ...p,
            custom: true,
            light: { ...fallback.light, ...p.light },
            dark: { ...fallback.dark, ...p.dark },
          }))
      : [];
    return {
      mode: parsed.mode === 'light' ? 'light' : 'dark',
      presetId: typeof parsed.presetId === 'string' ? parsed.presetId : fallback.id,
      light: { ...fallback.light, ...(parsed.light ?? {}) },
      dark: { ...fallback.dark, ...(parsed.dark ?? {}) },
      customPresets,
    };
  } catch {
    return base;
  }
}

interface ThemeContextValue {
  mode: ThemeMode;
  presetId: string;
  activeTokens: ThemeTokens;
  lightTokens: ThemeTokens;
  darkTokens: ThemeTokens;
  allPresets: ThemePreset[];
  customPresets: ThemePreset[];
  toggleMode: () => void;
  setMode: (mode: ThemeMode) => void;
  selectPreset: (presetId: string) => void;
  saveCustomPreset: (name: string) => ThemePreset | null;
  deleteCustomPreset: (presetId: string) => void;
  updateToken: (key: ThemeTokenKey, value: string, targetMode?: ThemeMode) => void;
  applyImportedTokens: (tokens: Partial<ThemeTokens>, targetMode: ThemeMode) => void;
  resetTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<StoredTheme>(loadStoredTheme);

  const activeTokens = state.mode === 'dark' ? state.dark : state.light;
  const allPresets = useMemo(
    () => [...THEME_PRESETS, ...state.customPresets],
    [state.customPresets],
  );

  useEffect(() => {
    applyThemeTokensToDocument(state.mode, activeTokens);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch { /* ignore storage errors */ }
  }, [state, activeTokens]);

  const toggleMode = useCallback(() => {
    setState((s) => ({ ...s, mode: s.mode === 'dark' ? 'light' : 'dark' }));
  }, []);

  const setMode = useCallback((mode: ThemeMode) => {
    setState((s) => ({ ...s, mode }));
  }, []);

  const selectPreset = useCallback((presetId: string) => {
    setState((s) => {
      const preset = [...THEME_PRESETS, ...s.customPresets].find((p) => p.id === presetId);
      if (!preset) return s;
      return {
        ...s,
        presetId: preset.id,
        light: { ...preset.light },
        dark: { ...preset.dark },
      };
    });
  }, []);

  const saveCustomPreset = useCallback((rawName: string): ThemePreset | null => {
    const name = rawName.trim();
    if (!name) return null;
    const id = `custom-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString(36)}`;
    let created: ThemePreset | null = null;
    setState((s) => {
      created = {
        id,
        name,
        custom: true,
        light: { ...s.light },
        dark: { ...s.dark },
      };
      return {
        ...s,
        presetId: id,
        customPresets: [...s.customPresets, created],
      };
    });
    return created;
  }, []);

  const deleteCustomPreset = useCallback((presetId: string) => {
    setState((s) => {
      const nextCustom = s.customPresets.filter((p) => p.id !== presetId);
      const fallbackId = s.presetId === presetId ? THEME_PRESETS[0].id : s.presetId;
      return { ...s, presetId: fallbackId, customPresets: nextCustom };
    });
  }, []);

  const updateToken = useCallback((key: ThemeTokenKey, value: string, targetMode?: ThemeMode) => {
    setState((s) => {
      const m = targetMode ?? s.mode;
      // Keep typography/spacing synced across light & dark for consistency
      if (key === 'font-sans' || key === 'font-mono' || key === 'font-size' || key === 'line-height' || key === 'letter-spacing' || key === 'spacing' || key === 'radius') {
        return {
          ...s,
          presetId: 'custom',
          light: { ...s.light, [key]: value },
          dark: { ...s.dark, [key]: value },
        };
      }
      return {
        ...s,
        presetId: 'custom',
        [m]: { ...s[m], [key]: value },
      };
    });
  }, []);

  const applyImportedTokens = useCallback((tokens: Partial<ThemeTokens>, targetMode: ThemeMode) => {
    setState((s) => ({
      ...s,
      presetId: 'custom',
      mode: targetMode,
      [targetMode]: { ...s[targetMode], ...tokens },
    }));
  }, []);

  const resetTheme = useCallback(() => {
    const base = THEME_PRESETS[0];
    setState((s) => ({
      ...s,
      mode: 'dark',
      presetId: base.id,
      light: { ...base.light },
      dark: { ...base.dark },
    }));
  }, []);

  return (
    <ThemeContext.Provider
      value={{
        mode: state.mode,
        presetId: state.presetId,
        activeTokens,
        lightTokens: state.light,
        darkTokens: state.dark,
        allPresets,
        customPresets: state.customPresets,
        toggleMode,
        setMode,
        selectPreset,
        saveCustomPreset,
        deleteCustomPreset,
        updateToken,
        applyImportedTokens,
        resetTheme,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider');
  return ctx;
}
