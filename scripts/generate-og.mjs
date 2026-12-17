import sharp from "sharp";
import { mkdir } from "node:fs/promises";

const WIDTH = 1200;
const HEIGHT = 630;
const source = "public/images/286ee71d993eb283.webp";
const target = "public/og/celebora-og.jpg";

const overlay = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}">
  <defs>
    <linearGradient id="shade" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#16110c" stop-opacity="0.9"/>
      <stop offset="0.52" stop-color="#16110c" stop-opacity="0.62"/>
      <stop offset="0.82" stop-color="#16110c" stop-opacity="0.12"/>
      <stop offset="1" stop-color="#16110c" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="bottom" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0.55" stop-color="#16110c" stop-opacity="0"/>
      <stop offset="1" stop-color="#16110c" stop-opacity="0.55"/>
    </linearGradient>
    <linearGradient id="gold" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#e5cd96"/>
      <stop offset="0.5" stop-color="#c9a961"/>
      <stop offset="1" stop-color="#9d7a38"/>
    </linearGradient>
  </defs>
  <rect width="${WIDTH}" height="${HEIGHT}" fill="url(#shade)"/>
  <rect width="${WIDTH}" height="${HEIGHT}" fill="url(#bottom)"/>
  <rect x="72" y="96" width="56" height="3" fill="url(#gold)"/>
  <text x="72" y="150" font-family="Georgia, 'Times New Roman', serif" font-size="34" letter-spacing="10" fill="#f4ead8">CELEBORA</text>
  <text x="72" y="290" font-family="Georgia, 'Times New Roman', serif" font-size="68" fill="#fffaf1">Celebration websites</text>
  <text x="72" y="372" font-family="Georgia, 'Times New Roman', serif" font-size="68" fill="#fffaf1">that feel like yours.</text>
  <text x="72" y="452" font-family="'Segoe UI', Arial, sans-serif" font-size="26" fill="#e9dcc4">Invitations, gallery, RSVP and memories — one shareable link.</text>
  <text x="72" y="552" font-family="'Segoe UI', Arial, sans-serif" font-size="24" font-weight="600" letter-spacing="2" fill="#d9be7f">celebora.com.ng</text>
</svg>`);

await mkdir("public/og", { recursive: true });
await sharp(source)
  .resize(WIDTH, HEIGHT, { fit: "cover", position: "attention" })
  .composite([{ input: overlay, top: 0, left: 0 }])
  .jpeg({ quality: 86, mozjpeg: true })
  .toFile(target);
console.log(`Wrote ${target}`);
