import {
    FaBalanceScale, FaBell, FaBookOpen, FaBrain, FaBroadcastTower, FaBullhorn, FaCalendarAlt,
    FaCheckCircle, FaClipboardList, FaClock, FaCode, FaCodeBranch, FaComments, FaCube, FaDocker, FaFileAlt,
    FaFileInvoice, FaImage, FaLanguage, FaLink, FaLock, FaMagic, FaMicrophone, FaMobileAlt, FaPalette, FaPaw,
    FaPhoneAlt, FaPlug, FaRobot, FaRocket, FaSearch, FaShieldAlt, FaSignature,
    FaSitemap, FaSyncAlt, FaTasks, FaTools, FaUtensils, FaWifi,
} from 'react-icons/fa';
import { IngredientMatchIcon, PizzaBuilderIcon, PizzaMenuIcon, PolishEnglishIcon } from './FeatureIcons';
import mobisalonThumbnail from '../../assets/thumbnails/mobisalon.webp';
import ksefThumbnail from '../../assets/thumbnails/ksef_master.webp';
import ksefThumbnailAng from '../../assets/thumbnails/ksef_master_ang.webp';
import smartquoteThumbnailPl from '../../assets/thumbnails/smartquote-cover-pl.webp';
import smartquoteThumbnailEn from '../../assets/thumbnails/smartquote-cover-en.webp';
import smartquoteRotation from '../../assets/thumbnails/smartquote-rotation.mp4';
import postlioThumbnail from '../../assets/thumbnails/postlio.webp';
import postlioThumbnailAng from '../../assets/thumbnails/postlio_ang.webp';
import cookbookThumbnail from '../../assets/thumbnails/mobile_cook.webp';
import animalsThumbnail from '../../assets/thumbnails/one_page_animals.webp';
import shelltyBlogThumbnail from '../../assets/thumbnails/shellty_blog.webp';
import shelltyPulseThumbnail from '../../assets/thumbnails/shellty_pulse.webp';
import shelltyPulseMotion from '../../assets/thumbnails/shellty-pulse-motion.mp4';
import kanbanThumbnail from '../../assets/thumbnails/kanban.webp';
import kanbanThumbnailAng from '../../assets/thumbnails/kanban_ang.webp';
import kanbanRotation from '../../assets/thumbnails/kanban-rotation.mp4';
import shelltyCmsThumbnail from '../../assets/thumbnails/shellty_cms.webp';
import shelltyCmsThumbnailAng from '../../assets/thumbnails/shellty_cms_en.webp';
import budmaxThumbnail from '../../assets/thumbnails/wordpress_theme.webp';
import tomiFornoPoster from '../../assets/thumbnails/tomi-forno-cover.webp';
import tomiFornoCoverVideo from '../../assets/thumbnails/tomi-forno-cover.mp4';
import tomiFornoPosterEn from '../../assets/thumbnails/tomi-forno-cover-en.webp';
import tomiFornoCoverVideoEn from '../../assets/thumbnails/tomi-forno-cover-en.mp4';
import promptCoachThumbnail from '../../assets/thumbnails/coach.webp';
import promptCoachThumbnailAng from '../../assets/thumbnails/coach_ang.webp';
import promptCoachLight from '../../assets/thumbnails/prompt-coach-light.mp4';
import lingoThumbnail from '../../assets/thumbnails/lingo.webp';
import lingoThumbnailAng from '../../assets/thumbnails/lingo_ang.webp';
import meenotlyThumbnail from '../../assets/thumbnails/meenotly.webp';
import meenotlyThumbnailEn from '../../assets/thumbnails/meenotly_en.webp';
import meenotlyMotion from '../../assets/thumbnails/meenotly-motion.mp4';
import ppFastenersThumbnail from '../../assets/thumbnails/pp-fasteners.webp';
import ppFastenersThumbnailEn from '../../assets/thumbnails/pp-fasteners_en.webp';

