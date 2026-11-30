// src/components/navbar/Navbar.js
import React, { useEffect, useCallback, useMemo, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import './Navbar.css';
import GlowIcon from '../glowIcon/GlowIcon';

import homeIcon from '../../assets/icons/home/home.webp';
import homeGlow from '../../assets/icons/home/home_glow.webp';

const LanguageSwitcher = ({ className, language, onChange }) => (
    <div className={className} data-lang={language} role="group" aria-label="Wybór języka">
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

const SHIMMER_TONES = ['accent', 'peak'];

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
    const [logoHovered, setLogoHovered] = useState(false);

    const navItems = useMemo(() => ([
        { to: '/',           labelKey: 'nav.home',       num: '01', end: true  },
        { to: '/about/',      labelKey: 'nav.about',      num: '02', end: false },
        { to: '/services/',   labelKey: 'nav.services',   num: '03', end: false },
        { to: '/experience/', labelKey: 'nav.experience', num: '04', end: false },
        { to: '/skills/',     labelKey: 'nav.skills',     num: '05', end: false },
        { to: '/portfolio/',  labelKey: 'nav.portfolio',  num: '06', end: false },
        { to: '/contact/',    labelKey: 'nav.contact',    num: '07', end: false, accent: true },
    ]), []);

    const handleLangChange = (newLang) => {
        if (i18n.language === newLang) return;

        if (i18n.hasResourceBundle(newLang, 'translation')) {
            void i18n.changeLanguage(newLang);
            return;
        }

        import(/* webpackChunkName: "locale-[request]" */ `../../locales/${newLang}/translation.json`)
            .then((mod) => {
                i18n.addResourceBundle(
                    newLang,
                    'translation',
                    mod.default ?? mod,
                    true,
                    true
                );
                void i18n.changeLanguage(newLang);
            })
            .catch((error) => {
                console.error('Nie udało się załadować tłumaczeń:', error);
            });
    };

    const toggleMenu = () => setIsMenuOpen((prev) => !prev);
    const closeMenu  = useCallback(() => setIsMenuOpen(false), []);

    useEffect(() => {
        closeMenu();
    }, [location.pathname, closeMenu]);

    useEffect(() => {
        if (isMenuOpen) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = '';
        }
        return () => { document.body.style.overflow = ''; };
    }, [isMenuOpen]);

    return (
        <>
            <nav className="nav">

                {/* Logo – lewa krawędź */}
                <NavLink
                    to="/"
                    className="nav__logo"
                    aria-label={t('logo.ariaLabel')}
                    onMouseEnter={() => setLogoHovered(true)}
                    onMouseLeave={() => setLogoHovered(false)}
                    onClick={closeMenu}
                >
                    <GlowIcon
                        src={homeIcon}
                        srcGlow={homeGlow}
                        alt=""
                        className={`logo-glow-icon${logoHovered ? ' hovered' : ''}`}
                    />
                    <span className="logo-text">
                        <span className="logo-text-shell">Shell</span>
                        <span className="logo-text-ty">ty</span>
                    </span>
                </NavLink>

                {/* Rail – środek */}
                <div
                    className={`nav__rail${isMenuOpen ? ' open' : ''}`}
                    role="navigation"
                    aria-label="Nawigacja główna"
                >
                    {navItems.map((item) => (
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
                        language={i18n.language}
                        onChange={handleLangChange}
                    />
                </div>

                {/* Language switcher – prawa krawędź */}
                <LanguageSwitcher
                    className="nav__lang"
                    language={i18n.language}
                    onChange={handleLangChange}
                />

                {/* Hamburger */}
                <button
                    className={`nav__burger${isMenuOpen ? ' open' : ''}`}
                    onClick={toggleMenu}
                    aria-label={isMenuOpen ? 'Zamknij menu' : 'Otwórz menu'}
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
