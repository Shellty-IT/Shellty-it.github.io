import { useLayoutEffect } from 'react';
import { NavigationType, useLocation, useNavigationType } from 'react-router-dom';

export default function ScrollReset() {
    const { pathname, hash } = useLocation();
    const navigationType = useNavigationType();

    useLayoutEffect(() => {
        if (hash || navigationType === NavigationType.Pop) return;
        window.scrollTo({ top: 0, behavior: 'instant' });
        const frame = requestAnimationFrame(() => {
            const heading = document.querySelector('#main-content h1');
            if (heading) heading.tabIndex = -1;
            (heading ?? document.getElementById('main-content'))?.focus({ preventScroll: true });
        });
        return () => cancelAnimationFrame(frame);
    }, [pathname, hash, navigationType]);

    return null;
}
