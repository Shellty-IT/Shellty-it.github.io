import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { isVisitTracked, recordPage, startVisitTracking } from './visit';

export default function VisitTracker() {
    const { pathname } = useLocation();

    useEffect(() => {
        if (isVisitTracked()) recordPage(pathname);
    }, [pathname]);

    useEffect(() => (isVisitTracked() ? startVisitTracking() : undefined), []);

    return null;
}
