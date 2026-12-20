import type { GameStorage } from '../game/storage';

/** localStorage throws when it is full or blocked. Being async turns that into a rejection. */
export const browserStorage: GameStorage = {
    getItem: async (key) => localStorage.getItem(key),
    setItem: async (key, value) => localStorage.setItem(key, value),
    removeItem: async (key) => localStorage.removeItem(key),
};
