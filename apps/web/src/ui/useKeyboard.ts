import { isDigit } from '@sudoku/core';
import { useEffect, useEffectEvent } from 'react';
import type { Direction } from '../game/navigation';
import type { Game } from '../game/useGame';

const ARROWS: Partial<Record<string, Direction>> = {
    ArrowUp: 'up',
    ArrowDown: 'down',
    ArrowLeft: 'left',
    ArrowRight: 'right',
};

/** Listens on the window, so keys work before anything has focus and after using a button. */
export function useKeyboard(game: Game, enabled: boolean) {
    const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
        if (!enabled || event.altKey) return;
        const handled =
            event.ctrlKey || event.metaKey
                ? handleShortcut(game, event)
                : handleKey(game, event.key);
        if (handled) event.preventDefault();
    });

    useEffect(() => {
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, []);
}

function handleShortcut(game: Game, { key, shiftKey }: KeyboardEvent): boolean {
    if (key.toLowerCase() !== 'z') return false;
    if (shiftKey) game.redo();
    else game.undo();
    return true;
}

function handleKey(game: Game, key: string): boolean {
    const direction = ARROWS[key];
    const digit = Number(key);
    if (direction) game.moveSelection(direction);
    else if (isDigit(digit)) game.enterDigit(digit);
    else if (key === 'Backspace' || key === 'Delete') game.erase();
    else if (key === 'n' || key === 'N') game.toggleNotesMode();
    else return false;
    return true;
}
