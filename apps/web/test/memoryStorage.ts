import type { GameStorage } from '../src/game/storage';

/** A GameStorage backed by a Map, which tests can read and write directly. */
export function memoryStorage(entries = new Map<string, string>()): GameStorage {
    return {
        getItem: async (key) => entries.get(key) ?? null,
        setItem: async (key, value) => void entries.set(key, value),
        removeItem: async (key) => void entries.delete(key),
    };
}
