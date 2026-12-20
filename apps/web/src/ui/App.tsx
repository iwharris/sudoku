import type { GameStorage } from '../game/storage';
import { useCurrentGame } from '../game/useCurrentGame';
import { GameView } from './GameView';
import { StartScreen } from './StartScreen';

interface AppProps {
    storage: GameStorage;
    random?: () => number;
}

export function App({ storage, random }: AppProps) {
    const { game, saveFailed, startGame } = useCurrentGame(storage, random);

    if (game === undefined) return null;
    if (game === null) return <StartScreen onStart={startGame} />;
    // The key gives each game its own selection, notes mode and dialogs.
    return <GameView key={game.puzzle} game={game} saveFailed={saveFailed} onStart={startGame} />;
}
