import { useEffect, useState } from 'react';

const MIN_DELTA_PX = 8;
const PAGE_END_ZONE_PX = 40;

export function useScrollingDown() {
    const [scrollingDown, setScrollingDown] = useState(false);

    useEffect(() => {
        let previousY = window.scrollY;
        const handleScroll = () => {
            const y = Math.max(0, window.scrollY);
            const delta = y - previousY;
            const atPageEnd = y + window.innerHeight >= document.documentElement.scrollHeight - PAGE_END_ZONE_PX;
            if (!atPageEnd && Math.abs(delta) < MIN_DELTA_PX) return;
            previousY = y;
            setScrollingDown(delta > 0 && !atPageEnd);
        };
        window.addEventListener('scroll', handleScroll, { passive: true });
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    return scrollingDown;
}
