import { describe, expect, it, jest } from '@jest/globals';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HelpButton, HelpDialog } from './Help';

const openDialog = () => {
    const onOpenLessons = jest.fn<() => void>();
    const onClose = jest.fn<() => void>();
    render(<HelpDialog onOpenLessons={onOpenLessons} onClose={onClose} />);
    return { onOpenLessons, onClose };
};

describe('HelpDialog', () => {
    it('closes and opens the lessons', async () => {
        const { onOpenLessons, onClose } = openDialog();

        await userEvent.setup().click(screen.getByRole('button', { name: 'Lessons' }));

        expect(onClose).toHaveBeenCalled();
        expect(onOpenLessons).toHaveBeenCalled();
    });

    it('lists the keyboard shortcuts in a section that starts collapsed', async () => {
        openDialog();
        expect(screen.getByText('Toggle a note')).not.toBeVisible();

        await userEvent.setup().click(screen.getByText('Keyboard shortcuts'));

        expect(screen.getByText('Toggle a note')).toBeVisible();
        expect(screen.getByText('Shift+1–9')).toBeVisible();
    });

    it('closes with Done', async () => {
        const { onClose, onOpenLessons } = openDialog();

        await userEvent.setup().click(screen.getByRole('button', { name: 'Done' }));

        expect(onClose).toHaveBeenCalled();
        expect(onOpenLessons).not.toHaveBeenCalled();
    });
});

describe('HelpButton', () => {
    it('is labelled for screen readers', async () => {
        const onClick = jest.fn<() => void>();
        render(<HelpButton onClick={onClick} />);

        await userEvent.setup().click(screen.getByRole('button', { name: 'Help' }));

        expect(onClick).toHaveBeenCalled();
    });
});
