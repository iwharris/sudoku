import { Fragment } from 'react';
import { Dialog } from './Dialog';
import styles from './Shortcuts.module.css';

type Shortcut = readonly [action: string, keys: readonly string[]];

/** Each entry is an action and the key combinations that do it. Keep in step with useKeyboard. */
const shortcutsFor = (apple: boolean): readonly Shortcut[] => [
    ['Move', ['Arrow keys']],
    ['Enter a digit', ['1–9']],
    ['Toggle a note', ['Shift+1–9']],
    ['Notes mode on or off', ['N', 'Space']],
    ['Erase', ['Backspace', 'Delete']],
    ['Undo', [apple ? '⌘+Z' : 'Ctrl+Z']],
    ['Redo', apple ? ['Shift+⌘+Z'] : ['Ctrl+Shift+Z', 'Ctrl+Y']],
    ['Clear the selection', ['Esc']],
    ['Show this list', ['?']],
];

/**
 * Whether the shortcut key is Cmd rather than Ctrl. Browsers don't report the keyboard itself, so
 * this goes by the OS. `platform` is deprecated, but its replacement is missing from Safari and
 * Firefox. An iPad reports itself as a Mac. A wrong guess only changes the labels: both keys work.
 */
const isApple = () => /^(Mac|iP)/.test(navigator.platform);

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
            {shortcutsFor(isApple()).map(([action, keys]) => (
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
