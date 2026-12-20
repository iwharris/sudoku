import { Fragment } from 'react';
import { Dialog } from './Dialog';
import styles from './Shortcuts.module.css';

/** Each entry is an action and the key combinations that do it. Keep in step with useKeyboard. */
const SHORTCUTS: readonly (readonly [action: string, keys: readonly string[]])[] = [
    ['Move', ['Arrow keys']],
    ['Enter a digit', ['1–9']],
    ['Toggle a note', ['Shift+1–9']],
    ['Notes mode on or off', ['N', 'Space']],
    ['Erase', ['Backspace', 'Delete']],
    ['Undo', ['Ctrl/Cmd+Z']],
    ['Redo', ['Shift+Ctrl/Cmd+Z', 'Ctrl+Y']],
    ['Clear the selection', ['Esc']],
    ['Show this list', ['?']],
];

export function ShortcutsDialog({ onClose }: { onClose: () => void }) {
    return (
        <Dialog title="Keyboard shortcuts" closeLabel="Done" onClose={onClose}>
            <ShortcutList />
        </Dialog>
    );
}

export function ShortcutList() {
    return (
        <dl className={styles.list}>
            {SHORTCUTS.map(([action, keys]) => (
                <div key={action} className={styles.shortcut}>
                    <dt>{action}</dt>
                    <dd className={styles.keys}>
                        {keys.map((combination, index) => (
                            <Fragment key={combination}>
                                {index > 0 && ' or '}
                                <kbd className={styles.key}>{combination}</kbd>
                            </Fragment>
                        ))}
                    </dd>
                </div>
            ))}
        </dl>
    );
}
