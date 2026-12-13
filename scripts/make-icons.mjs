import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { Resvg } from "@resvg/resvg-js";

const teal = "#0F766E";
const mid = "#14B8A6";
const green = "#3FE07A";

function svg({ rounded }) {
  const radius = rounded ? 118 : 0;
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${teal}"/>
      <stop offset="48%" stop-color="${mid}"/>
      <stop offset="100%" stop-color="${green}"/>
    </linearGradient>
  </defs>
  <rect width="512" height="512" rx="${radius}" fill="url(#g)"/>
  <rect x="148" y="118" width="216" height="286" rx="32" fill="none" stroke="#ffffff" stroke-width="28"/>
  <rect x="206" y="86" width="100" height="52" rx="16" fill="#ffffff"/>
  <path d="M188 268 l52 54 96-112" fill="none" stroke="#ffffff" stroke-width="32" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;
}

async function raster(svgText, width, file) {
  const resvg = new Resvg(svgText, {
    fitTo: { mode: "width", value: width },
    background: "rgba(0,0,0,0)",
  });
  await writeFile(file, resvg.render().asPng());
}

const root = path.resolve(import.meta.dirname, "..");
const icons = path.join(root, "public", "icons");
const app = path.join(root, "app");
await mkdir(icons, { recursive: true });

const rounded = svg({ rounded: true });
const bleed = svg({ rounded: false });
await writeFile(path.join(icons, "icon.svg"), rounded);
await writeFile(path.join(icons, "icon-maskable.svg"), bleed);
await raster(rounded, 512, path.join(icons, "icon-512.png"));
await raster(rounded, 192, path.join(icons, "icon-192.png"));
await raster(rounded, 32, path.join(icons, "favicon-32.png"));
await raster(rounded, 512, path.join(app, "icon.png"));
await raster(bleed, 512, path.join(icons, "icon-maskable-512.png"));
await raster(bleed, 180, path.join(icons, "apple-touch-icon.png"));
await raster(bleed, 180, path.join(app, "apple-icon.png"));
console.log("icons written");
