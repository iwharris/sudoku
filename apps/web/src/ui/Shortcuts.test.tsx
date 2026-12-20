import { afterEach, describe, expect, it, jest } from '@jest/globals';
import { render, screen } from '@testing-library/react';
import { ShortcutList } from './Shortcuts';

const keysFor = (action: string) => screen.getByText(action).nextElementSibling;

afterEach(() => {
    jest.restoreAllMocks();
});

describe('ShortcutList', () => {
    it.each(['MacIntel', 'iPhone', 'iPad'])('shows the Command symbol on %s', (platform) => {
        jest.spyOn(navigator, 'platform', 'get').mockReturnValue(platform);
        render(<ShortcutList />);

        expect(keysFor('Undo')).toHaveTextContent(/^⌘\+Z$/);
        expect(keysFor('Redo')).toHaveTextContent(/^Shift\+⌘\+Z$/);
    });

    it.each(['Win32', 'Linux x86_64', 'Linux armv81', ''])('shows Ctrl on "%s"', (platform) => {
        jest.spyOn(navigator, 'platform', 'get').mockReturnValue(platform);
        render(<ShortcutList />);

        expect(keysFor('Undo')).toHaveTextContent(/^Ctrl\+Z$/);
        expect(keysFor('Redo')).toHaveTextContent(/^Ctrl\+Shift\+Z or Ctrl\+Y$/);
    });
});
