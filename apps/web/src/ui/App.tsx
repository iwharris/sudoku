import { createSession, parseValues } from '@sudoku/core';
import { PUZZLES } from '@sudoku/core/puzzles';
import { useState } from 'react';
import { GameView } from './GameView';

export function App() {
    const [session] = useState(() => createSession(parseValues(PUZZLES.easy[0])));

    return <GameView session={session} />;
}
