import { readdirSync, statSync } from "fs";
import { join, extname, basename } from "path";

const TEST_PATTERNS = [/\.test\.[jt]sx?$/, /\.spec\.[jt]sx?$/, /__tests__/];

export function walkDirectory(
  dir: string,
  extensions: Set<string>,
  includeTests: boolean,
  ignorePatterns: string[]
): string[] {
  const results: string[] = [];
  const ignoredRe = ignorePatterns.map((p) => new RegExp(p));

  function recurse(current: string): void {
    let entries: string[];
    try {
      entries = readdirSync(current);
    } catch {
      return;
    }

    for (const entry of entries) {
      if (entry.startsWith(".") || entry === "node_modules") continue;

      const full = join(current, entry);
      let stat;
      try {
        stat = statSync(full);
      } catch {
        continue;
      }

      if (stat.isDirectory()) {
        recurse(full);
        continue;
      }

      if (!extensions.has(extname(entry))) continue;

      // Skip test files unless requested
      if (!includeTests && TEST_PATTERNS.some((re) => re.test(full))) continue;

      // Skip user-defined ignore patterns
      if (ignoredRe.some((re) => re.test(full))) continue;

      results.push(full);
    }
  }

  recurse(dir);
  return results;
}

export function isIndexFile(filePath: string): boolean {
  const base = basename(filePath);
  return /^index\.[jt]sx?$/.test(base);
}
