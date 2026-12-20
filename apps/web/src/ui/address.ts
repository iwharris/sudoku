/** Changes the address's fragment. pushState doesn't fire hashchange, so the caller updates its own state. */
export function navigate(hash: string) {
    const { pathname, search } = window.location;
    window.history.pushState(null, '', pathname + search + hash);
}

/** Calls back on Back and Forward, and on a link pasted over this one, which don't reload the page. */
export function onHashChange(listener: () => void): () => void {
    window.addEventListener('hashchange', listener);
    return () => window.removeEventListener('hashchange', listener);
}
