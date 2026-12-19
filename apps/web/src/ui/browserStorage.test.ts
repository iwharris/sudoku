import { afterEach, expect, it, jest } from '@jest/globals';
import { browserStorage } from './browserStorage';

afterEach(() => {
    jest.restoreAllMocks();
    localStorage.clear();
});

it('reads, writes and removes values in localStorage', async () => {
    expect(await browserStorage.getItem('key')).toBeNull();

    await browserStorage.setItem('key', 'value');
    expect(localStorage.getItem('key')).toBe('value');
    expect(await browserStorage.getItem('key')).toBe('value');

    await browserStorage.removeItem('key');
    expect(localStorage.getItem('key')).toBeNull();
});

it('rejects instead of throwing when localStorage is unavailable', async () => {
    jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
        throw new Error('QuotaExceededError');
    });

    await expect(browserStorage.setItem('key', 'value')).rejects.toThrow('QuotaExceededError');
});
