import { useEffect } from 'react';
import { useSettings } from '../game/settings';
import type { GameStorage } from '../game/storage';
import { useCurrentGame } from '../game/useCurrentGame';
import { applyTheme } from './applyTheme';
import { GameView } from './GameView';
import { StartScreen } from './StartScreen';

interface AppProps {
    storage: GameStorage;
    random?: () => number;
}

export function App({ storage, random }: AppProps) {
    const { game, saveFailed, startGame } = useCurrentGame(storage, random);
    const { settings, changeSettings } = useSettings(storage);
    const theme = settings?.theme;

    // Until settings load, the theme index.html applied before first paint stands.
    useEffect(() => {
        if (theme) applyTheme(theme);
    }, [theme]);

    if (game === undefined || settings === undefined) return null;
    if (game === null)
        return (
            <StartScreen
                onStart={startGame}
                settings={settings}
                onSettingsChange={changeSettings}
            />
        );
    return (
        // The key gives each game its own selection, notes mode and dialogs.
        <GameView
            key={game.puzzle}
            game={game}
            saveFailed={saveFailed}
            onStart={startGame}
            settings={settings}
            onSettingsChange={changeSettings}
        />
    );
}