const PROJECTS = [
    {
        id: "tomiForno",
        slug: 'tomi-forno',
        categories: ['sites', 'ai', 'wordpress'],
        image: tomiFornoPoster,
        imageEn: tomiFornoPosterEn,
        coverVideo: tomiFornoCoverVideo,
        coverVideoEn: tomiFornoCoverVideoEn,
        demoLink: 'https://tomi-forno.shellty.pl',
        githubLink: null,
        videoLink: 'https://vimeo.com/1212534874',
        highlightIcons: [PizzaBuilderIcon, IngredientMatchIcon, PolishEnglishIcon, PizzaMenuIcon],
        year: '2026',
    },
    {
        id: "ppFasteners",
        slug: 'pp-fasteners',
        categories: ['sites', 'ai', 'wordpress'],
        image: ppFastenersThumbnail,
        imageEn: ppFastenersThumbnailEn,
        demoLink: 'https://ppfasteners.pl/',
        highlightIcons: [FaCode, FaCube, FaComments],
        year: '2026',
    },
    {
        id: "shelltyPromptCoach",
        slug: 'prompt-coach',
        categories: ['web', 'ai', 'tools'],
        image: promptCoachThumbnail,
        imageEn: promptCoachThumbnailAng,
        videoOverlay: { src: promptCoachLight, className: 'project-light-overlay' },
        demoLink: 'https://prompt-coach.shellty.pl/',
        githubLink: null,
        videoLink: 'https://vimeo.com/1210656722?share=copy&fl=sv&fe=ci',
        highlightIcons: [FaBrain, FaSearch, FaMagic, FaBookOpen, FaLanguage],
        hasSetupNote: true,
        year: '2026',
    },
    {
        id: "smartQuoteAI",
        slug: 'smartquote',
        categories: ['web', 'ai', 'mobile'],
        image: smartquoteThumbnailPl,
        imageEn: smartquoteThumbnailEn,
        videoOverlay: { src: smartquoteRotation, className: 'smartquote-rotation' },
        demoLink: 'https://smart-quote.shellty.pl',
        githubLink: 'https://github.com/Shellty-IT/SmartQuote',
        videoLink: 'https://vimeo.com/1211656250',
        highlightIcons: [FaClipboardList, FaRobot, FaFileAlt, FaSignature, FaLink],
        year: '2026',
        testAccount: {
            fields: [
                { labelKey: 'login', value: 'testowy@test.pl' },
                { labelKey: 'password', value: 'Testowe123!' },
            ],
        },
    },
    {
        id: "shelltyLingo",
        slug: 'shellty-lingo',
        categories: ['mobile', 'ai'],
        image: lingoThumbnail,
        imageEn: lingoThumbnailAng,
        download: {
            href: 'https://github.com/Shellty-IT/Shellty-it.github.io/releases/download/shellty-lingo-v1.2.0-build3/Shellty-Lingo-1.2.0-3.apk',
            labelKey: 'portfolio.actions.downloadApk',
        },
        highlightIcons: [FaBookOpen, FaSyncAlt, FaComments, FaLanguage, FaTools],
        year: '2026',
    },
    {
        id: "meenotly",
        slug: 'meenotly',
        categories: ['ai', 'tools'],
        image: meenotlyThumbnail,
        imageEn: meenotlyThumbnailEn,
        videoOverlay: { src: meenotlyMotion, className: 'meenotly-motion' },
        highlightIcons: [FaMicrophone, FaFileAlt, FaTasks, FaComments],
        download: {
            href: 'https://github.com/Shellty-IT/Shellty-it.github.io/releases/download/meenotly-v0.5.5/Meenotly-Setup-0.5.5.exe',
            labelKey: 'portfolio.actions.downloadWindows',
        },
        hasSetupNote: true,
        year: '2026',
    },
    {
        id: "shelltyCMS",
        slug: 'shellty-cms',
        categories: ['sites', 'ai', 'wordpress'],
        image: shelltyCmsThumbnail,
        imageEn: shelltyCmsThumbnailAng,
        demoLink: 'https://cms.shellty.pl/',
        githubLink: null,
        videoLink: 'https://vimeo.com/1213704067',
        highlightIcons: [FaSyncAlt, FaLanguage, FaImage, FaLock, FaRobot],
        year: '2026',
    },
    {
        id: "budmaxTheme",
        slug: 'budmax-theme',
        categories: ['sites', 'wordpress'],
        image: budmaxThumbnail,
        demoLink: 'https://dev-customer-test.pantheonsite.io/',
        githubLink: null,
        videoLink: 'https://vimeo.com/1210625892?share=copy&fl=sv&fe=ci',
        highlightIcons: [FaCode, FaLanguage, FaTools, FaRocket],
        highlightIconsEn: [FaLanguage, FaPhoneAlt, FaImage, FaSearch, FaRocket],
        year: '2026',
    },
    {
        id: "shelltyKanban",
        slug: 'shellty-kanban',
        categories: ['web', 'mobile'],
        image: kanbanThumbnail,
        imageEn: kanbanThumbnailAng,
        videoOverlay: { src: kanbanRotation, className: 'kanban-rotation' },
        demoLink: 'https://kanban.shellty.pl/',
        githubLink: 'https://github.com/Shellty-IT/NerdsApp_KanbanApp',
        highlightIcons: [FaBroadcastTower, FaBell, FaLock, FaCodeBranch],
        year: '2026',
        testAccount: {
            fields: [
                { labelKey: 'login', value: 'testowe@test.pl' },
                { labelKey: 'password', value: 'Testowe123!' },
            ],
        },
    },
    {
        id: "shelltyPulse",
        slug: 'shellty-pulse',
        categories: ['web', 'tools'],
        image: shelltyPulseThumbnail,
        videoOverlay: { src: shelltyPulseMotion, className: 'shellty-pulse-motion' },
        demoLink: 'https://pulse.shellty.pl',
        githubLink: 'https://github.com/Shellty-IT/Shellty-Pulse',
        highlightIcons: [FaShieldAlt, FaClock, FaDocker, FaCodeBranch],
        highlightIconsEn: [FaDocker, FaCodeBranch],
        year: '2026',
    },
    {
        id: "ksefMaster",
        slug: 'ksef-master',
        categories: ['web'],
        image: ksefThumbnail,
        imageEn: ksefThumbnailAng,
        demoLink: 'https://ksef-master.shellty.pl/',
        githubLink: 'https://github.com/Shellty-IT/KSeF_Master',
        highlightIcons: [FaPlug, FaFileInvoice, FaCodeBranch, FaSitemap],
        year: '2026',
        testAccount: {
            noteKey: 'portfolio.testAccount.noteKsef',
            fields: [
                { labelKey: 'login', value: 'test@testowe.pl' },
                { labelKey: 'password', value: 'Testowe123!' },
            ],
        },
    },
    {
        id: "shelltyBlog",
        slug: 'shellty-blog',
        categories: ['web', 'wordpress'],
        image: shelltyBlogThumbnail,
        demoLink: 'https://blog.shellty.pl',
        githubLink: 'https://github.com/Shellty-IT/Shellty_Blog',
        videoLink: 'https://vimeo.com/1175749805',
        highlightIcons: [FaBalanceScale, FaSitemap, FaImage, FaDocker],
        year: '2026',
        testAccount: {
            fields: [
                { labelKey: 'login', value: 'admin@shellty.com' },
                { labelKey: 'password', value: 'Admin123!' },
            ],
        },
    },
    {
        id: "postlio",
        slug: 'postlio',
        categories: ['web', 'ai', 'mobile'],
        image: postlioThumbnail,
        imageEn: postlioThumbnailAng,
        demoLink: 'https://postlio.shellty.pl/',
        githubLink: null,
        highlightIcons: [FaRobot, FaPalette, FaLock, FaMobileAlt],
        year: '2026',
        testAccount: {
            fields: [
                { labelKey: 'login', value: 'test@test.pl' },
                { labelKey: 'password', value: 'Testowe123!' },
            ],
        },
    },
    {
        id: "mobiSalon",
        slug: 'wizytowka-groomerska',
        categories: ['sites', 'wordpress'],
        image: mobisalonThumbnail,
        demoLink: 'https://mobisalon.netlify.app/',
        githubLink: 'https://github.com/Shellty-IT/mobi-grooming',
        highlightIcons: [FaBullhorn, FaCalendarAlt],
        year: '2025',
    },
    {
        id: "pwaCookbook",
        slug: 'mobilna-ksiazka-kucharska',
        categories: ['web', 'mobile'],
        image: cookbookThumbnail,
        demoLink: 'https://mobilnaksiazkakucharska.netlify.app',
        githubLink: 'https://github.com/shellty-it/Mobilna-ksiazka-kucharska',
        highlightIcons: [FaUtensils, FaClock, FaWifi],
        year: '2021',
        testAccount: {
            fields: [
                { labelKey: 'login', value: 'test@testowy.pl' },
                { labelKey: 'password', value: 'Testowe123!' },
            ],
        },
    },
    {
        id: "animalsOnePage",
        slug: 'interesujace-zwierzeta',
        categories: ['sites'],
        image: animalsThumbnail,
        demoLink: 'https://zwierzeta.netlify.app/#fourty-page',
        githubLink: 'https://github.com/shellty-it/Strona-typu-One-Page',
        highlightIcons: [FaPaw, FaFileAlt],
        year: '2018',
    }
];

export function getProjects(t, language) {
    return PROJECTS.map(({ imageEn, coverVideoEn, highlightIcons, highlightIconsEn, hasSetupNote, ...project }) => {
        const key = `portfolio.projects.${project.id}`;
        const icons = language === 'en' && highlightIconsEn ? highlightIconsEn : highlightIcons;
        return {
            ...project,
            image: language === 'en' && imageEn ? imageEn : project.image,
            coverVideo: language === 'en' ? coverVideoEn : project.coverVideo,
            title: t(`${key}.title`),
            status: t(`${key}.status`, { defaultValue: '' }),
            description: t(`${key}.description`),
            goal: t(`${key}.goal`),
            technologies: t(`${key}.tech`, { returnObjects: true }),
            highlights: t(`${key}.highlights`, { returnObjects: true, defaultValue: [] })
                .map((text, index) => ({ text, Icon: icons[index] ?? FaCheckCircle })),
            ...(hasSetupNote && {
                setupNote: t(`${key}.setupNote`),
            }),
        };
    });
}
