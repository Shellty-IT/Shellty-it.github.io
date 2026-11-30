export const BACKGROUND_PAUSE_EVENT = 'shellty:background-pause';

let activePauses = 0;
let activeFreezes = 0;

export function setBackgroundPaused(paused) {
    activePauses = Math.max(0, activePauses + (paused ? 1 : -1));
    window.dispatchEvent(new CustomEvent(BACKGROUND_PAUSE_EVENT, { detail: activePauses > 0 }));
}

export function setPageFrozen(frozen) {
    activeFreezes = Math.max(0, activeFreezes + (frozen ? 1 : -1));
    document.documentElement.classList.toggle('is-page-frozen', activeFreezes > 0);
    setBackgroundPaused(frozen);
}
