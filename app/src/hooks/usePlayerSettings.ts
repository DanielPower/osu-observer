import { useCallback, useEffect, useState } from "react";

export type PlayerSettings = {
  musicVolume: number;
  effectsVolume: number;
  backgroundDim: number;
  playbackSpeed: number;
  useBeatmapComboColors: boolean;
  cursorAnalysis: boolean;
  /** Skin id from skins.json; an id that no longer exists falls back to DEFAULT_SKIN. */
  skin: string;
};

export const DEFAULT_SKIN = "varv";

// The bundled "default" skin is always ingested, so it's the last resort if DEFAULT_SKIN isn't.
export function resolveSkin(id: string, skins: { id: string }[]): string {
  return [id, DEFAULT_SKIN].find((candidate) => skins.some((s) => s.id === candidate)) ?? "default";
}

export const DEFAULT_PLAYER_SETTINGS: PlayerSettings = {
  musicVolume: 0.5,
  effectsVolume: 0.5,
  backgroundDim: 0.5,
  playbackSpeed: 1,
  useBeatmapComboColors: true,
  cursorAnalysis: false,
  skin: DEFAULT_SKIN,
};

export const PLAYBACK_SPEEDS = [0.25, 0.5, 0.75, 1, 1.5, 2];

const STORAGE_KEY = "observer:player-settings";

/** Settings that only last for the replay being watched: never stored, always off when a replay opens. */
type SessionSettings = Pick<PlayerSettings, "cursorAnalysis">;
type StoredSettings = Omit<PlayerSettings, keyof SessionSettings>;

function toStored({ cursorAnalysis: _cursorAnalysis, ...stored }: PlayerSettings): StoredSettings {
  return stored;
}

function readStoredSettings(): PlayerSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PLAYER_SETTINGS;
    // Older versions stored cursorAnalysis; it's dropped so analysis starts off.
    const stored = toStored({
      ...DEFAULT_PLAYER_SETTINGS,
      ...(JSON.parse(raw) as Partial<PlayerSettings>),
    });
    return { ...DEFAULT_PLAYER_SETTINGS, ...stored };
  } catch {
    return DEFAULT_PLAYER_SETTINGS;
  }
}

// Settings start at the defaults so the server render matches, then load from storage after mount.
// Cursor analysis is never stored; the viewer turns it off whenever a different replay opens.
export function usePlayerSettings() {
  const [settings, setSettings] = useState(DEFAULT_PLAYER_SETTINGS);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setSettings(readStoredSettings());
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(toStored(settings)));
    } catch {
      // Storage can be unavailable (private mode, blocked site data); settings then last for the page.
    }
  }, [settings, loaded]);

  const update = useCallback(
    (patch: Partial<PlayerSettings>) => setSettings((prev) => ({ ...prev, ...patch })),
    [],
  );
  const reset = () => setSettings(DEFAULT_PLAYER_SETTINGS);

  return { settings, loaded, update, reset };
}
