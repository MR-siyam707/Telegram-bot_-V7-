// Loads Telegram command modules in the bot's CommonJS runtime.
// Supports CommonJS and WhatsApp-style ESM default-export command files.
const fs = require("fs");
const Module = require("module");
const path = require("path");

function loadCommandModule(filePath) {
    const resolved = path.resolve(filePath);
    delete require.cache[resolved];

    const source = fs.readFileSync(resolved, "utf8").replace(/^\uFEFF/, "");
    const hasDefaultExport = /^\s*export\s+default\b/m.test(source);

    if (!hasDefaultExport) {
        return require(resolved);
    }

    let transformed = source;

    // Translate common static ESM imports to CommonJS so dependencies resolve
    // relative to the installed command file.
    transformed = transformed.replace(
        /^\s*import\s+(\w+)\s+from\s+(['"])([^'"]+)\2\s*;?\s*$/gm,
        (_, name, quote, specifier) =>
            "const " + name + " = (() => { const imported = require(" +
            JSON.stringify(specifier) +
            "); return imported && imported.__esModule ? imported.default : imported; })();"
    );

    transformed = transformed.replace(
        /^\s*import\s+\*\s+as\s+(\w+)\s+from\s+(['"])([^'"]+)\2\s*;?\s*$/gm,
        (_, name, quote, specifier) =>
            "const " + name + " = require(" + JSON.stringify(specifier) + ");"
    );

    transformed = transformed.replace(
        /^\s*import\s+\{([^}]+)\}\s+from\s+(['"])([^'"]+)\2\s*;?\s*$/gm,
        (_, members, quote, specifier) => {
            const normalized = members
                .split(",")
                .map(member => member.trim().replace(/\s+as\s+/, ": "))
                .filter(Boolean)
                .join(", ");
            return "const { " + normalized + " } = require(" + JSON.stringify(specifier) + ");";
        }
    );

    transformed = transformed.replace(
        /^\s*import\s+(['"])([^'"]+)\1\s*;?\s*$/gm,
        (_, quote, specifier) => "require(" + JSON.stringify(specifier) + ");"
    );

    if (/^\s*import\s/m.test(transformed)) {
        throw new Error("Unsupported ESM import syntax in this command. Use a simple default, named, namespace, or side-effect import.");
    }

    transformed = transformed.replace(
        /^(\s*)export\s+default\s+/m,
        "$1module.exports = "
    );

    if (/^\s*export\s+(?!default\b)/m.test(transformed)) {
        throw new Error("Telegram command adapter supports one default export. Convert named exports to properties of the default command object.");
    }

    const compiled = new Module(resolved, module);
    compiled.filename = resolved;
    compiled.paths = Module._nodeModulePaths(path.dirname(resolved));
    compiled._compile(transformed, resolved);
    require.cache[resolved] = compiled;

    return compiled.exports;
}

module.exports = loadCommandModule;
