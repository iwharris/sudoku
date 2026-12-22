/// <reference types="node" />
import { describe, expect, it, jest } from '@jest/globals';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DEFAULT_SETTINGS, type Settings, type ThemeChoice } from '../game/settings';
import { SettingsButton, SettingsDialog } from './Settings';

const openDialog = (settings: Partial<Settings> = {}) => {
    const onChange = jest.fn<(change: Partial<Settings>) => void>();
    const onClose = jest.fn<() => void>();
    render(
        <SettingsDialog
            settings={{ ...DEFAULT_SETTINGS, ...settings }}
            onChange={onChange}
            onClose={onClose}
        />
    );
    return { onChange, onClose };
};

describe('SettingsDialog', () => {
    it('shows the current theme as checked', () => {
        openDialog({ theme: 'dark' });

        const group = screen.getByRole('group', { name: 'Theme' });
        expect(within(group).getByRole('radio', { name: 'Dark' })).toBeChecked();
        expect(within(group).getByRole('radio', { name: 'Light' })).not.toBeChecked();
        expect(within(group).getByRole('radio', { name: 'System' })).not.toBeChecked();
    });

    it.each<ThemeChoice>(['light', 'dark', 'system'])(
        'starts with focus on the current theme, %s',
        (theme) => {
            openDialog({ theme });

            expect(screen.getByRole('radio', { checked: true })).toHaveFocus();
        }
    );

    it('reports a new theme', async () => {
        const { onChange } = openDialog({ theme: 'system' });

        await userEvent.setup().click(screen.getByRole('radio', { name: 'Light' }));

        expect(onChange).toHaveBeenCalledWith({ theme: 'light' });
    });

    it.each([true, false])('switches auto-fill notes when it is %s', async (autoNotes) => {
        const { onChange } = openDialog({ autoNotes });
        const toggle = screen.getByRole<HTMLInputElement>('switch', { name: 'Auto-fill notes' });
        expect(toggle.checked).toBe(autoNotes);
        expect(toggle).toHaveAccessibleDescription(/every digit an empty cell can still hold/);

        await userEvent.setup().click(toggle);

        expect(onChange).toHaveBeenCalledWith({ autoNotes: !autoNotes });
    });

    it('has no help items, which are under Help', () => {
        openDialog();

        expect(screen.queryByText('Keyboard shortcuts')).not.toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Lessons' })).not.toBeInTheDocument();
    });

    it('has no Load a test board action, which lives under New game', () => {
        openDialog();

        expect(screen.queryByRole('region', { name: 'Developer' })).not.toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Load a test board' })).not.toBeInTheDocument();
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

describe('Settings.module.css', () => {
    const css = readFileSync(join(__dirname, 'Settings.module.css'), 'utf8');

    // :has() is missing from browsers before 2024, which would show no selected option.
    it('marks the selected option without :has()', () => {
        expect(css).not.toContain(':has(');
        expect(css).toMatch(/input:checked \+ \.label \{[^}]*background: var\(--pencil\)/);
    });

    // High Contrast mode replaces backgrounds, so the selection needs system colours.
    it('marks the selected option in forced-colors mode', () => {
        expect(css).toMatch(
            /@media \(forced-colors: active\) \{\s*\.segment input:checked \+ \.label \{[^}]*Highlight/
        );
    });
});
