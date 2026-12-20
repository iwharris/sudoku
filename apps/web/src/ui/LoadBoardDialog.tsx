import { parsePosition } from '@sudoku/core';
import { useId, useState } from 'react';
import { Dialog } from './Dialog';
import styles from './LoadBoardDialog.module.css';

interface LoadBoardDialogProps {
    /** Text from a link that isn't a board, to correct. */
    unreadable: string | null;
    onLoad: (text: string) => void;
    onClose: () => void;
}

export function LoadBoardDialog({ unreadable, onLoad, onClose }: LoadBoardDialogProps) {
    const [text, setText] = useState(unreadable ?? '');
    const [error, setError] = useState(() => (unreadable === null ? null : findError(unreadable)));
    const hintId = useId();
    const errorId = useId();

    return (
        <Dialog title="Load a test board" closeLabel="Cancel" onClose={onClose}>
            <form
                onSubmit={(event) => {
                    event.preventDefault();
                    const problem = findError(text);
                    setError(problem);
                    if (problem === null) onLoad(text);
                }}
            >
                <label>
                    <span className={styles.label}>Board</span>
                    <textarea
                        className={styles.text}
                        rows={5}
                        data-autofocus
                        autoCapitalize="off"
                        autoComplete="off"
                        spellCheck={false}
                        aria-invalid={error !== null}
                        aria-describedby={error === null ? hintId : `${errorId} ${hintId}`}
                        value={text}
                        onChange={(event) => setText(event.target.value)}
                    />
                </label>
                {error !== null && (
                    <p id={errorId} role="alert" className={styles.error}>
                        {error}
                    </p>
                )}
                <p id={hintId} className={styles.hint}>
                    81 cells, with a dot for each empty one and + before a placed digit. End with a
                    colon to fill in notes, then list any to remove: 436 is 4 at row 3, column 6.
                    Your current game is kept.
                </p>
                <button type="submit" className={styles.load}>
                    Load
                </button>
            </form>
        </Dialog>
    );
}

function findError(text: string): string | null {
    try {
        parsePosition(text);
        return null;
    } catch (error) {
        return (error as Error).message;
    }
}
