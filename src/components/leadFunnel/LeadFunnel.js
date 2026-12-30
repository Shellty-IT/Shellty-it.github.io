import React, { useCallback, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { trackEvent } from '../../leads/funnelEvents';
import { updateLeadSession } from '../../leads/leadSession';
import { qualifierAnswers, saveQualifierAnswers } from '../../leads/funnelContext';
import { OpenQualifierContext } from '../../leads/qualifierContext';
import LeadQualifier from '../leadQualifier/LeadQualifier';
import LeadChat from '../leadChat/LeadChat';
import { useScrollingDown } from '../../hooks/useScrollingDown';
import { normalizePath } from '../../utils/normalizePath';
import './LeadFunnel.css';

export default function LeadFunnel({ children, chatEnabled = true }) {
    const [active, setActive] = useState(null);
    const openerRef = useRef(null);
    const scrollingDown = useScrollingDown();
    const { pathname } = useLocation();
    const showQualifierLauncher = normalizePath(pathname) !== '/contact/';

    const openModule = useCallback((module) => {
        updateLeadSession({ engaged: true });
        trackEvent(`${module}_open`);
        setActive(module);
    }, []);

    const openQualifier = useCallback(({ service, opener }) => {
        openerRef.current = opener;
        if (service) saveQualifierAnswers({ ...qualifierAnswers(), service });
        openModule('qualifier');
    }, [openModule]);
    const openChat = useCallback(() => openModule('chat'), [openModule]);
    const close = useCallback(() => setActive(null), []);

    return (
        <OpenQualifierContext.Provider value={openQualifier}>
            <div className="lead-actions">
                <LeadQualifier
                    open={active === 'qualifier'}
                    showLauncher={showQualifierLauncher}
                    tucked={scrollingDown}
                    openerRef={openerRef}
                    onOpen={openQualifier}
                    onClose={close}
                />
                {chatEnabled && <LeadChat
                    open={active === 'chat'}
                    tucked={scrollingDown}
                    onOpen={openChat}
                    onClose={close}
                />}
            </div>
            {children}
        </OpenQualifierContext.Provider>
    );
}
