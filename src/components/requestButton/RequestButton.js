import React, { useContext } from 'react';
import { HashLink } from 'react-router-hash-link';
import { OpenQualifierContext } from '../../leads/qualifierContext';

export default function RequestButton({ service, children, ...props }) {
    const openQualifier = useContext(OpenQualifierContext);

    if (!openQualifier) return <HashLink smooth to="/contact/#contact" {...props}>{children}</HashLink>;

    return (
        <button
            type="button"
            aria-haspopup="dialog"
            {...props}
            onClick={(event) => openQualifier({ service, opener: event.currentTarget })}
        >
            {children}
        </button>
    );
}
