import { DIGITS, type Digit } from '@sudoku/core';
import styles from './DigitPad.module.css';

interface DigitPadProps {
    /** Shows the digits in pencil. */
    notes: boolean;
    onDigit: (digit: Digit) => void;
}

export function DigitPad({ notes, onDigit }: DigitPadProps) {
    return (
        <div role="group" aria-label="Digits" className={styles.pad}>
            {DIGITS.map((digit) => (
                <button
                    key={digit}
                    type="button"
                    className={notes ? `${styles.key} ${styles.pencil}` : styles.key}
                    onClick={() => onDigit(digit)}
                >
                    {digit}
                </button>
            ))}
        </div>
    );
}
