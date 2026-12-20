import { describe, expect, it } from '@jest/globals';
import { act, renderHook, waitFor } from '@testing-library/react';
import { memoryStorage } from '../../test/memoryStorage';
import { DEFAULT_SETTINGS, parseSettings, SETTINGS_KEY, THEMES, useSettings } from './settings';
import type { GameStorage } from './storage';

describe('parseSettings', () => {
    it.each([null, '', 'not json', 'null', '[]', '{}', '{"theme":"blue"}', '{"theme":3}'])(
        'falls back to System for %p',
        (json) => {
            expect(parseSettings(json)).toEqual(DEFAULT_SETTINGS);
        }
    );

    it.each(THEMES)('reads %s', (theme) => {
        expect(parseSettings(JSON.stringify({ theme }))).toEqual({ ...DEFAULT_SETTINGS, theme });
    });

    it('reads auto-fill notes', () => {
        expect(parseSettings('{"autoNotes":true}').autoNotes).toBe(true);
    });

    it('keeps the settings it can read when another is bad', () => {
        expect(parseSettings('{"theme":"blue","autoNotes":true}')).toEqual({
            theme: 'system',
            autoNotes: true,
        });
        expect(parseSettings('{"theme":"dark","autoNotes":"yes"}')).toEqual({
            theme: 'dark',
            autoNotes: false,
        });
    });
});

describe('useSettings', () => {
    it('is undefined until loaded, then reads the saved theme', async () => {
        const storage = memoryStorage(new Map([[SETTINGS_KEY, '{"theme":"dark"}']]));
        const { result } = renderHook(() => useSettings(storage));

        expect(result.current.settings).toBeUndefined();
        await waitFor(() =>
            expect(result.current.settings).toEqual({ ...DEFAULT_SETTINGS, theme: 'dark' })
        );
    });

    it('defaults to System when nothing is saved', async () => {
        const { result } = renderHook(() => useSettings(memoryStorage()));

        await waitFor(() => expect(result.current.settings).toEqual(DEFAULT_SETTINGS));
    });

    it('defaults to System when reading fails', async () => {
        const storage: GameStorage = { ...memoryStorage(), getItem: () => Promise.reject() };
        const { result } = renderHook(() => useSettings(storage));

        await waitFor(() => expect(result.current.settings).toEqual(DEFAULT_SETTINGS));
    });

    it('saves a new theme', async () => {
        const entries = new Map<string, string>();
        const { result } = renderHook(() => useSettings(memoryStorage(entries)));
        await waitFor(() => expect(result.current.settings).toBeDefined());

        act(() => result.current.changeSettings({ theme: 'light' }));

        expect(result.current.settings).toEqual({ ...DEFAULT_SETTINGS, theme: 'light' });
        await waitFor(() =>
            expect(parseSettings(entries.get(SETTINGS_KEY)!)).toEqual(result.current.settings)
        );
    });

    it('changes one setting without resetting the others', async () => {
        const { result } = renderHook(() => useSettings(memoryStorage()));
        await waitFor(() => expect(result.current.settings).toBeDefined());

        act(() => result.current.changeSettings({ theme: 'dark' }));
        act(() => result.current.changeSettings({ autoNotes: true }));

        expect(result.current.settings).toEqual({ theme: 'dark', autoNotes: true });
    });

    it('keeps the new theme when saving fails', async () => {
        const storage: GameStorage = { ...memoryStorage(), setItem: () => Promise.reject() };
        const { result } = renderHook(() => useSettings(storage));
        await waitFor(() => expect(result.current.settings).toBeDefined());

        act(() => result.current.changeSettings({ theme: 'dark' }));

        expect(result.current.settings).toEqual({ ...DEFAULT_SETTINGS, theme: 'dark' });
    });
});
