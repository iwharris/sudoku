import type { Difficulty } from '@sudoku/core';
import { useState } from 'react';
import { DifficultyPicker } from './DifficultyPicker';
import { HelpButton, HelpDialog } from './Help';
import { SettingsButton } from './Settings';
import styles from './StartScreen.module.css';

interface StartScreenProps {
    onStart: (difficulty: Difficulty) => void;
    onLoadBoard: () => void;
    onOpenLessons: () => void;
    onOpenSettings: () => void;
}

export function StartScreen({
    onStart,
    onLoadBoard,
    onOpenLessons,
    onOpenSettings,
}: StartScreenProps) {
    const [helpOpen, setHelpOpen] = useState(false);
    return (
        <main className={styles.screen}>
            <div className={styles.icons}>
                <HelpButton onClick={() => setHelpOpen(true)} />
                <SettingsButton onClick={onOpenSettings} />
            </div>
            <h1 className={styles.title}>Sudoku</h1>
            <p className={styles.prompt}>Choose a difficulty to start.</p>
            <DifficultyPicker onPick={onStart} />
            <div className={styles.actions}>
                <button type="button" className={styles.secondary} onClick={onOpenLessons}>
                    Learn the techniques
                </button>
                <button type="button" className={styles.secondary} onClick={onLoadBoard}>
                    Load a test board
                </button>
            </div>
            {helpOpen && (
                <HelpDialog onOpenLessons={onOpenLessons} onClose={() => setHelpOpen(false)} />
            )}
        </main>
    );
}
