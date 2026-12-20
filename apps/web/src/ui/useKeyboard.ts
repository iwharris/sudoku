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
export function useKeyboard(game: Game) {
    const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
        if (event.ctrlKey || event.metaKey || event.altKey) return;
        if (handleKey(game, event.key)) event.preventDefault();
    });

    useEffect(() => {
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, []);
}

function handleKey(game: Game, key: string): boolean {
    const direction = ARROWS[key];
    const digit = Number(key);
    if (direction) game.moveSelection(direction);
    else if (isDigit(digit)) game.enterDigit(digit);
    else if (key === 'Backspace' || key === 'Delete') game.erase();
    else return false;
    return true;
}
