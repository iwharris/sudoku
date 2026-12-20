import { useEffect, useMemo, useState } from 'react';
import { createWriter, type GameStorage } from './storage';

export type ThemeChoice = 'light' | 'dark' | 'system';

export const THEMES: readonly ThemeChoice[] = ['light', 'dark', 'system'];

export interface Settings {
    readonly theme: ThemeChoice;
}

export const DEFAULT_SETTINGS: Settings = { theme: 'system' };

/** index.html reads this key too, to apply the theme before first paint. */
export const SETTINGS_KEY = 'sudoku.settings';

/** Settings that can't be read count as the defaults. */
export function parseSettings(json: string | null): Settings {
    try {
        const theme: unknown = JSON.parse(json ?? 'null')?.theme;
        return THEMES.includes(theme as ThemeChoice)
            ? { theme: theme as ThemeChoice }
            : DEFAULT_SETTINGS;
    } catch {
        return DEFAULT_SETTINGS;
    }
}

export interface SettingsState {
    /** Undefined while loading. */
    readonly settings: Settings | undefined;
    setTheme(theme: ThemeChoice): void;
}

/** Loads the player's settings and saves each change. */
export function useSettings(storage: GameStorage): SettingsState {
    const [settings, setSettings] = useState<Settings>();
    // A failed save is ignored: the choice still applies until the page closes.
    const write = useMemo(() => createWriter(storage, SETTINGS_KEY, () => {}), [storage]);

    useEffect(() => {
        let cancelled = false;
        storage.getItem(SETTINGS_KEY).then(
            (json) => !cancelled && setSettings(parseSettings(json)),
            () => !cancelled && setSettings(DEFAULT_SETTINGS)
        );
        return () => {
            cancelled = true;
        };
    }, [storage]);

    return {
        settings,
        setTheme(theme) {
            const next = { ...settings, theme };
            setSettings(next);
            write(JSON.stringify(next));
        },
    };
}
