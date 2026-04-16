import { resolve, dirname, join } from "path";
import { existsSync, statSync } from "fs";
import { extractExports, extractImports } from "./extractor.js";
import { isIndexFile } from "./walker.js";
/**
 * Try to resolve a relative specifier to an absolute path,
 * checking common extension variations.
 */
function resolveSpecifier(specifier, fromFile, extensions) {
    if (!specifier.startsWith("."))
        return null; // external package
    const base = resolve(dirname(fromFile), specifier);
    // Exact path
    if (existsSync(base) && !isDirectory(base))
        return base;
    // Try adding extensions
    for (const ext of extensions) {
        const candidate = base + ext;
        if (existsSync(candidate))
            return candidate;
    }
    // Try index files inside directory
    for (const ext of extensions) {
        const candidate = join(base, `index${ext}`);
        if (existsSync(candidate))
            return candidate;
    }
    return null;
}
function isDirectory(p) {
    try {
        return statSync(p).isDirectory();
    }
    catch {
        return false;
    }
}
export function analyze(files, config) {
    // Step 1: collect all exports
    const allExports = [];
    for (const file of files) {
        // Skip index files for export collection (they're barrel re-exports)
        if (isIndexFile(file))
            continue;
        // Skip user-configured files
        if (config.ignoreFiles.some((p) => file.includes(p)))
            continue;
        allExports.push(...extractExports(file));
    }
    // Step 2: collect all imports
    // key: `${absoluteFile}::${symbolName}` → imported
    const importedKeys = new Set();
    for (const file of files) {
        const imports = extractImports(file);
        for (const imp of imports) {
            const resolved = resolveSpecifier(imp.fromFile, imp.inFile, config.extensions);
            if (resolved) {
                importedKeys.add(`${resolved}::${imp.name}`);
                // If namespace import (* as X), mark all exports from that file as used
                if (imp.name.startsWith("* as ")) {
                    importedKeys.add(`${resolved}::*`);
                }
            }
            // Also track by raw specifier in case resolution fails
            importedKeys.add(`__raw__::${imp.fromFile}::${imp.name}`);
        }
    }
    // Step 3: find dead exports
    const dead = allExports.filter((sym) => {
        // If the whole file was namespace-imported, treat all its exports as used
        if (importedKeys.has(`${sym.file}::*`))
            return false;
        return !importedKeys.has(`${sym.file}::${sym.name}`);
    });
    return {
        dead: dead.map((symbol) => ({ symbol })),
        totalFiles: files.length,
        totalExports: allExports.length,
    };
}
//# sourceMappingURL=analyzer.js.map