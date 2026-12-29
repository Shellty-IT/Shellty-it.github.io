import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FaPause, FaPlay } from 'react-icons/fa';
import { useMediaQuery } from '../../hooks/useMediaQuery';

const STORAGE_KEY = 'shellty.pausePortfolioCovers';

function coverMotionPaused() {
    try {
        return localStorage.getItem(STORAGE_KEY) === '1';
    } catch {
        return false;
    }
}

export default function useCoverMotion() {
    const { t } = useTranslation();
    const reduced = useMediaQuery('(prefers-reduced-motion: reduce)');
    const [paused, setPaused] = useState(coverMotionPaused);
    const Icon = paused ? FaPlay : FaPause;

    const toggle = () => {
        setPaused(!paused);
        try {
            localStorage.setItem(STORAGE_KEY, paused ? '0' : '1');
        } catch {}
    };

    return {
        paused: paused || reduced,
        control: reduced || navigator.connection?.saveData ? null : (
            <button type="button" className="cover-motion" onClick={toggle}>
                <Icon aria-hidden="true" />
                {t(paused ? 'portfolio.coverMotion.resume' : 'portfolio.coverMotion.pause')}
            </button>
        ),
    };
}
