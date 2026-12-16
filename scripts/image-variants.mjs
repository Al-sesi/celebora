import { createRequire } from "module";
import fs from "fs";
import path from "path";
const require = createRequire(import.meta.url);
const sharp = require("sharp");

const root = process.cwd();
const imgDir = path.join(root, "public", "images");
const out = {};

const files = fs.readdirSync(imgDir).filter((f) => f.endsWith(".webp"));
for (const file of files) {
  const name = file.replace(/\.webp$/, "");
  const src = path.join(imgDir, file);
  const meta = await sharp(src).metadata();
  const widths = [...new Set([480, Math.min(meta.width, 900)])].sort((a, b) => a - b);
  const avif = [];
  for (const w of widths) {
    const target = `${name}-${w}.avif`;
    const dest = path.join(imgDir, target);
    if (!fs.existsSync(dest) || fs.statSync(dest).mtimeMs < fs.statSync(src).mtimeMs) {
      await sharp(src).resize({ width: w, withoutEnlargement: true }).avif({ quality: 45, effort: 4 }).toFile(dest);
    }
    avif.push({ f: target, w });
  }
  out[name] = { w: meta.width, h: meta.height, avif };
}

fs.writeFileSync(path.join(root, "lib", "image-variants.json"), JSON.stringify(out, null, 1) + "\n");
console.log("assets:", Object.keys(out).length);
