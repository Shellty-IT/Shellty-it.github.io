import React, { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FiVolume2, FiVolumeX } from 'react-icons/fi';
import ambient from '../../assets/audio/ambient.mp3';
import './SoundToggle.css';

export default function SoundToggle() {
    const { t } = useTranslation();
    const player = useRef(null);
    const [status, setStatus] = useState('off');
    const enabled = status === 'on' || status === 'loading';
    const Icon = enabled ? FiVolume2 : FiVolumeX;

    async function toggle() {
        const audio = player.current;
        if (!audio.paused) {
            audio.pause();
            setStatus('off');
            return;
        }

        if (audio.error) audio.load();
        setStatus('loading');
        try {
            await audio.play();
            if (!audio.paused) setStatus('on');
        } catch (error) {
            if (error.name !== 'AbortError' && audio.paused) setStatus('error');
        }
    }

    return (
        <div className="nav-sound">
            <audio
                ref={player}
                src={ambient}
                preload="none"
                loop
                onPause={({ currentTarget }) => {
                    if (currentTarget.paused && !currentTarget.error) setStatus('off');
                }}
                onError={() => setStatus('error')}
            />
            <button
                type="button"
                className="nav-sound__switch"
                role="switch"
                aria-label={t('nav.sound')}
                aria-checked={enabled}
                aria-busy={status === 'loading'}
                title={t(enabled ? 'nav.soundOff' : 'nav.soundOn')}
                onClick={toggle}
            >
                <Icon aria-hidden="true" />
                <span className="nav-sound__wave" aria-hidden="true">
                    {[6, 12, 19, 9, 15, 11, 5].map((height, index) => (
                        <span key={index} style={{ height, animationDelay: `-${index * .27}s` }} />
                    ))}
                </span>
            </button>
            {status === 'error' && <span className="nav-sound__error" role="alert">{t('nav.soundError')}</span>}
        </div>
    );
}
