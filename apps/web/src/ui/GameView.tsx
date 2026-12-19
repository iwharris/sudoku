import type { GameSession } from '@sudoku/core';
import { useGame } from '../game/useGame';
import { Board } from './Board';
import { DigitPad } from './DigitPad';
import styles from './GameView.module.css';
import { Toolbar } from './Toolbar';
import { useKeyboard } from './useKeyboard';

export function GameView({ session }: { session: GameSession }) {
    const game = useGame(session);
    useKeyboard(game);

    return (
        <main className={styles.layout}>
            <h1 className={styles.title}>Sudoku</h1>
            <div className={styles.board}>
                <Board game={game} />
            </div>
            <div className={styles.controls}>
                <Toolbar game={game} />
                <DigitPad notes={game.notesMode} onDigit={game.enterDigit} />
            </div>
        </main>
    );
}
