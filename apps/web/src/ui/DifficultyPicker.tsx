import { DIFFICULTIES, type Difficulty } from '@sudoku/core';
import styles from './DifficultyPicker.module.css';

export const DIFFICULTY_NAMES: Record<Difficulty, string> = {
    easy: 'Easy',
    medium: 'Medium',
    hard: 'Hard',
    advanced: 'Advanced',
};

export function DifficultyPicker({ onPick }: { onPick: (difficulty: Difficulty) => void }) {
    return (
        <div role="group" aria-label="Difficulty" className={styles.picker}>
            {DIFFICULTIES.map((difficulty) => (
                <button
                    key={difficulty}
                    type="button"
                    className={styles.choice}
                    onClick={() => onPick(difficulty)}
                >
                    {DIFFICULTY_NAMES[difficulty]}
                </button>
            ))}
        </div>
    );
}
