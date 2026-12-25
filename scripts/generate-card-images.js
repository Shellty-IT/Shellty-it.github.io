const fs = require("node:fs/promises");
const path = require("node:path");
const sharp = require("sharp");
const { files } = require("../build/asset-manifest.json");
const { routes } = require("../src/seo/metadata.json");
const cardImage = require("../src/components/portfolio/cardImage");
const shareImage = require("./share-image");

const thumbnails = path.resolve(__dirname, "../src/assets/thumbnails");
const build = path.resolve(__dirname, "../build");

async function generateCardImages() {
    for (const name of await fs.readdir(thumbnails)) {
        const asset = files[`static/media/${name}`];
        if (!asset || !name.endsWith(".webp")) continue;
        const original = path.join(build, asset);
        const card = cardImage(original);
        const buffer = await sharp(original)
            .resize({ width: 960, withoutEnlargement: true })
            .webp({ quality: 87 })
            .toBuffer();
        if (buffer.length < (await fs.stat(original)).size) await fs.writeFile(card, buffer);
        else await fs.copyFile(original, card);
    }
}

async function generateShareImages() {
    await fs.mkdir(path.join(build, "og"), { recursive: true });
    for (const [routePath, { cover }] of Object.entries(routes)) {
        if (!cover) continue;
        await sharp(path.join(thumbnails, cover))
            .resize(1200, 630)
            .jpeg({ quality: 82, mozjpeg: true })
            .toFile(path.join(build, shareImage(routePath)));
    }
}

Promise.all([generateCardImages(), generateShareImages()]).catch(error => {
    console.error(error);
    process.exitCode = 1;
});
