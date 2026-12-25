const fs = require("fs");
const path = require("path");
const locale = require("../src/locales/pl/translation.json");

const { home, about, services, skills, portfolio, experience, contact, privacyPolicy } = locale;

const heading = (text) => ({ tag: "h2", text });
const paragraph = (text) => ({ tag: "p", text });
const list = (items) => ({ tag: "ul", items });
const titled = ({ title, desc }) => `${title}: ${desc}`;

const skillNames = () => {
    const source = fs.readFileSync(path.resolve(__dirname, "../src/components/skills/Skills.js"), "utf8");
    const names = [...source.matchAll(/\{ name(Key)?: "([^"]+)"/g)]
        .map(([, isKey, value]) => (isKey ? skills.names[value] : value));
    if (!names.length || names.includes(undefined)) {
        throw new Error("Nie odczytano umiejętności ze Skills.js");
    }
    return [...new Set(names)];
};

const homeContent = () => [
    paragraph(`${home.headline.primary} ${home.headline.secondary}`),
    paragraph(`${home.profile.name} - ${home.profile.roles}`),
    paragraph(`${home.intro.question} ${home.intro.answer}`),
    paragraph(home.intro.collaboration),
    list(Object.values(home.stats).map(({ num, label }) => `${num} ${label}`))
];

const aboutContent = () => {
    const { facts } = about;
    const certificates = Object.keys(facts).filter((key) => /^cert\d+Name$/.test(key)).map((key) => facts[key]);
    return [
        paragraph(about.p1),
        heading(about.approachTitle),
        paragraph(about.approachIntro),
        list(Object.values(about.points)),
        heading(about.growthTitle),
        paragraph(about.growth),
        heading(about.goalTitle),
        paragraph(about.goal),
        list(["location", "status", "languages", "education"].map((key) => `${facts[`${key}Title`]}: ${facts[`${key}Value`]}`)),
        heading(facts.certsTitle),
        list(certificates),
        heading(about.softSkillsTitle),
        list(Object.values(about.traits).filter(({ name }) => name).map(({ name, desc }) => `${name}: ${desc}`))
    ];
};

const servicesContent = () => [
    paragraph(services.intro),
    ...[1, 2, 3, 4].map((n) => services[`card${n}`]).flatMap(({ title, desc, forWhom }) => [
        heading(title),
        paragraph(desc),
        paragraph(`${services.forWhomLabel} ${forWhom}`)
    ]),
    heading(services.howTitle),
    list([1, 2, 3, 4].map((n) => titled(services[`step${n}`]))),
    heading(services.whyTitle),
    list([1, 2, 3, 4].map((n) => titled(services[`why${n}`]))),
    heading(services.reviews.title),
    list(services.reviews.items.map(({ text, author, source }) => `${text} - ${author}, ${source}`)),
    heading(services.ctaTitle),
    paragraph(`${services.ctaSubtitle} ${services.ctaAccent}`)
];

const experienceContent = () => Object.values(experience.jobs).flatMap(({ where, date, loc, bullets }) => [
    heading(where),
    paragraph(`${date}, ${loc}`),
    list(Object.values(bullets))
]);

const skillsContent = () => [paragraph(skills.sub), list(skillNames())];

const portfolioContent = () => [
    paragraph(portfolio.introHtml),
    paragraph(portfolio.introMore),
    paragraph(portfolio.noteHtml),
    list(Object.values(portfolio.projects).map(({ title, goal }) => `${title}: ${goal}`))
];

const contactContent = () => [
    paragraph(contact.subtitle),
    paragraph(contact.sub),
    paragraph(`${contact.or} ${privacyPolicy.email}`)
];

const projectContent = ({ goal, description, highlights, tech }) => [
    paragraph(goal),
    heading(portfolio.page.about),
    paragraph(description),
    heading(portfolio.page.features),
    list(highlights),
    heading(portfolio.page.tech),
    list(tech)
];

const pages = {
    "/": homeContent,
    "/about/": aboutContent,
    "/services/": servicesContent,
    "/experience/": experienceContent,
    "/skills/": skillsContent,
    "/portfolio/": portfolioContent,
    "/contact/": contactContent
};

module.exports = (routePath, route) => (
    route.project ? projectContent(portfolio.projects[route.project]) : pages[routePath]()
);
