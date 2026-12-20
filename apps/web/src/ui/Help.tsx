import { Dialog } from './Dialog';
import styles from './Help.module.css';
import { ShortcutList } from './Shortcuts';

export function HelpButton({ onClick }: { onClick: () => void }) {
    return (
        <button type="button" aria-label="Help" className={styles.icon} onClick={onClick}>
            <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
                <circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" strokeWidth="2" />
                <path
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    d="M9.25 9.25a2.75 2.75 0 1 1 3.9 2.5c-.75.35-1.15.9-1.15 1.75v.5"
                />
                <circle cx="12" cy="17.25" r="1.25" fill="currentColor" />
            </svg>
        </button>
    );
}

interface HelpDialogProps {
    onOpenLessons: () => void;
    onClose: () => void;
}

/** Everything that explains the game, kept apart from Settings, which only changes it. */
export function HelpDialog({ onOpenLessons, onClose }: HelpDialogProps) {
    return (
        <Dialog title="Help" closeLabel="Done" onClose={onClose}>
            <div className={styles.item}>
                <button
                    type="button"
                    className={styles.action}
                    onClick={() => {
                        onClose();
                        onOpenLessons();
                    }}
                >
                    Lessons
                </button>
                <p className={styles.hint}>
                    Step-by-step walkthroughs of the techniques for solving a sudoku.
                </p>
            </div>
            {/* Collapsed, because most phones have no keyboard to use these with. */}
            <details className={styles.item}>
                <summary className={styles.summary}>Keyboard shortcuts</summary>
                <ShortcutList />
            </details>
        </Dialog>
    );
}
