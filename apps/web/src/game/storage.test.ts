import { describe, expect, it, jest } from '@jest/globals';
import { memoryStorage } from '../../test/memoryStorage';
import { createWriter, type GameStorage } from './storage';

const settle = () => new Promise((resolve) => setTimeout(resolve));

describe('createWriter', () => {
    it('starts writing at once, so closing the page straight after a move loses nothing', () => {
        const entries = new Map<string, string>();

        createWriter(memoryStorage(entries), 'key', () => {})('one');

        expect(entries.get('key')).toBe('one');
    });

    it('removes the value when given null', async () => {
        const entries = new Map([['key', 'one']]);

        createWriter(memoryStorage(entries), 'key', () => {})(null);
        await settle();

        expect(entries.has('key')).toBe(false);
    });

    it('waits for a slow write, then stores only the latest value', async () => {
        const written: string[] = [];
        const finish: (() => void)[] = [];
        const slow: GameStorage = {
            ...memoryStorage(),
            setItem: (_, value) =>
                new Promise((resolve) => {
                    written.push(value);
                    finish.push(resolve);
                }),
        };
        const write = createWriter(slow, 'key', () => {});

        write('one');
        write('two');
        write('three');
        expect(written).toEqual(['one']);

        finish[0]();
        await settle();
        expect(written).toEqual(['one', 'three']);
    });

    it('reports failures and keeps working', async () => {
        const setItem = jest
            .fn<GameStorage['setItem']>()
            .mockRejectedValueOnce(new Error('full'))
            .mockResolvedValue(undefined);
        const onResult = jest.fn();
        const write = createWriter({ ...memoryStorage(), setItem }, 'key', onResult);

        write('one');
        await settle();
        write('two');
        await settle();

        expect(onResult.mock.calls).toEqual([[false], [true]]);
    });
});
