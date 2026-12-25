const fs = require("fs");
const path = require("path");
const metadata = require("../src/seo/metadata.json");
const pageContent = require("./page-content");
const shareImage = require("./share-image");

const buildDir = path.resolve(__dirname, "..", "build");
const templatePath = path.join(buildDir, "index.html");

const escapeHtml = (value) => String(value)
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const replaceRequired = (html, pattern, replacement, label) => {
    if (!pattern.test(html)) {
        throw new Error(`Nie znaleziono elementu SEO: ${label}`);
    }
    return html.replace(pattern, replacement);
};

const replaceMeta = (html, attribute, key, value) => {
    const tagPattern = new RegExp(
        `<meta\\b[^>]*\\b${attribute}="${escapeRegExp(key)}"[^>]*>`,
        "i"
    );
    const match = html.match(tagPattern);

    if (!match) {
        throw new Error(`Nie znaleziono meta ${attribute}="${key}"`);
    }

    const updatedTag = match[0].replace(
        /content="[^"]*"/i,
        `content="${escapeHtml(value)}"`
    );

    return html.replace(tagPattern, updatedTag);
};

const stripBrand = (title) => title
    .replace(/\s*\|\s*Shellty\s*$/i, "")
    .trim();

const plainText = (html) => escapeHtml(html.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim());

const renderBlock = ({ tag, text, items }) => (
    `<${tag}>${items ? items.map((item) => `<li>${plainText(item)}</li>`).join("") : plainText(text)}</${tag}>`
);

const renderFallbackContent = (routePath, route) => {
    const content = route.pl;
    const links = Object.entries(metadata.routes)
        .map(([pathName, routeItem]) => {
            const label = stripBrand(routeItem.pl.socialTitle || routeItem.pl.title);
            return `<li><a href="${escapeHtml(pathName)}">${escapeHtml(label)}</a></li>`;
        })
        .join("");

    return [
        '<main class="seo-fallback" aria-label="Treść strony">',
        `  <h1>${escapeHtml(stripBrand(content.title))}</h1>`,
        `  <p>${escapeHtml(content.description)}</p>`,
        ...pageContent(routePath, route).map(renderBlock),
        '  <nav aria-label="Najważniejsze podstrony">',
        `    <ul>${links}</ul>`,
        "  </nav>",
        "</main>"
    ].join("");
};

const renderBreadcrumb = (routePath) => {
    if (routePath === "/") {
        return "";
    }

    const segments = routePath.split("/").filter(Boolean);
    const trail = segments
        .map((_, index) => `/${segments.slice(0, index + 1).join("/")}/`)
        .filter((pathName) => metadata.routes[pathName]);
    const items = [
        { name: "Strona główna", item: `${metadata.siteUrl}/` },
        ...trail.map((pathName) => ({
            name: stripBrand(metadata.routes[pathName].pl.socialTitle || metadata.routes[pathName].pl.title),
            item: `${metadata.siteUrl}${pathName}`
        }))
    ];
    const data = {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        "itemListElement": items.map((entry, index) => ({
            "@type": "ListItem",
            "position": index + 1,
            ...entry
        }))
    };

    return `<script type="application/ld+json">${JSON.stringify(data)}</script>`;
};

const fallbackVisibilityStyles = [
    "<style>",
    "  .seo-fallback { display: none !important; }",
    "</style>",
    "<noscript>",
    "  <style>",
    "    .seo-fallback { display: block !important; }",
    "  </style>",
    "</noscript>"
].join("");

