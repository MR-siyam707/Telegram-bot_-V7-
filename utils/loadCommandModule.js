// Loads Telegram command modules in the bot's CommonJS runtime.
// Supports native CommonJS and simple WhatsApp-style "export default { ... }" files.
const fs = require("fs");
const Module = require("module");
const path = require("path");

function loadCommandModule(filePath) {
    const resolved = path.resolve(filePath);
    delete require.cache[resolved];

    const source = fs.readFileSync(resolved, "utf8").replace(/^\\uFEFF/, "");
    const hasDefaultExport = /^\\s*export\\s+default\\b/m.test(source);

    if (!hasDefaultExport) {
        return require(resolved);
    }

    if (/^\\s*import\\s/m.test(source)) {
        throw new Error(
            "এই Telegram compatibility loader WhatsApp-style export default command সমর্থন করে; static import থাকলে সেটিকে CommonJS require-এ রূপান্তর করুন।"
        );
    }

    const transformed = source.replace(
        /^(\\s*)export\\s+default\\s+/m,
        "$1module.exports = "
    );

    const compiled = new Module(resolved, module);
    compiled.filename = resolved;
    compiled.paths = Module._nodeModulePaths(path.dirname(resolved));
    compiled._compile(transformed, resolved);
    require.cache[resolved] = compiled;

    return compiled.exports;
}

module.exports = loadCommandModule;
