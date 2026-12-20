/// <reference types="node" />
import { describe, expect, it, jest } from '@jest/globals';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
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

    it.each<ThemeChoice>(['light', 'dark', 'system'])(
        'starts with focus on the current theme, %s',
        (theme) => {
            openDialog(theme);

            expect(screen.getByRole('radio', { checked: true })).toHaveFocus();
        }
    );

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
