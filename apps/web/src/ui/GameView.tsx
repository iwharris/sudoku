import type { Difficulty, GameSession } from '@sudoku/core';
import { useState } from 'react';
import type { Settings } from '../game/settings';
import { useGame } from '../game/useGame';
import { Board } from './Board';
import { Dialog } from './Dialog';
import { DIFFICULTY_NAMES, DifficultyPicker } from './DifficultyPicker';
import { DigitPad } from './DigitPad';
import styles from './GameView.module.css';
import { HintMessage } from './HintMessage';
import { HelpButton, HelpDialog } from './Help';
import { SettingsButton, SettingsDialog } from './Settings';
import { ShortcutsDialog } from './Shortcuts';
import { Toolbar } from './Toolbar';
import { useKeyboard } from './useKeyboard';

interface GameViewProps {
    /** A test board has no difficulty. */
    game: { readonly session: GameSession; readonly difficulty?: Difficulty };
    saveFailed: boolean;
    onStart: (difficulty: Difficulty) => void;
    settings: Settings;
    onSettingsChange: (change: Partial<Settings>) => void;
    onLoadBoard: () => void;
    onOpenLessons: () => void;
    onCloseTestBoard: () => void;
    /** Whether a dialog from outside this view is open over it. */
    covered: boolean;
}

export function GameView({
    game: { difficulty, session },
    saveFailed,
    onStart,
    settings,
    onSettingsChange,
    onLoadBoard,
    onOpenLessons,
    onCloseTestBoard,
    covered,
}: GameViewProps) {
    const game = useGame(session, settings.autoNotes);
    const [choosing, setChoosing] = useState(false);
    const [winSeen, setWinSeen] = useState(false);
    const [settingsOpen, setSettingsOpen] = useState(false);
    const [shortcutsOpen, setShortcutsOpen] = useState(false);
    const [helpOpen, setHelpOpen] = useState(false);
    const solved = game.status === 'solved';
    useKeyboard(game, {
        enabled: !covered && !choosing && !settingsOpen && !helpOpen && !shortcutsOpen && !solved,
        onShowShortcuts: () => setShortcutsOpen(true),
    });

    return (
        <main className={styles.layout}>
            <header className={styles.header}>
                <h1 className={styles.title}>Sudoku</h1>
                <span>{difficulty ? DIFFICULTY_NAMES[difficulty] : 'Test board'}</span>
                {difficulty ? (
                    <button type="button" className={styles.new} onClick={() => setChoosing(true)}>
                        New game
                    </button>
                ) : (
                    <button type="button" className={styles.new} onClick={onCloseTestBoard}>
                        Close
                    </button>
                )}
                <div className={styles.icons}>
                    <HelpButton onClick={() => setHelpOpen(true)} />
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
                    onLoadBoard={onLoadBoard}
                    onClose={() => setSettingsOpen(false)}
                />
            )}
            {helpOpen && (
                <HelpDialog onOpenLessons={onOpenLessons} onClose={() => setHelpOpen(false)} />
            )}
            {shortcutsOpen && <ShortcutsDialog onClose={() => setShortcutsOpen(false)} />}
            {solved && !winSeen && (
                <Dialog
                    title="Solved"
                    closeLabel="Look at the board"
                    onClose={() => setWinSeen(true)}
                >
                    {difficulty ? (
                        <>
                            <p>That’s the whole puzzle. Choose a difficulty to play another.</p>
                            <DifficultyPicker onPick={onStart} />
                        </>
                    ) : (
                        <p>That’s the whole test board.</p>
                    )}
                </Dialog>
            )}
        </main>
    );
}
