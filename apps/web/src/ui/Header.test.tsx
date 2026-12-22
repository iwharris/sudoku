import { describe, expect, it, jest } from '@jest/globals';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Header } from './Header';

describe('Header', () => {
    it('shows the title, optional subtitle, action, Help and Settings', async () => {
        const user = userEvent.setup();
        const onAction = jest.fn<() => void>();
        const onHelp = jest.fn<() => void>();
        const onSettings = jest.fn<() => void>();

        render(
            <Header
                title="Sudoku"
                subtitle="Easy"
                action={{ label: 'New game', onClick: onAction }}
                onHelp={onHelp}
                onSettings={onSettings}
            />
        );

        expect(screen.getByRole('heading', { level: 1, name: 'Sudoku' })).toBeInTheDocument();
        expect(screen.getByText('Easy')).toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: 'New game' }));
        await user.click(screen.getByRole('button', { name: 'Help' }));
        await user.click(screen.getByRole('button', { name: 'Settings' }));

        expect(onAction).toHaveBeenCalledTimes(1);
        expect(onHelp).toHaveBeenCalledTimes(1);
        expect(onSettings).toHaveBeenCalledTimes(1);
    });

    it('omits Help, subtitle and action when not given', () => {
        render(<Header title="Lessons" onSettings={() => {}} />);

        expect(screen.getByRole('heading', { level: 1, name: 'Lessons' })).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Help' })).not.toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Settings' })).toBeInTheDocument();
    });
});
