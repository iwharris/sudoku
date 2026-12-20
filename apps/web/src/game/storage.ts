/** Where games are saved. React Native's AsyncStorage already has this shape. */
export interface GameStorage {
    getItem(key: string): Promise<string | null>;
    setItem(key: string, value: string): Promise<void>;
    removeItem(key: string): Promise<void>;
}

/**
 * Returns a function that stores a value, or removes it when given null. Writes run one at a
 * time, so a slow one can't overwrite a newer one, and values replaced while waiting are skipped.
 */
export function createWriter(
    storage: GameStorage,
    key: string,
    onResult: (saved: boolean) => void
): (value: string | null) => void {
    let next: { value: string | null } | null = null;
    let writing = false;

    async function flush() {
        writing = true;
        while (next) {
            const { value } = next;
            next = null;
            try {
                await (value === null ? storage.removeItem(key) : storage.setItem(key, value));
                onResult(true);
            } catch {
                onResult(false);
            }
        }
        writing = false;
    }

    return (value) => {
        next = { value };
        if (!writing) void flush();
    };
}
