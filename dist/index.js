#!/usr/bin/env node
import { resolve } from "path";
import { existsSync } from "fs";
import { loadConfig } from "./config.js";
import { walkDirectory } from "./walker.js";
import { analyze } from "./analyzer.js";
import { report } from "./reporter.js";
const VERSION = "1.0.0";
function printHelp() {
    process.stdout.write(`
deadcode — Find dead exports in TypeScript/JavaScript projects

Usage:
  npx deadcode [options]

Options:
  --src=<dir>        Source directory to analyze (default: src)
  --ext=<exts>       Comma-separated file extensions (default: .ts,.tsx,.js,.jsx)
  --include-tests    Include test files (*.test.*, *.spec.*)
  --fail             Exit with code 1 if dead exports are found
  --version          Show version
  --help             Show this help

Config file:
  .deadcoderc.json   Optional config file in project root

Examples:
  npx deadcode
  npx deadcode --src=lib --ext=.ts
  npx deadcode --include-tests --fail
`);
}
async function main() {
    const argv = process.argv.slice(2);
    if (argv.includes("--help") || argv.includes("-h")) {
        printHelp();
        process.exit(0);
    }
    if (argv.includes("--version") || argv.includes("-v")) {
        process.stdout.write(`deadcode v${VERSION}\n`);
        process.exit(0);
    }
    const cwd = process.cwd();
    const config = loadConfig(cwd, argv);
    const srcDir = resolve(cwd, config.src);
    if (!existsSync(srcDir)) {
        process.stderr.write(`Error: Source directory "${srcDir}" does not exist.\n` +
            `Use --src=<dir> to specify a different directory.\n`);
        process.exit(1);
    }
    process.stdout.write(`\n  Analyzing files in ${config.src}/...\n`);
    const files = walkDirectory(srcDir, new Set(config.extensions), config.includeTests, config.ignorePatterns);
    process.stdout.write(`  Found ${files.length} file${files.length === 1 ? "" : "s"}.\n\n`);
    const result = analyze(files, config);
    report(result, cwd);
    if (config.fail && result.dead.length > 0) {
        process.exit(1);
    }
}
main().catch((err) => {
    process.stderr.write(`Unexpected error: ${String(err)}\n`);
    process.exit(1);
});
//# sourceMappingURL=index.js.map