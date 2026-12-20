import { createSessionFrom, parsePosition, type GameSession } from '@sudoku/core';
import { useEffect, useState } from 'react';

const PREFIX = '#board=';

export interface BoardLink {
    /** Changes each time a board is opened, even if it is the same one again. */
    readonly id: number;
    readonly text: string;
    /** Null if the text isn't a board. */
    readonly session: GameSession | null;
}

/**
 * The test board in the page's address, such as `#board=53..7….:436`. The address holds how the
 * board started, not the moves since, so reloading starts it over. It is a fragment rather than a
 * query so that the server never sees it.
 */
export function useBoardLink() {
    const [link, setLink] = useState(() => readLink(null));

    useEffect(() => {
        // Covers Back and Forward, and a link pasted over this one, which doesn't reload the page.
        const onHashChange = () => setLink(readLink);
        window.addEventListener('hashchange', onHashChange);
        return () => window.removeEventListener('hashchange', onHashChange);
    }, []);

    return {
        link,
        openBoard(text: string) {
            navigate(PREFIX + encodeURIComponent(text.trim()));
            setLink(readLink);
        },
        closeBoard() {
            navigate('');
            setLink(null);
        },
    };
}

/** pushState doesn't fire hashchange, so the caller updates the state itself. */
function navigate(hash: string) {
    const { pathname, search } = window.location;
    window.history.pushState(null, '', pathname + search + hash);
}

function readLink(previous: BoardLink | null): BoardLink | null {
    const { hash } = window.location;
    if (!hash.startsWith(PREFIX)) return null;
    const text = decode(hash.slice(PREFIX.length));
    return { id: (previous?.id ?? 0) + 1, text, session: startSession(text) };
}

function startSession(text: string): GameSession | null {
    try {
        return createSessionFrom(parsePosition(text));
    } catch {
        return null;
    }
}

function decode(text: string): string {
    try {
        return decodeURIComponent(text);
    } catch {
        // A stray %. Showing it as it is lets the player see what is wrong.
        return text;
    }
}
