import { describe, expect, it, jest } from '@jest/globals';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ThemeChoice } from '../game/settings';
import { SettingsButton, SettingsDialog } from './Settings';

const openDialog = (theme: ThemeChoice = 'system') => {
    const onThemeChange = jest.fn<(theme: ThemeChoice) => void>();
    const onClose = jest.fn<() => void>();
    render(<SettingsDialog settings={{ theme }} onThemeChange={onThemeChange} onClose={onClose} />);
    return { onThemeChange, onClose };
};

describe('SettingsDialog', () => {
    it('shows the current theme as checked', () => {
        openDialog('dark');

        const group = screen.getByRole('group', { name: 'Theme' });
        expect(within(group).getByRole('radio', { name: 'Dark' })).toBeChecked();
        expect(within(group).getByRole('radio', { name: 'Light' })).not.toBeChecked();
        expect(within(group).getByRole('radio', { name: 'System' })).not.toBeChecked();
    });

    it('reports a new theme', async () => {
        const { onThemeChange } = openDialog('system');

        await userEvent.setup().click(screen.getByRole('radio', { name: 'Light' }));

        expect(onThemeChange).toHaveBeenCalledWith('light');
    });

    it('closes with Done', async () => {
        const { onClose } = openDialog();

        await userEvent.setup().click(screen.getByRole('button', { name: 'Done' }));

        expect(onClose).toHaveBeenCalled();
    });
});

describe('SettingsButton', () => {
    it('is labelled for screen readers', async () => {
        const onClick = jest.fn<() => void>();
        render(<SettingsButton onClick={onClick} />);

        await userEvent.setup().click(screen.getByRole('button', { name: 'Settings' }));

        expect(onClick).toHaveBeenCalled();
    });
});
