import type { Game } from '../game/useGame';
import styles from './Toolbar.module.css';

export function Toolbar({ game }: { game: Game }) {
    return (
        <div role="group" aria-label="Tools" className={styles.toolbar}>
            <button
                type="button"
                className={styles.tool}
                disabled={!game.canUndo}
                onClick={game.undo}
            >
                Undo
            </button>
            <button
                type="button"
                className={styles.tool}
                disabled={!game.canRedo}
                onClick={game.redo}
            >
                Redo
            </button>
            <button type="button" className={styles.tool} onClick={game.erase}>
                Erase
            </button>
            <button
                type="button"
                className={styles.tool}
                aria-pressed={game.notesMode}
                onClick={game.toggleNotesMode}
            >
                Notes
            </button>
            <button type="button" className={styles.tool} onClick={game.showHint}>
                Hint
            </button>
        </div>
    );
}
