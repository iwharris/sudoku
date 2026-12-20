import { useId, useLayoutEffect, useRef, type ReactNode } from 'react';
import styles from './Dialog.module.css';

interface DialogProps {
    title: string;
    closeLabel: string;
    onClose: () => void;
    children: ReactNode;
}

/** A modal that is open for as long as it is rendered. */
export function Dialog({ title, closeLabel, onClose, children }: DialogProps) {
    const dialog = useRef<HTMLDialogElement>(null);
    const titleId = useId();

    // A layout effect closes the dialog before it leaves the DOM, so focus returns to where it was.
    useLayoutEffect(() => {
        const element = dialog.current!;
        element.showModal();
        // showModal focuses the first control. A child marked data-autofocus can ask for focus instead.
        element.querySelector<HTMLElement>('[data-autofocus]')?.focus();
        return () => element.close();
    }, []);

    return (
        <dialog
            ref={dialog}
            aria-labelledby={titleId}
            className={styles.dialog}
            onCancel={(event) => {
                // Escape. Unmounting closes the dialog.
                event.preventDefault();
                onClose();
            }}
        >
            <h2 id={titleId} className={styles.title}>
                {title}
            </h2>
            {children}
            <button type="button" className={styles.close} onClick={onClose}>
                {closeLabel}
            </button>
        </dialog>
    );
}
