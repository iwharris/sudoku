import type { Difficulty } from '@sudoku/core';
import { DifficultyPicker } from './DifficultyPicker';
import styles from './StartScreen.module.css';

export function StartScreen({ onStart }: { onStart: (difficulty: Difficulty) => void }) {
    return (
        <main className={styles.screen}>
            <h1 className={styles.title}>Sudoku</h1>
            <p className={styles.prompt}>Choose a difficulty to start.</p>
            <DifficultyPicker onPick={onStart} />
        </main>
    );
}
