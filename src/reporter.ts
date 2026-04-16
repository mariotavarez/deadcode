import { relative } from "path";
import type { AnalysisResult } from "./types.js";

// ANSI color codes
const RESET = "\x1b[0m";
const BOLD = "\x1b[1m";
const DIM = "\x1b[2m";
const BLUE = "\x1b[34m";
const RED = "\x1b[31m";
const YELLOW = "\x1b[33m";
const CYAN = "\x1b[36m";

function colorize(text: string, ...codes: string[]): string {
  if (!process.stdout.isTTY) return text;
  return codes.join("") + text + RESET;
}

export function report(result: AnalysisResult, cwd: string): void {
  const { dead } = result;

  if (dead.length === 0) {
    process.stdout.write(
      colorize("  No dead exports found. Everything looks used!", BOLD, CYAN) + "\n\n"
    );
    process.stdout.write(
      colorize(
        `  Analyzed ${result.totalFiles} files, ${result.totalExports} exports.\n`,
        DIM
      )
    );
    return;
  }

  // Group by file
  const byFile = new Map<string, typeof dead>();
  for (const d of dead) {
    const key = d.symbol.file;
    if (!byFile.has(key)) byFile.set(key, []);
    byFile.get(key)!.push(d);
  }

  process.stdout.write("\n");

  for (const [file, items] of byFile) {
    const rel = relative(cwd, file);
    process.stdout.write(colorize(`  ${rel}\n`, BOLD, BLUE));

    for (const { symbol } of items) {
      const kindLabel = symbol.kind === "unknown" ? "export" : `export ${symbol.kind}`;
      const name = colorize(symbol.name, BOLD);
      const lineRef = colorize(`(line ${symbol.line})`, DIM);
      const tag = colorize("— never imported", RED);
      process.stdout.write(`    ${kindLabel} ${name}  ${lineRef}  ${tag}\n`);
    }

    process.stdout.write("\n");
  }

  const fileCount = byFile.size;
  const summary =
    `  ${dead.length} dead export${dead.length === 1 ? "" : "s"} ` +
    `in ${fileCount} file${fileCount === 1 ? "" : "s"}. ` +
    `Safe to remove.`;

  process.stdout.write(colorize(summary, BOLD, YELLOW) + "\n");
  process.stdout.write(
    colorize(
      "  Note: Dynamic imports and string-based access not detected.\n",
      DIM
    )
  );
  process.stdout.write("\n");
}
