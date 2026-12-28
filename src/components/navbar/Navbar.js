import React, { useEffect, useCallback, useRef, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import './Navbar.css';
import SoundToggle from './SoundToggle';
import GlowIcon from '../glowIcon/GlowIcon';
import { changeLanguage } from '../../i18n';
import { useDialogKeys } from '../../hooks/useDialog';
import { useMediaQuery } from '../../hooks/useMediaQuery';

import homeIcon from '../../assets/icons/home/home.webp';
import homeGlow from '../../assets/icons/home/home_glow.webp';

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

const DESKTOP_QUERY = '(min-width: 961px)';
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

const Navbar = () => {
    const { t, i18n } = useTranslation();
    const location = useLocation();
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const isDesktop = useMediaQuery(DESKTOP_QUERY);
    const navRef = useRef(null);
    const burgerRef = useRef(null);

    const handleLangChange = (newLang) => {
        if (i18n.language === newLang) return;
        changeLanguage(newLang).catch((error) => {
            console.error('Nie udało się załadować tłumaczeń:', error);
        });
    };

    const toggleMenu = () => setIsMenuOpen((prev) => !prev);
    const closeMenu  = useCallback(() => setIsMenuOpen(false), []);

    const dismissMenu = useCallback(() => {
        closeMenu();
        burgerRef.current?.focus();
    }, [closeMenu]);

    useDialogKeys(navRef, dismissMenu, isMenuOpen);

    useEffect(() => {
        closeMenu();
    }, [location.pathname, isDesktop, closeMenu]);

    useEffect(() => {
        document.body.style.overflow = isMenuOpen ? 'hidden' : '';
        return () => { document.body.style.overflow = ''; };
    }, [isMenuOpen]);

    return (
        <>
            <nav ref={navRef} className="nav">

                {/* Logo - lewa krawędź */}
                <NavLink
                    to="/"
                    className="nav__logo"
                    aria-label={t('logo.ariaLabel')}
                    onClick={closeMenu}
                >
                    <GlowIcon
                        src={homeIcon}
                        srcGlow={homeGlow}
                        alt=""
                        className="logo-glow-icon"
                    />
                    <span className="logo-text">
                        <span className="logo-text-shell">Shell</span>
                        <span className="logo-text-ty">ty</span>
                    </span>
                </NavLink>

                {/* Rail - środek */}
                <div
                    className={`nav__rail${isMenuOpen ? ' open' : ''}`}
                    role="navigation"
                    aria-label={t('nav.mainAria')}
                >
                    {NAV_ITEMS.map((item) => (
                        <NavLink
                            key={item.to}
                            to={item.to}
                            className={({ isActive }) =>
                                `nav__link${item.accent ? ' nav__link--accent' : ''}${isActive ? ' is-active' : ''}`
                            }
                            end={item.end}
                            onClick={closeMenu}
                        >
                            <span className="num">{item.num}</span>
                            {item.accent
                                ? <ShimmerLabel text={t(item.labelKey)} />
                                : <span className="nav__label">{t(item.labelKey)}</span>}
                        </NavLink>
                    ))}

                    {/* Language switcher w szufladzie (tylko mobile) */}
                    <LanguageSwitcher
                        className="nav__lang--drawer"
                        label={t('nav.languageAria')}
                        language={i18n.language}
                        onChange={handleLangChange}
                    />
                </div>

                <div className="nav__tools">
                    <SoundToggle />
                    <LanguageSwitcher
                        className="nav__lang"
                        label={t('nav.languageAria')}
                        language={i18n.language}
                        onChange={handleLangChange}
                    />
                </div>

                {/* Hamburger */}
                <button
                    ref={burgerRef}
                    className={`nav__burger${isMenuOpen ? ' open' : ''}`}
                    onClick={toggleMenu}
                    aria-label={t(isMenuOpen ? 'nav.closeMenu' : 'nav.openMenu')}
                    aria-expanded={isMenuOpen}
                >
                    <span />
                    <span />
                    <span />
                </button>

            </nav>

            {/* Overlay (mobile) */}
            <div
                className={`menu-overlay${isMenuOpen ? ' open' : ''}`}
                aria-hidden="true"
                onClick={closeMenu}
            />
        </>
    );
};

export default Navbar;
