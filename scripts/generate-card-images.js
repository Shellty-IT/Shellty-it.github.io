const fs = require("node:fs/promises");
const path = require("node:path");
const sharp = require("sharp");
const { files } = require("../build/asset-manifest.json");
const cardImage = require("../src/components/portfolio/cardImage");

async function generateCardImages() {
    const thumbnails = path.resolve(__dirname, "../src/assets/thumbnails");
    const build = path.resolve(__dirname, "../build");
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

generateCardImages().catch(error => {
    console.error(error);
    process.exitCode = 1;
});
