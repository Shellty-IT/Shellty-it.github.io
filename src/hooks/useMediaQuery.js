import { useEffect, useState } from 'react';

export function useMediaQuery(query) {
    const [matches, setMatches] = useState(() => window.matchMedia?.(query).matches ?? false);

    useEffect(() => {
        const mediaQuery = window.matchMedia?.(query);
        const handleChange = (event) => setMatches(event.matches);
        mediaQuery?.addEventListener?.('change', handleChange);
        return () => mediaQuery?.removeEventListener?.('change', handleChange);
    }, [query]);

    return matches;
}
