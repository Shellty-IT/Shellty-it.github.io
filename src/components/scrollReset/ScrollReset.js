import { useLayoutEffect } from 'react';
import { NavigationType, useLocation, useNavigationType } from 'react-router-dom';

export default function ScrollReset() {
    const { pathname, hash } = useLocation();
    const navigationType = useNavigationType();

    useLayoutEffect(() => {
        if (hash || navigationType === NavigationType.Pop) return;
        window.scrollTo({ top: 0, behavior: 'instant' });
    }, [pathname, hash, navigationType]);

    return null;
}
