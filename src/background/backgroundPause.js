export const BACKGROUND_PAUSE_EVENT = 'shellty:background-pause';

let activePauses = 0;

export function setBackgroundPaused(paused) {
    activePauses = Math.max(0, activePauses + (paused ? 1 : -1));
    window.dispatchEvent(new CustomEvent(BACKGROUND_PAUSE_EVENT, { detail: activePauses > 0 }));
}
