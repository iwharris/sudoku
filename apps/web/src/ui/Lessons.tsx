import { useEffect, useMemo, useState } from 'react';
import {
    LESSON_LEVELS,
    LESSONS,
    walkThrough,
    type Lesson,
    type LessonLevel,
} from '../game/lessons';
import { LessonBoard } from './LessonBoard';
import styles from './Lessons.module.css';

const LEVEL_NAMES: Record<LessonLevel, string> = {
    easy: 'Easy',
    moderate: 'Moderate',
    advanced: 'Advanced',
};

interface LessonListProps {
    onOpen: (lesson: Lesson) => void;
    onClose: () => void;
}

export function LessonList({ onOpen, onClose }: LessonListProps) {
    return (
        <main className={styles.list}>
            <header className={styles.header}>
                <h1 className={styles.title}>Lessons</h1>
                <button type="button" className={styles.link} onClick={onClose}>
                    Close
                </button>
            </header>
            <p className={styles.lead}>Each lesson walks through one technique on a real board.</p>
            {LESSON_LEVELS.map((level) => {
                const lessons = LESSONS.filter((lesson) => lesson.level === level);
                return (
                    <section key={level} aria-label={LEVEL_NAMES[level]} className={styles.level}>
                        <h2 className={styles.levelName}>{LEVEL_NAMES[level]}</h2>
                        {lessons.length > 0 ? (
                            <ul className={styles.lessons}>
                                {lessons.map((lesson) => (
                                    <li key={lesson.slug}>
                                        <button
                                            type="button"
                                            className={styles.lesson}
                                            onClick={() => onOpen(lesson)}
                                        >
                                            <span className={styles.lessonTitle}>
                                                {lesson.title}
                                            </span>
                                            <span className={styles.summary}>{lesson.summary}</span>
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <p className={styles.soon}>Coming soon.</p>
                        )}
                    </section>
                );
            })}
        </main>
    );
}

interface LessonViewProps {
    lesson: Lesson;
    onOpen: (lesson: Lesson) => void;
    onList: () => void;
}

/** Previous and Next, or the arrow keys, step through the example one frame at a time. */
export function LessonView({ lesson, onOpen, onList }: LessonViewProps) {
    const { board, frames } = useMemo(() => walkThrough(lesson), [lesson]);
    const [index, setIndex] = useState(0);
    const last = frames.length - 1;
    const following = LESSONS[LESSONS.indexOf(lesson) + 1];

    useEffect(() => {
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.altKey || event.ctrlKey || event.metaKey) return;
            if (event.key === 'ArrowRight') setIndex((current) => Math.min(current + 1, last));
            else if (event.key === 'ArrowLeft') setIndex((current) => Math.max(current - 1, 0));
            else return;
            event.preventDefault();
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [last]);

    return (
        <main className={styles.layout}>
            <header className={styles.header}>
                <h1 className={styles.title}>{lesson.title}</h1>
                <span>{LEVEL_NAMES[lesson.level]}</span>
                <button type="button" className={styles.link} onClick={onList}>
                    All lessons
                </button>
            </header>
            <LessonBoard key={index} board={board} frame={frames[index]} />
            <div className={styles.controls}>
                <p role="status" aria-label="Explanation" className={styles.text}>
                    {frames[index].text}
                </p>
                <div className={styles.steps}>
                    <button
                        type="button"
                        className={styles.step}
                        disabled={index === 0}
                        onClick={() => setIndex(index - 1)}
                    >
                        Previous
                    </button>
                    <span className={styles.progress}>
                        {index + 1} of {frames.length}
                    </span>
                    {index < last ? (
                        <button
                            type="button"
                            className={styles.step}
                            onClick={() => setIndex(index + 1)}
                        >
                            Next
                        </button>
                    ) : following ? (
                        <button
                            type="button"
                            className={styles.step}
                            onClick={() => onOpen(following)}
                        >
                            Next lesson
                        </button>
                    ) : (
                        <button type="button" className={styles.step} onClick={onList}>
                            Done
                        </button>
                    )}
                </div>
            </div>
        </main>
    );
}
