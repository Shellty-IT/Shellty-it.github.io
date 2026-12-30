import React from "react";
import servicesIcon from "../../assets/icons/cta/services.webp";
import portfolioIcon from "../../assets/icons/cta/portfolio.webp";
import contactIcon from "../../assets/icons/cta/contact.webp";
import "./CtaIcons.css";

const CtaIcon = ({ src }) => (
    <img className="cta-icon" src={src} width={156} height={156} alt="" draggable={false} />
);

export const ToolsIcon = () => <CtaIcon src={servicesIcon} />;
export const BriefcaseIcon = () => <CtaIcon src={portfolioIcon} />;
export const EnvelopeIcon = () => <CtaIcon src={contactIcon} />;
