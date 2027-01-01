import { useState, useEffect, useRef } from 'react';

const FIRST_PULSE_DELAY = 600;
const RECURRING_PULSE_START = 3000;
const PULSE_DURATION = 1600;
const pulseInterval = () => 6000 + Math.random() * 2000;

/**
 * Fazy ikony nagłówka: hidden → (wejście w viewport) → visible.
 * Po pojawieniu się ikona pulsuje klasą `pulseClass` co ~6-8 s.
 */
export function useIconPhase(pulseClass) {
    const [iconPhase, setIconPhase] = useState('hidden');
    const iconRef = useRef(null);

    useEffect(() => {
        if (iconPhase !== 'hidden') return;
        const observer = new IntersectionObserver(([entry]) => {
            if (entry.isIntersecting) setIconPhase('visible');
        }, { threshold: 0.25 });
        observer.observe(iconRef.current);
        return () => observer.disconnect();
    }, [iconPhase]);

    useEffect(() => {
        if (iconPhase !== 'visible') return;
        const el = iconRef.current;
        const timers = new Set();
        const later = (callback, delay) => {
            const id = setTimeout(() => {
                timers.delete(id);
                callback();
            }, delay);
            timers.add(id);
        };
        const pulse = () => {
            el.classList.add(pulseClass);
            later(() => el.classList.remove(pulseClass), PULSE_DURATION);
        };
        const schedule = (delay) => later(() => {
            pulse();
            schedule(pulseInterval());
        }, delay);

        later(pulse, FIRST_PULSE_DELAY);
        schedule(RECURRING_PULSE_START + pulseInterval());

        return () => {
            timers.forEach(clearTimeout);
            el.classList.remove(pulseClass);
        };
    }, [iconPhase, pulseClass]);

    return { iconRef, iconPhase };
}
