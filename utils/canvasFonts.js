const fs = require("fs");
const { registerFont } = require("canvas");

// Register Unicode fonts when the host provides the standard Noto font packages.
// Fontconfig/Pango then performs glyph fallback for Bengali, Latin and symbols.
const fontFiles = [
  ["/usr/share/fonts/truetype/noto/NotoSansBengali-Regular.ttf", "Noto Sans Bengali"],
  ["/usr/share/fonts/truetype/noto/NotoSansBengali-Bold.ttf", "Noto Sans Bengali"],
  ["/usr/share/fonts/truetype/noto/NotoSans-Regular.ttf", "Noto Sans"],
  ["/usr/share/fonts/truetype/noto/NotoSans-Bold.ttf", "Noto Sans"],
  ["/usr/share/fonts/truetype/noto/NotoSansSymbols2-Regular.ttf", "Noto Sans Symbols 2"]
];

const registered = new Set();
for (const [fontPath, family] of fontFiles) {
  if (!fs.existsSync(fontPath)) continue;
  const key = fontPath + "|" + family;
  if (registered.has(key)) continue;
  try {
    registerFont(fontPath, { family });
    registered.add(key);
  } catch (error) {
    console.warn("[Canvas Fonts] Could not register", fontPath, error.message);
  }
}

if (registered.size === 0) {
  console.warn("[Canvas Fonts] Noto fonts not found. Install fonts-noto-core and fonts-noto-extra.");
}

module.exports = { registeredFonts: [...registered] };
