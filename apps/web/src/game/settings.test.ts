import { describe, expect, it } from '@jest/globals';
import { act, renderHook, waitFor } from '@testing-library/react';
import { memoryStorage } from '../../test/memoryStorage';
import { parseSettings, SETTINGS_KEY, THEMES, useSettings } from './settings';
import type { GameStorage } from './storage';

describe('parseSettings', () => {
    it.each([null, '', 'not json', 'null', '[]', '{}', '{"theme":"blue"}', '{"theme":3}'])(
        'falls back to System for %p',
        (json) => {
            expect(parseSettings(json)).toEqual({ theme: 'system' });
        }
    );

    it.each(THEMES)('reads %s', (theme) => {
        expect(parseSettings(JSON.stringify({ theme }))).toEqual({ theme });
    });
});

describe('useSettings', () => {
    it('is undefined until loaded, then reads the saved theme', async () => {
        const storage = memoryStorage(new Map([[SETTINGS_KEY, '{"theme":"dark"}']]));
        const { result } = renderHook(() => useSettings(storage));

        expect(result.current.settings).toBeUndefined();
        await waitFor(() => expect(result.current.settings).toEqual({ theme: 'dark' }));
    });

    it('defaults to System when nothing is saved', async () => {
        const { result } = renderHook(() => useSettings(memoryStorage()));

        await waitFor(() => expect(result.current.settings).toEqual({ theme: 'system' }));
    });

    it('defaults to System when reading fails', async () => {
        const storage: GameStorage = { ...memoryStorage(), getItem: () => Promise.reject() };
        const { result } = renderHook(() => useSettings(storage));

        await waitFor(() => expect(result.current.settings).toEqual({ theme: 'system' }));
    });

    it('saves a new theme', async () => {
        const entries = new Map<string, string>();
        const { result } = renderHook(() => useSettings(memoryStorage(entries)));
        await waitFor(() => expect(result.current.settings).toBeDefined());

        act(() => result.current.setTheme('light'));

        expect(result.current.settings).toEqual({ theme: 'light' });
        await waitFor(() => expect(entries.get(SETTINGS_KEY)).toBe('{"theme":"light"}'));
    });

    it('keeps the new theme when saving fails', async () => {
        const storage: GameStorage = { ...memoryStorage(), setItem: () => Promise.reject() };
        const { result } = renderHook(() => useSettings(storage));
        await waitFor(() => expect(result.current.settings).toBeDefined());

        act(() => result.current.setTheme('dark'));

        expect(result.current.settings).toEqual({ theme: 'dark' });
    });
});