const renderPage = (template, routePath, route) => {
    const content = route.pl;
    const canonical = `${metadata.siteUrl}${routePath}`;
    let html = template;

    html = replaceRequired(
        html,
        /<html\b[^>]*\blang="[^"]*"[^>]*>/i,
        (tag) => tag.replace(/lang="[^"]*"/i, 'lang="pl"'),
        "html[lang]"
    );
    html = replaceRequired(
        html,
        /<title>.*?<\/title>/i,
        `<title>${escapeHtml(content.title)}</title>`,
        "title"
    );
    html = replaceRequired(
        html,
        /<link\b[^>]*\brel="canonical"[^>]*>/i,
        `<link rel="canonical" href="${escapeHtml(canonical)}" />`,
        "canonical"
    );
    html = replaceMeta(html, "name", "description", content.description);
    html = replaceMeta(html, "name", "robots", "index, follow");
    html = replaceMeta(html, "property", "og:url", canonical);
    html = replaceMeta(html, "property", "og:title", content.socialTitle);
    html = replaceMeta(html, "property", "og:description", content.socialDescription);
    html = replaceMeta(html, "property", "og:locale", "pl_PL");
    html = replaceMeta(html, "name", "twitter:title", content.socialTitle);
    html = replaceMeta(html, "name", "twitter:description", content.socialDescription);
    if (route.cover) {
        const image = `${metadata.siteUrl}${shareImage(routePath)}`;
        const alt = stripBrand(content.socialTitle);
        html = replaceMeta(html, "property", "og:image", image);
        html = replaceMeta(html, "property", "og:image:alt", alt);
        html = replaceMeta(html, "name", "twitter:image", image);
        html = replaceMeta(html, "name", "twitter:image:alt", alt);
    }
    html = replaceRequired(
        html,
        /<div\s+id="root"><\/div>/i,
        `<div id="root">${renderFallbackContent(routePath, route)}</div>`,
        "root fallback"
    );
    html = replaceRequired(
        html,
        /<\/head>/i,
        `${fallbackVisibilityStyles}</head>`,
        "fallback visibility styles"
    );

    const breadcrumb = renderBreadcrumb(routePath);
    if (breadcrumb) {
        html = replaceRequired(
            html,
            /<\/head>/i,
            `${breadcrumb}</head>`,
            "breadcrumb structured data"
        );
    }

    if ((html.match(/<title>/gi) || []).length !== 1) {
        throw new Error(`Nieprawidłowa liczba title dla ${routePath}`);
    }
    if ((html.match(/<meta\s+name="description"/gi) || []).length !== 1) {
        throw new Error(`Nieprawidłowa liczba description dla ${routePath}`);
    }

    return html;
};

const renderSitemapXml = () => {
    const urls = Object.keys(metadata.routes)
        .map((routePath) => [
            "  <url>",
            `    <loc>${escapeHtml(`${metadata.siteUrl}${routePath}`)}</loc>`,
            "  </url>"
        ].join("\n"))
        .join("\n");

    return [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
        urls,
        "</urlset>",
        ""
    ].join("\n");
};

const renderSitemapTxt = () => `${Object.keys(metadata.routes)
    .map((routePath) => `${metadata.siteUrl}${routePath}`)
    .join("\n")}\n`;

if (!fs.existsSync(templatePath)) {
    throw new Error("Najpierw uruchom build Reacta.");
}

const assetFiles = JSON.parse(fs.readFileSync(path.join(buildDir, "asset-manifest.json"), "utf8")).files;

const assetPath = (name) => {
    if (!assetFiles[name]) {
        throw new Error(`Nie znaleziono ${name} w asset-manifest.json`);
    }
    return assetFiles[name];
};

const localeFiles = JSON.stringify({
    pl: assetPath("locale-pl-translation-json.js"),
    en: assetPath("locale-en-translation-json.js")
});

const localePreloadScript = "<script>(function(files){var lang;"
    + "try{lang=localStorage.getItem(\"i18nextLng\")}catch(e){}"
    + "if(lang!==\"en\")lang=\"pl\";"
    + "var link=document.createElement(\"link\");link.rel=\"preload\";link.as=\"script\";link.href=files[lang];"
    + `document.head.appendChild(link)})(${localeFiles})</script>`;

const logoPreloadLink = `<link rel="preload" as="image" href="${escapeHtml(assetPath("static/media/logo_3d.webp"))}">`;

const template = replaceRequired(
    fs.readFileSync(templatePath, "utf8"),
    /<link\b/i,
    (tag) => `${localePreloadScript}${tag}`,
    "locale preload"
);

const homeTemplate = replaceRequired(
    template,
    /<\/head>/i,
    `${logoPreloadLink}</head>`,
    "logo preload"
);

// GitHub Pages keeps the HTTP 404 status while React renders the existing
// NotFound component at the requested URL, without the query-string redirect.
const notFoundPage = replaceMeta(template, "name", "robots", "noindex, follow")
    .replace(/<link\b[^>]*\brel="canonical"[^>]*>/i, "")
    .replace(/<meta\b[^>]*\bproperty="og:url"[^>]*>/i, "")
    .replace(/<script\b[^>]*type="application\/ld\+json"[^>]*>[\s\S]*?<\/script>/gi, "")
    .replace(/<noscript>[^<]*<\/noscript>/i, "");
fs.writeFileSync(path.join(buildDir, "404.html"), notFoundPage, "utf8");

for (const [routePath, route] of Object.entries(metadata.routes)) {
    const outputPath = path.join(buildDir, route.output);
    fs.mkdirSync(path.dirname(outputPath), { recursive: true });
    fs.writeFileSync(outputPath, renderPage(routePath === "/" ? homeTemplate : template, routePath, route), "utf8");
}

fs.writeFileSync(path.join(buildDir, "sitemap.xml"), renderSitemapXml(), "utf8");
fs.writeFileSync(path.join(buildDir, "sitemap.txt"), renderSitemapTxt(), "utf8");

console.log(`Wygenerowano ${Object.keys(metadata.routes).length} stron SEO oraz mapy witryny.`);
