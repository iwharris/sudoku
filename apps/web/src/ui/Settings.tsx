import { useId } from 'react';
import { THEMES, type Settings, type ThemeChoice } from '../game/settings';
import { Dialog } from './Dialog';
import styles from './Settings.module.css';
import { ShortcutList } from './Shortcuts';

const THEME_NAMES: Record<ThemeChoice, string> = {
    light: 'Light',
    dark: 'Dark',
    system: 'System',
};

export function SettingsButton({ onClick }: { onClick: () => void }) {
    return (
        <button type="button" aria-label="Settings" className={styles.gear} onClick={onClick}>
            <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
                <path
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinejoin="round"
                    d="M10.3 2h3.4l.5 2.6 1.7.7 2.2-1.5 2.4 2.4-1.5 2.2.7 1.7 2.6.5v3.4l-2.6.5-.7 1.7 1.5 2.2-2.4 2.4-2.2-1.5-1.7.7-.5 2.6h-3.4l-.5-2.6-1.7-.7-2.2 1.5-2.4-2.4 1.5-2.2-.7-1.7L2 13.7v-3.4l2.6-.5.7-1.7-1.5-2.2 2.4-2.4 2.2 1.5 1.7-.7z"
                />
                <circle
                    cx="12"
                    cy="12"
                    r="3.25"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                />
            </svg>
        </button>
    );
}

interface SettingsDialogProps {
    settings: Settings;
    onChange: (change: Partial<Settings>) => void;
    onLoadBoard: () => void;
    onOpenLessons: () => void;
    onClose: () => void;
}

/** Each change applies at once, so there is only a Done button. */
export function SettingsDialog({
    settings,
    onChange,
    onLoadBoard,
    onOpenLessons,
    onClose,
}: SettingsDialogProps) {
    const name = useId();
    const autoNotesHint = useId();
    return (
        <Dialog title="Settings" closeLabel="Done" onClose={onClose}>
            <fieldset className={styles.setting}>
                <legend className={styles.legend}>Theme</legend>
                <div className={styles.segments}>
                    {THEMES.map((theme) => (
                        <label key={theme} className={styles.segment}>
                            <input
                                type="radio"
                                name={name}
                                value={theme}
                                checked={settings.theme === theme}
                                // The dialog starts on the current choice, not the first one.
                                data-autofocus={settings.theme === theme || undefined}
                                onChange={() => onChange({ theme })}
                            />
                            <span className={styles.label}>{THEME_NAMES[theme]}</span>
                        </label>
                    ))}
                </div>
            </fieldset>
            <div className={styles.setting}>
                <label className={styles.toggle}>
                    <span className={styles.toggleName}>Auto-fill notes</span>
                    <input
                        type="checkbox"
                        role="switch"
                        className={styles.switch}
                        aria-describedby={autoNotesHint}
                        checked={settings.autoNotes}
                        onChange={(event) => onChange({ autoNotes: event.target.checked })}
                    />
                </label>
                <p id={autoNotesHint} className={styles.hint}>
                    Shows every digit an empty cell can still hold. Your own notes come back when
                    you turn this off.
                </p>
            </div>
            {/* Collapsed, because most phones have no keyboard to use these with. */}
            <details className={styles.setting}>
                <summary className={styles.summary}>Keyboard shortcuts</summary>
                <ShortcutList />
            </details>
            <button
                type="button"
                className={styles.action}
                onClick={() => {
                    onClose();
                    onLoadBoard();
                }}
            >
                Load a test board
            </button>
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
        </Dialog>
    );
}
