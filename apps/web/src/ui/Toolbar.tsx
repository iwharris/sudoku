import type { Game } from '../game/useGame';
import styles from './Toolbar.module.css';

export function Toolbar({ game }: { game: Game }) {
    return (
        <div role="group" aria-label="Tools" className={styles.toolbar}>
            <button type="button" className={styles.tool} onClick={game.erase}>
                Erase
            </button>
        </div>
    );
}
