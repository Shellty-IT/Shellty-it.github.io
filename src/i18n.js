import i18n from "i18next";
import { initReactI18next } from "react-i18next";

const STORAGE_KEY = 'i18nextLng';
const SUPPORTED_LANGUAGES = ['pl', 'en'];

function detectLang() {
    try {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (SUPPORTED_LANGUAGES.includes(stored)) return stored;
    } catch {}
    return (navigator.language || 'pl').startsWith('en') ? 'en' : 'pl';
}

const loadTranslation = (lang) =>
    import(/* webpackChunkName: "locale-[request]" */ `./locales/${lang}/translation.json`)
        .then((mod) => mod.default ?? mod);

const initialLang = detectLang();

/**
 * Ładuje tylko tłumaczenia wykrytego języka; index.js czeka na ten Promise
 * przed pierwszym renderem, by nie pokazywać kluczy i18n.
 */
export const i18nReady = loadTranslation(initialLang).then((translation) =>
    i18n
        .use(initReactI18next)
        .init({
            resources: { [initialLang]: { translation } },
            lng: initialLang,
            fallbackLng: 'pl',
            supportedLngs: SUPPORTED_LANGUAGES,
            interpolation: { escapeValue: false },
            react: { useSuspense: false },
        })
);

export async function changeLanguage(lang) {
    if (!i18n.hasResourceBundle(lang, 'translation')) {
        i18n.addResourceBundle(lang, 'translation', await loadTranslation(lang), true, true);
    }
    await i18n.changeLanguage(lang);
    try {
        localStorage.setItem(STORAGE_KEY, lang);
    } catch {}
}
