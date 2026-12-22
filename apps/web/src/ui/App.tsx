import { useEffect, useState } from 'react';
import { useSettings } from '../game/settings';
import type { GameStorage } from '../game/storage';
import { useCurrentGame } from '../game/useCurrentGame';
import { applyTheme } from './applyTheme';
import { GameView } from './GameView';
import { LessonList, LessonView } from './Lessons';
import { LoadBoardDialog } from './LoadBoardDialog';
import { SettingsDialog } from './Settings';
import { StartScreen } from './StartScreen';
import { useBoardLink } from './useBoardLink';
import { useLessonLink } from './useLessonLink';

interface AppProps {
    storage: GameStorage;
    random?: () => number;
}

export function App({ storage, random }: AppProps) {
    const { game, saveFailed, startGame } = useCurrentGame(storage, random);
    const { settings, changeSettings } = useSettings(storage);
    const { link, openBoard, closeBoard } = useBoardLink();
    const { lessonLink, openLessons, openLesson, closeLessons } = useLessonLink();
    const [loadingBoard, setLoadingBoard] = useState(false);
    const [settingsOpen, setSettingsOpen] = useState(false);
    const theme = settings?.theme;

    // Until settings load, the theme index.html applied before first paint stands.
    useEffect(() => {
        if (theme) applyTheme(theme);
    }, [theme]);

    if (game === undefined || settings === undefined) return null;

    // A link that can't be read opens the dialog too, which says what is wrong with it.
    const unreadable = link && !link.session ? link.text : null;
    const loadBoardOpen = !lessonLink && (loadingBoard || unreadable !== null);
    const covered = settingsOpen || loadBoardOpen;
    const shared = {
        onLoadBoard: () => setLoadingBoard(true),
        onOpenLessons: openLessons,
        onOpenSettings: () => setSettingsOpen(true),
    };

    return (
        <>
            {/* Lessons cover whatever was open, which stays as it was for when they close. */}
            {lessonLink ? (
                lessonLink.lesson ? (
                    <LessonView
                        key={lessonLink.lesson.slug}
                        lesson={lessonLink.lesson}
                        covered={covered}
                        onOpen={openLesson}
                        onList={openLessons}
                        onOpenSettings={shared.onOpenSettings}
                    />
                ) : (
                    <LessonList
                        onOpen={openLesson}
                        onClose={closeLessons}
                        onOpenSettings={shared.onOpenSettings}
                    />
                )
            ) : link?.session ? (
                // The player's own game stays as it was, loaded and saved, until this closes.
                <GameView
                    key={`test-${link.id}`}
                    game={{ session: link.session }}
                    saveFailed={false}
                    autoNotes={settings.autoNotes}
                    covered={covered}
                    onStart={startGame}
                    onCloseTestBoard={closeBoard}
                    {...shared}
                />
            ) : game ? (
                // The key gives each game its own selection, notes mode and dialogs.
                <GameView
                    key={game.puzzle}
                    game={game}
                    saveFailed={saveFailed}
                    autoNotes={settings.autoNotes}
                    covered={covered}
                    onStart={startGame}
                    onCloseTestBoard={closeBoard}
                    {...shared}
                />
            ) : (
                <StartScreen onStart={startGame} {...shared} />
            )}
            {settingsOpen && (
                <SettingsDialog
                    settings={settings}
                    onChange={changeSettings}
                    onClose={() => setSettingsOpen(false)}
                />
            )}
            {loadBoardOpen && (
                <LoadBoardDialog
                    key={unreadable}
                    unreadable={unreadable}
                    onLoad={(text) => {
                        setLoadingBoard(false);
                        openBoard(text);
                    }}
                    onClose={() => {
                        setLoadingBoard(false);
                        if (unreadable !== null) closeBoard();
                    }}
                />
            )}
        </>
    );
}
