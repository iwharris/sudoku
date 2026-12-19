import { DIGITS } from '@sudoku/core';
import styles from './App.module.css';

export function App() {
    return (
        <main className={styles.app}>
            <h1>Sudoku</h1>
            <p>The board is on its way.</p>
            <p aria-hidden="true">{DIGITS.join(' ')}</p>
        </main>
    );
}
