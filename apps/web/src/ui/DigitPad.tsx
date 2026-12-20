import { DIGITS, HOUSES, type Digit, type Values } from '@sudoku/core';
import styles from './DigitPad.module.css';

interface DigitPadProps {
    values: Values;
    /** Shows the digits in pencil. */
    notes: boolean;
    onDigit: (digit: Digit) => void;
}

export function DigitPad({ values, notes, onDigit }: DigitPadProps) {
    return (
        <div role="group" aria-label="Digits" className={styles.pad}>
            {DIGITS.map((digit) => {
                const finished = isFinished(values, digit);
                return (
                    <button
                        key={digit}
                        type="button"
                        className={notes ? `${styles.key} ${styles.pencil}` : styles.key}
                        data-finished={finished || undefined}
                        aria-description={finished ? 'All placed' : undefined}
                        onClick={() => onDigit(digit)}
                    >
                        {digit}
                    </button>
                );
            })}
        </div>
    );
}

/** Whether every row, column and box holds the digit. Nine that conflict leave some without it. */
function isFinished(values: Values, digit: Digit): boolean {
    return HOUSES.every(({ cells }) => cells.some((cell) => values[cell] === digit));
}
