import { useEffect, useMemo, useState } from 'react';
import { createWriter, type GameStorage } from './storage';

export type ThemeChoice = 'light' | 'dark' | 'system';

export const THEMES: readonly ThemeChoice[] = ['light', 'dark', 'system'];

export interface Settings {
    readonly theme: ThemeChoice;
    /** Whether notes show every possible digit, kept up to date, instead of the player's own. */
    readonly autoNotes: boolean;
}

export const DEFAULT_SETTINGS: Settings = { theme: 'system', autoNotes: false };

/** index.html reads this key too, to apply the theme before first paint. */
export const SETTINGS_KEY = 'sudoku.settings';

/** Each setting that can't be read, or that an older save lacks, gets its default. */
export function parseSettings(json: string | null): Settings {
    try {
        const saved: Partial<Record<keyof Settings, unknown>> = JSON.parse(json ?? 'null') ?? {};
        return {
            theme: THEMES.find((theme) => theme === saved.theme) ?? DEFAULT_SETTINGS.theme,
            autoNotes:
                typeof saved.autoNotes === 'boolean' ? saved.autoNotes : DEFAULT_SETTINGS.autoNotes,
        };
    } catch {
        return DEFAULT_SETTINGS;
    }
}

export interface SettingsState {
    /** Undefined while loading. */
    readonly settings: Settings | undefined;
    changeSettings(change: Partial<Settings>): void;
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
        changeSettings(change) {
            const next = { ...DEFAULT_SETTINGS, ...settings, ...change };
            setSettings(next);
            write(JSON.stringify(next));
        },
    };
}
