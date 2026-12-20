import type { ThemeChoice } from '../game/settings';

/**
 * Forces Light or Dark on the page, or leaves the choice to the OS for System. theme.css reads
 * the attribute, and the script in index.html does the same before first paint.
 */
export function applyTheme(theme: ThemeChoice, root: HTMLElement = document.documentElement) {
    if (theme === 'system') root.removeAttribute('data-theme');
    else root.setAttribute('data-theme', theme);
}
