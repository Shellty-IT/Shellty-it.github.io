import { useEffect, useReducer, useRef } from 'react';

export function useWebGLCanvas(reduced) {
    const canvas = useRef(null);
    const [revision, restore] = useReducer(value => value + 1, 0);

    useEffect(() => {
        const surface = canvas.current;
        if (!surface) return;
        const allowRecovery = event => event.preventDefault();
        surface.addEventListener('webglcontextlost', allowRecovery);
        surface.addEventListener('webglcontextrestored', restore);
        return () => {
            surface.removeEventListener('webglcontextlost', allowRecovery);
            surface.removeEventListener('webglcontextrestored', restore);
        };
    }, [reduced]);

    return { canvas, revision };
}
