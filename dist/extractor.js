import { readFileSync } from "fs";
// Export patterns
const EXPORT_FUNCTION = /^export\s+(?:async\s+)?function\s+(\w+)/;
const EXPORT_CLASS = /^export\s+class\s+(\w+)/;
const EXPORT_CONST = /^export\s+(?:const|let|var)\s+(\w+)/;
const EXPORT_TYPE = /^export\s+type\s+(\w+)/;
const EXPORT_INTERFACE = /^export\s+interface\s+(\w+)/;
const EXPORT_ABSTRACT_CLASS = /^export\s+abstract\s+class\s+(\w+)/;
const EXPORT_ENUM = /^export\s+(?:const\s+)?enum\s+(\w+)/;
const EXPORT_DEFAULT = /^export\s+default\s+/;
// export { foo, bar as baz }
const EXPORT_NAMED_BLOCK = /^export\s*\{([^}]+)\}/;
// export { foo } from '...' — re-export, we still record the alias
const EXPORT_REEXPORT = /^export\s*\{[^}]+\}\s*from\s*['"][^'"]+['"]/;
// Import patterns
const IMPORT_DEFAULT_AND_NAMED = /^import\s+(?:type\s+)?(\w+)?\s*,?\s*\{([^}]+)\}\s*from\s*['"]([^'"]+)['"]/;
const IMPORT_DEFAULT_ONLY = /^import\s+(?:type\s+)?(\w+)\s+from\s*['"]([^'"]+)['"]/;
const IMPORT_NAMED_ONLY = /^import\s+(?:type\s+)?\{([^}]+)\}\s*from\s*['"]([^'"]+)['"]/;
const IMPORT_NAMESPACE = /^import\s+(?:type\s+)?\*\s+as\s+(\w+)\s+from\s*['"]([^'"]+)['"]/;
const IMPORT_SIDE_EFFECT = /^import\s+['"]([^'"]+)['"]/;
function stripComments(line) {
    // Strip inline // comments (not inside strings — good enough for our purposes)
    return line.replace(/\/\/.*$/, "").trim();
}
export function extractExports(filePath) {
    let src;
    try {
        src = readFileSync(filePath, "utf8");
    }
    catch {
        return [];
    }
    const lines = src.split("\n");
    const symbols = [];
    for (let i = 0; i < lines.length; i++) {
        const raw = lines[i];
        const line = stripComments(raw);
        if (!line.startsWith("export"))
            continue;
        const lineNumber = i + 1;
        // Skip re-exports from other modules (barrel style) — they reference other files
        if (EXPORT_REEXPORT.test(line))
            continue;
        let m;
        if ((m = line.match(EXPORT_FUNCTION))) {
            symbols.push({ name: m[1], file: filePath, line: lineNumber, kind: "function" });
        }
        else if ((m = line.match(EXPORT_ABSTRACT_CLASS)) || (m = line.match(EXPORT_CLASS))) {
            symbols.push({ name: m[1], file: filePath, line: lineNumber, kind: "class" });
        }
        else if ((m = line.match(EXPORT_ENUM))) {
            symbols.push({ name: m[1], file: filePath, line: lineNumber, kind: "const" });
        }
        else if ((m = line.match(EXPORT_CONST))) {
            symbols.push({ name: m[1], file: filePath, line: lineNumber, kind: "const" });
        }
        else if ((m = line.match(EXPORT_TYPE))) {
            symbols.push({ name: m[1], file: filePath, line: lineNumber, kind: "type" });
        }
        else if ((m = line.match(EXPORT_INTERFACE))) {
            symbols.push({ name: m[1], file: filePath, line: lineNumber, kind: "interface" });
        }
        else if (EXPORT_DEFAULT.test(line)) {
            symbols.push({ name: "default", file: filePath, line: lineNumber, kind: "default" });
        }
        else if ((m = line.match(EXPORT_NAMED_BLOCK))) {
            const names = m[1].split(",").map((s) => s.trim()).filter(Boolean);
            for (const raw of names) {
                // "foo as bar" — the exported name is "bar"
                const parts = raw.split(/\s+as\s+/);
                const exportedName = (parts[1] ?? parts[0]).trim();
                if (exportedName) {
                    symbols.push({ name: exportedName, file: filePath, line: lineNumber, kind: "unknown" });
                }
            }
        }
    }
    return symbols;
}
export function extractImports(filePath) {
    let src;
    try {
        src = readFileSync(filePath, "utf8");
    }
    catch {
        return [];
    }
    const lines = src.split("\n");
    const symbols = [];
    let multiLine = "";
    for (let i = 0; i < lines.length; i++) {
        const raw = lines[i].trim();
        // Accumulate multi-line imports
        if (multiLine || raw.startsWith("import")) {
            multiLine += (multiLine ? " " : "") + raw;
            if (!raw.includes(";") && !raw.match(/from\s*['"][^'"]+['"]/)) {
                continue; // still accumulating
            }
        }
        else {
            continue;
        }
        const line = multiLine.replace(/\s+/g, " ").trim();
        multiLine = "";
        let m;
        if ((m = line.match(IMPORT_DEFAULT_AND_NAMED))) {
            const [, def, named, from] = m;
            if (def)
                symbols.push({ name: def, fromFile: from, inFile: filePath });
            parseNamedImports(named, from, filePath, symbols);
        }
        else if ((m = line.match(IMPORT_NAMED_ONLY))) {
            const [, named, from] = m;
            parseNamedImports(named, from, filePath, symbols);
        }
        else if ((m = line.match(IMPORT_NAMESPACE))) {
            const [, ns, from] = m;
            symbols.push({ name: `* as ${ns}`, fromFile: from, inFile: filePath });
        }
        else if ((m = line.match(IMPORT_DEFAULT_ONLY))) {
            const [, def, from] = m;
            if (def && def !== "type") {
                symbols.push({ name: def, fromFile: from, inFile: filePath });
            }
        }
        else if ((m = line.match(IMPORT_SIDE_EFFECT))) {
            // side effect imports — no named symbols
        }
    }
    return symbols;
}
function parseNamedImports(block, from, inFile, out) {
    const parts = block.split(",").map((s) => s.trim()).filter(Boolean);
    for (const part of parts) {
        // "foo as bar" — the local name is "bar", the exported name is "foo"
        const sides = part.split(/\s+as\s+/);
        const exportedName = sides[0].trim();
        if (exportedName && exportedName !== "type") {
            out.push({ name: exportedName, fromFile: from, inFile });
        }
    }
}
//# sourceMappingURL=extractor.js.map