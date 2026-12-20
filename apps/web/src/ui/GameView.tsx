import type { Difficulty } from '@sudoku/core';
import { useState } from 'react';
import type { Settings } from '../game/settings';
import type { ActiveGame } from '../game/useCurrentGame';
import { useGame } from '../game/useGame';
import { Board } from './Board';
import { Dialog } from './Dialog';
import { DIFFICULTY_NAMES, DifficultyPicker } from './DifficultyPicker';
import { DigitPad } from './DigitPad';
import styles from './GameView.module.css';
import { HintMessage } from './HintMessage';
import { SettingsButton, SettingsDialog } from './Settings';
import { ShortcutsDialog } from './Shortcuts';
import { Toolbar } from './Toolbar';
import { useKeyboard } from './useKeyboard';

interface GameViewProps {
    game: ActiveGame;
    saveFailed: boolean;
    onStart: (difficulty: Difficulty) => void;
    settings: Settings;
    onSettingsChange: (change: Partial<Settings>) => void;
}

export function GameView({
    game: { difficulty, session },
    saveFailed,
    onStart,
    settings,
    onSettingsChange,
}: GameViewProps) {
    const game = useGame(session, settings.autoNotes);
    const [choosing, setChoosing] = useState(false);
    const [winSeen, setWinSeen] = useState(false);
    const [settingsOpen, setSettingsOpen] = useState(false);
    const [shortcutsOpen, setShortcutsOpen] = useState(false);
    const solved = game.status === 'solved';
    useKeyboard(game, {
        enabled: !choosing && !settingsOpen && !shortcutsOpen && !solved,
        onShowShortcuts: () => setShortcutsOpen(true),
    });

    return (
        <main className={styles.layout}>
            <header className={styles.header}>
                <h1 className={styles.title}>Sudoku</h1>
                <span>{DIFFICULTY_NAMES[difficulty]}</span>
                <button type="button" className={styles.new} onClick={() => setChoosing(true)}>
                    New game
                </button>
                <div className={styles.settings}>
                    <SettingsButton onClick={() => setSettingsOpen(true)} />
                </div>
            </header>
            <div className={styles.board}>
                <Board game={game} />
            </div>
            <fieldset
                disabled={solved}
                className={styles.controls}
                // A click leaves focus on the cell, so Space afterwards does not press the button again.
                onMouseDown={(event) => event.preventDefault()}
            >
                <Toolbar game={game} />
                <DigitPad
                    values={game.board.values}
                    notes={game.notesMode}
                    onDigit={game.enterDigit}
                />
                <HintMessage hint={game.hint} />
            </fieldset>
            {saveFailed && (
                <p role="status" className={styles.warning}>
                    This browser isn’t saving your progress. Closing the page will lose this game.
                </p>
            )}
            {choosing && (
                <Dialog
                    title="New game"
                    closeLabel={solved ? 'Cancel' : 'Keep playing'}
                    onClose={() => setChoosing(false)}
                >
                    <p>
                        {solved
                            ? 'Choose a difficulty.'
                            : 'Choose a difficulty. This replaces your current game.'}
                    </p>
                    <DifficultyPicker onPick={onStart} />
                </Dialog>
            )}
            {settingsOpen && (
                <SettingsDialog
                    settings={settings}
                    onChange={onSettingsChange}
                    onClose={() => setSettingsOpen(false)}
                />
            )}
            {shortcutsOpen && <ShortcutsDialog onClose={() => setShortcutsOpen(false)} />}
            {solved && !winSeen && (
                <Dialog
                    title="Solved"
                    closeLabel="Look at the board"
                    onClose={() => setWinSeen(true)}
                >
                    <p>That’s the whole puzzle. Choose a difficulty to play another.</p>
                    <DifficultyPicker onPick={onStart} />
                </Dialog>
            )}
        </main>
    );
}
