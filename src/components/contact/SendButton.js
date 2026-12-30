import React, { useEffect, useRef } from 'react';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { createLogoPlane } from './logoPlane';
import './SendButton.css';

export default function SendButton({ sending, sent, children }) {
    const button = useRef(null);
    const canvas = useRef(null);
    const plane = useRef(null);
    const still = useMediaQuery('(prefers-reduced-motion: reduce)');

    useEffect(() => {
        plane.current = createLogoPlane(canvas.current, button.current, still);
        return () => plane.current?.destroy();
    }, [still]);

    useEffect(() => {
        if (sending) plane.current?.launch();
        else plane.current?.land(sent);
    }, [sending, sent]);

    return (
        <button ref={button} type="submit" className="send-button" disabled={sending}>
            <span className="send-button__label">{children}</span>
            <canvas ref={canvas} aria-hidden="true" />
        </button>
    );
}
