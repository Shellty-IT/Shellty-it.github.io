import React, { memo } from 'react';
import { useIconPhase } from '../../hooks/useIconPhase';
import './SectionIcon.css';

const SectionIcon = memo(function SectionIcon({ className, nodes, icon, glow, size = '160' }) {
    const { iconRef, iconPhase } = useIconPhase('section-icon--pulse');

    return (
        <div ref={iconRef} className={`section-icon section-icon--${iconPhase} ${className}`}>
            <div className="section-icon__nodes" aria-hidden="true">
                {nodes.map(({ id, x, y }) => (
                    <span key={id} className="section-icon__node" style={{ left: x, top: y }} />
                ))}
            </div>
            {[[icon, 'base'], [glow, 'lit']].map(([src, variant]) => (
                <img
                    key={variant}
                    src={src}
                    alt=""
                    aria-hidden="true"
                    className={`section-icon__img section-icon__img--${variant}`}
                    draggable="false"
                    width={size}
                    height={size}
                />
            ))}
        </div>
    );
});

export default SectionIcon;
