import React from 'react';
import ParticleIcon from '../sectionIcon/ParticleIcon';
import { useTranslation } from 'react-i18next';
import contactIcon from '../../assets/icons/contact/contact.webp';
import contactGlow from '../../assets/icons/contact/contact_glow.webp';
import envelopeModel from '../../assets/icons/contact/branded.bin';
import headsetModel from '../../assets/icons/contact/headset.bin';
import conversationModel from '../../assets/icons/contact/conversation.bin';

const ICON_MODELS = [
    { url: envelopeModel },
    { url: headsetModel, twofold: false },
    { url: conversationModel, twofold: false },
];
export default function ContactEnvelope() {
    const { t } = useTranslation();
    return (
        <ParticleIcon
            className="ct-icon"
            label={t('contact.animateIconAria')}
            icon={contactIcon}
            glow={contactGlow}
            models={ICON_MODELS}
            sway={.3}
            swayPeriod={13000}
        />
    );
}
