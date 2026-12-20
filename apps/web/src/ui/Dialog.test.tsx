import { describe, expect, it, jest } from '@jest/globals';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Dialog } from './Dialog';

const openDialog = () => {
    const onClose = jest.fn<() => void>();
    render(
        <Dialog title="Paused" closeLabel="Resume" onClose={onClose}>
            <p>Take a break.</p>
        </Dialog>
    );
    // The dialog element itself is the target only for presses on the backdrop.
    return {
        onClose,
        backdrop: screen.getByRole('dialog'),
        content: screen.getByText('Take a break.'),
    };
};

describe('Dialog', () => {
    it('closes with its close button', async () => {
        const { onClose } = openDialog();

        await userEvent.setup().click(screen.getByRole('button', { name: 'Resume' }));

        expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('closes on a click or tap outside it', async () => {
        const { onClose, backdrop } = openDialog();

        await userEvent.setup().click(backdrop);

        expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('stays open on a click inside it', async () => {
        const { onClose, content } = openDialog();

        await userEvent.setup().click(content);

        expect(onClose).not.toHaveBeenCalled();
    });

    it('stays open when a press starts inside and ends outside', async () => {
        const { onClose, backdrop, content } = openDialog();

        await userEvent
            .setup()
            .pointer([
                { keys: '[MouseLeft>]', target: content },
                { target: backdrop },
                { keys: '[/MouseLeft]', target: backdrop },
            ]);

        expect(onClose).not.toHaveBeenCalled();
    });

    it('stays open when a press starts outside and ends inside', async () => {
        const { onClose, backdrop, content } = openDialog();

        await userEvent
            .setup()
            .pointer([
                { keys: '[MouseLeft>]', target: backdrop },
                { target: content },
                { keys: '[/MouseLeft]', target: content },
            ]);

        expect(onClose).not.toHaveBeenCalled();
    });
});
