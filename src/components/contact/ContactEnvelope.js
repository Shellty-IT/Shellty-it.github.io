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
const ICON_NODES = [
    { id: 0, x: '25%', y: '15%' },
    { id: 1, x: '75%', y: '15%' },
    { id: 2, x: '12%', y: '45%' },
    { id: 3, x: '50%', y: '38%' },
    { id: 4, x: '88%', y: '45%' },
    { id: 5, x: '30%', y: '75%' },
    { id: 6, x: '50%', y: '90%' },
    { id: 7, x: '70%', y: '75%' },
];

export default function ContactEnvelope() {
    const { t } = useTranslation();
    return (
        <ParticleIcon
            className="ct-icon"
            label={t('contact.animateIconAria')}
            nodes={ICON_NODES}
            icon={contactIcon}
            glow={contactGlow}
            models={ICON_MODELS}
            sway={.3}
            swayPeriod={13000}
        />
    );
}
