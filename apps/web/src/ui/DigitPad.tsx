import { DIGITS, type Digit } from '@sudoku/core';
import styles from './DigitPad.module.css';

export function DigitPad({ onDigit }: { onDigit: (digit: Digit) => void }) {
    return (
        <div role="group" aria-label="Digits" className={styles.pad}>
            {DIGITS.map((digit) => (
                <button
                    key={digit}
                    type="button"
                    className={styles.key}
                    onClick={() => onDigit(digit)}
                >
                    {digit}
                </button>
            ))}
        </div>
    );
}
