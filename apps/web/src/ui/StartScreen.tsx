import type { Difficulty } from '@sudoku/core';
import { useState } from 'react';
import type { Settings } from '../game/settings';
import { DifficultyPicker } from './DifficultyPicker';
import { SettingsButton, SettingsDialog } from './Settings';
import styles from './StartScreen.module.css';

interface StartScreenProps {
    onStart: (difficulty: Difficulty) => void;
    settings: Settings;
    onSettingsChange: (change: Partial<Settings>) => void;
    onLoadBoard: () => void;
    onOpenLessons: () => void;
}

export function StartScreen({
    onStart,
    settings,
    onSettingsChange,
    onLoadBoard,
    onOpenLessons,
}: StartScreenProps) {
    const [settingsOpen, setSettingsOpen] = useState(false);
    return (
        <main className={styles.screen}>
            <div className={styles.settings}>
                <SettingsButton onClick={() => setSettingsOpen(true)} />
            </div>
            <h1 className={styles.title}>Sudoku</h1>
            <p className={styles.prompt}>Choose a difficulty to start.</p>
            <DifficultyPicker onPick={onStart} />
            <button type="button" className={styles.lessons} onClick={onOpenLessons}>
                Learn the techniques
            </button>
            {settingsOpen && (
                <SettingsDialog
                    settings={settings}
                    onChange={onSettingsChange}
                    onLoadBoard={onLoadBoard}
                    onOpenLessons={onOpenLessons}
                    onClose={() => setSettingsOpen(false)}
                />
            )}
        </main>
    );
}
