import { HelpButton } from './Help';
import { SettingsButton } from './Settings';
import styles from './Header.module.css';

export interface HeaderAction {
    readonly label: string;
    readonly onClick: () => void;
}

interface HeaderProps {
    title: string;
    subtitle?: string;
    /** Hide the subtitle on narrow phones where the title and controls need the width. */
    hideSubtitleWhenNarrow?: boolean;
    action?: HeaderAction;
    onHelp?: () => void;
    onSettings: () => void;
    className?: string;
}

export function Header({
    title,
    subtitle,
    hideSubtitleWhenNarrow = false,
    action,
    onHelp,
    onSettings,
    className,
}: HeaderProps) {
    return (
        <header className={className ? `${styles.header} ${className}` : styles.header}>
            <h1 className={styles.title}>{title}</h1>
            {subtitle && (
                <span
                    className={
                        hideSubtitleWhenNarrow
                            ? `${styles.subtitle} ${styles.hideNarrow}`
                            : styles.subtitle
                    }
                >
                    {subtitle}
                </span>
            )}
            {action && (
                <button type="button" className={styles.action} onClick={action.onClick}>
                    {action.label}
                </button>
            )}
            <div className={styles.icons}>
                {onHelp && <HelpButton onClick={onHelp} />}
                <SettingsButton onClick={onSettings} />
            </div>
        </header>
    );
}
