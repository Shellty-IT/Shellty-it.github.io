import React, { useEffect, useCallback, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { NavLink, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import './Navbar.css';
import SoundToggle from './SoundToggle';
import NavbarLogo from './NavbarLogo';
import { changeLanguage } from '../../i18n';
import { useDialog } from '../../hooks/useDialog';
import { useMediaQuery } from '../../hooks/useMediaQuery';

const LanguageSwitcher = ({ className, label, language, onChange }) => (
    <div className={className} data-lang={language} role="group" aria-label={label}>
        {['pl', 'en'].map((lang) => (
            <button
                key={lang}
                type="button"
                className={language === lang ? 'is-active' : ''}
                onClick={() => onChange(lang)}
                aria-pressed={language === lang}
            >
                {lang.toUpperCase()}
            </button>
        ))}
    </div>
);

const DESKTOP_QUERY = '(min-width: 1025px)';
const SHIMMER_TONES = ['accent', 'peak'];

const NAV_ITEMS = [
    { to: '/',            labelKey: 'nav.home',       num: '01', end: true  },
    { to: '/about/',      labelKey: 'nav.about',      num: '02', end: false },
    { to: '/services/',   labelKey: 'nav.services',   num: '03', end: false },
    { to: '/experience/', labelKey: 'nav.experience', num: '04', end: false },
    { to: '/skills/',     labelKey: 'nav.skills',     num: '05', end: false },
    { to: '/portfolio/',  labelKey: 'nav.portfolio',  num: '06', end: false },
    { to: '/contact/',    labelKey: 'nav.contact',    num: '07', end: false, accent: true },
];

const ShimmerLabel = ({ text }) => (
    <span className="nav__label nav__shimmer">
        {text}
        <span className="nav__shimmer-layers" aria-hidden="true">
            {SHIMMER_TONES.map((tone) => (
                <span key={tone} className={`nav__shimmer-window nav__shimmer-window--${tone}`}>
                    <span className="nav__shimmer-text" data-text={text} />
                </span>
            ))}
        </span>
    </span>
);

function NavItems({ t, onSelect, currentLinkRef }) {
    return NAV_ITEMS.map((item) => (
        <NavLink
            key={item.to}
            to={item.to}
            ref={currentLinkRef && (link => {
                if (link?.getAttribute('aria-current') === 'page') currentLinkRef.current = link;
            })}
            className={({ isActive }) =>
                `nav__link${item.accent ? ' nav__link--accent' : ''}${isActive ? ' is-active' : ''}`
            }
            end={item.end}
            onClick={onSelect}
        >
            <span className="num" aria-hidden="true">{item.num}</span>
            {item.accent
                ? <ShimmerLabel text={t(item.labelKey)} />
                : <span className="nav__label">{t(item.labelKey)}</span>}
        </NavLink>
    ));
}

function BurgerBars() {
    return <><span /><span /><span /></>;
}

function MobileMenu({ t, languageProps, onClose, openerRef }) {
    const dialogRef = useRef(null);
    const currentLinkRef = useRef(null);
    useDialog(dialogRef, onClose, { initialFocusRef: currentLinkRef, returnFocusRef: openerRef });

    return createPortal(
        <div className="menu-overlay" onClick={event => {
            if (event.target === event.currentTarget) onClose();
        }}>
            <div className="nav__drawer" id="mobile-navigation" ref={dialogRef} role="dialog"
                aria-modal="true" aria-label={t('nav.mainAria')} tabIndex={-1}
            >
                <div className="nav__drawer-header">
                    <button className="nav__burger open" type="button" onClick={onClose} aria-label={t('nav.closeMenu')}>
                        <BurgerBars />
                    </button>
                </div>
                <nav className="nav__drawer-links" aria-label={t('nav.mainAria')}>
                    <NavItems t={t} onSelect={onClose} currentLinkRef={currentLinkRef} />
                    <LanguageSwitcher className="nav__lang--drawer" {...languageProps} />
                </nav>
            </div>
        </div>,
        document.body
    );
}

const Navbar = () => {
    const { t, i18n } = useTranslation();
    const location = useLocation();
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const isDesktop = useMediaQuery(DESKTOP_QUERY);
    const burgerRef = useRef(null);

    const handleLangChange = (newLang) => {
        if (i18n.language === newLang) return;
        changeLanguage(newLang).catch((error) => {
            console.error('Nie udało się załadować tłumaczeń:', error);
        });
    };

    const closeMenu = useCallback(() => setIsMenuOpen(false), []);
    const menuOpen = isMenuOpen && !isDesktop;
    const languageProps = { label: t('nav.languageAria'), language: i18n.language, onChange: handleLangChange };

    useEffect(() => {
        closeMenu();
    }, [location.pathname, isDesktop, closeMenu]);

    return (
        <>
            <nav className="nav">

                {/* Logo - lewa krawędź */}
                <NavLink
                    to="/"
                    className="nav__logo"
                    aria-label={t('logo.ariaLabel')}
                    onClick={closeMenu}
                >
                    <NavbarLogo />
                    <span className="logo-text">
                        <span className="logo-text-shell">Shell</span>
                        <span className="logo-text-ty">ty</span>
                    </span>
                </NavLink>

                {/* Rail - środek */}
                <div
                    className="nav__rail"
                    role="navigation"
                    aria-label={t('nav.mainAria')}
                >
                    <NavItems t={t} />
                </div>

                <div className="nav__tools">
                    <SoundToggle />
                    <LanguageSwitcher className="nav__lang" {...languageProps} />
                </div>

                {/* Hamburger */}
                <button
                    ref={burgerRef}
                    className="nav__burger"
                    type="button"
                    onClick={() => setIsMenuOpen(true)}
                    aria-label={t('nav.openMenu')}
                    aria-expanded={menuOpen}
                    aria-haspopup="dialog"
                    aria-controls={menuOpen ? 'mobile-navigation' : undefined}
                >
                    <BurgerBars />
                </button>

            </nav>

            {menuOpen && <MobileMenu t={t} languageProps={languageProps} onClose={closeMenu} openerRef={burgerRef} />}
        </>
    );
};

export default Navbar;
