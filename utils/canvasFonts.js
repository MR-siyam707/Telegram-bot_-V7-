const fs = require("fs");
const { registerFont } = require("canvas");

// Register Unicode fonts supplied by the Docker/Nixpacks runtime.
const fontFiles = [
  ["/usr/share/fonts/truetype/noto/NotoSansBengali-Regular.ttf", "Noto Sans Bengali", "400"],
  ["/usr/share/fonts/truetype/noto/NotoSansBengali-Bold.ttf", "Noto Sans Bengali", "700"],
  ["/usr/share/fonts/truetype/noto/NotoSans-Regular.ttf", "Noto Sans", "400"],
  ["/usr/share/fonts/truetype/noto/NotoSans-Bold.ttf", "Noto Sans", "700"],
  ["/usr/share/fonts/truetype/noto/NotoSansSymbols2-Regular.ttf", "Noto Sans Symbols 2", "400"]
];

const registered = [];
for (const [fontPath, family, weight] of fontFiles) {
  if (!fs.existsSync(fontPath)) continue;
  try {
    registerFont(fontPath, { family, weight });
    registered.push({ family, weight, path: fontPath });
  } catch (error) {
    console.warn("[Canvas Fonts] Could not register", fontPath, error.message);
  }
}

if (!registered.length) {
  console.warn("[Canvas Fonts] Noto fonts not found. Use the repository Dockerfile or install fonts-noto-core, fonts-noto-extra and fonts-noto-color-emoji on the host.");
}

module.exports = { registeredFonts: registered };
