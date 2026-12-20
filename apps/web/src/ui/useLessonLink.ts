import { useEffect, useRef, useState } from 'react';
import { LESSONS, type Lesson } from '../game/lessons';
import { navigate, onHashChange } from './address';

const PREFIX = '#learn';

/** Where the address puts the player among the lessons, if anywhere. */
export interface LessonLink {
    /** Null for the list of lessons. */
    readonly lesson: Lesson | null;
}

/**
 * `#learn` for the list of lessons, `#learn/<slug>` for one. A slug that names no lesson opens the
 * list. Like a test board, a lesson leaves the player's own game as it was.
 */
export function useLessonLink() {
    const [link, setLink] = useState(readLink);
    // Closing returns to the screen the lessons opened from, such as a test board.
    const returnTo = useRef('');

    useEffect(() => onHashChange(() => setLink(readLink())), []);

    const go = (hash: string) => {
        navigate(hash);
        setLink(readLink());
    };
    return {
        lessonLink: link,
        openLessons() {
            if (!readLink()) returnTo.current = window.location.hash;
            go(PREFIX);
        },
        openLesson: (lesson: Lesson) => go(`${PREFIX}/${lesson.slug}`),
        closeLessons: () => go(returnTo.current),
    };
}

function readLink(): LessonLink | null {
    const { hash } = window.location;
    if (hash !== PREFIX && !hash.startsWith(`${PREFIX}/`)) return null;
    const slug = hash.slice(PREFIX.length + 1);
    return { lesson: LESSONS.find((lesson) => lesson.slug === slug) ?? null };
}
