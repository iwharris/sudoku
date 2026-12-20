import { isDigit, type Digit } from '@sudoku/core';
import { useEffect, useEffectEvent } from 'react';
import type { Direction } from '../game/navigation';
import type { Game } from '../game/useGame';

const ARROWS: Partial<Record<string, Direction>> = {
    ArrowUp: 'up',
    ArrowDown: 'down',
    ArrowLeft: 'left',
    ArrowRight: 'right',
};

interface KeyboardOptions {
    enabled: boolean;
    onShowShortcuts: () => void;
}

/**
 * Listens on the window, so keys work before anything has focus and after using a button.
 * ShortcutsDialog lists these keys for the player.
 */
export function useKeyboard(game: Game, { enabled, onShowShortcuts }: KeyboardOptions) {
    const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
        if (!enabled || event.altKey) return;
        const handled =
            event.ctrlKey || event.metaKey
                ? handleShortcut(game, event)
                : handleKey(game, event, onShowShortcuts);
        if (handled) event.preventDefault();
    });

    useEffect(() => {
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, []);
}

function handleShortcut(game: Game, { key, ctrlKey, shiftKey }: KeyboardEvent): boolean {
    const letter = key.toLowerCase();
    if (letter === 'z' && !shiftKey) game.undo();
    // Cmd+Y opens the history in macOS browsers, so only Ctrl+Y redoes.
    else if (letter === 'z' || (letter === 'y' && ctrlKey && !shiftKey)) game.redo();
    else return false;
    return true;
}

function handleKey(game: Game, event: KeyboardEvent, onShowShortcuts: () => void): boolean {
    const { key, shiftKey } = event;
    const direction = ARROWS[key];
    const digit = digitOf(event);
    if (direction) game.moveSelection(direction);
    else if (digit && shiftKey) game.toggleNote(digit);
    else if (digit) game.enterDigit(digit);
    else if (key === 'Backspace' || key === 'Delete') game.erase();
    else if (key === 'n' || key === 'N') game.toggleNotesMode();
    else if (key === ' ' && !isButton(event.target)) game.toggleNotesMode();
    else if (key === 'Escape' && game.selected !== null) game.clearSelection();
    else if (key === '?') onShowShortcuts();
    else return false;
    return true;
}

/**
 * Reads the number row by position, because the character depends on Shift and the layout: Shift+1
 * is `!` on a US keyboard, and French ones type digits only with Shift. Other keys, such as the
 * numeric keypad, go by character.
 */
function digitOf({ code, key }: KeyboardEvent): Digit | undefined {
    const digit = Number(/^Digit(\d)$/.exec(code)?.[1] ?? key);
    return isDigit(digit) ? digit : undefined;
}

/** Space presses a focused button, so it has to keep doing that for people who tab to one. */
function isButton(target: EventTarget | null): boolean {
    return target instanceof HTMLButtonElement;
}
