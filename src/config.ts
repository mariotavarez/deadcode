import { readFileSync, existsSync } from "fs";
import { resolve } from "path";
import type { Config } from "./types.js";

interface RcFile {
  src?: string;
  extensions?: string[];
  ignorePatterns?: string[];
  ignoreFiles?: string[];
  includeTests?: boolean;
}

const DEFAULTS: Config = {
  src: "src",
  extensions: [".ts", ".tsx", ".js", ".jsx"],
  includeTests: false,
  ignorePatterns: [],
  ignoreFiles: [],
  fail: false,
};

export function loadConfig(cwd: string, argv: string[]): Config {
  const rcPath = resolve(cwd, ".deadcoderc.json");
  let rc: RcFile = {};

  if (existsSync(rcPath)) {
    try {
      rc = JSON.parse(readFileSync(rcPath, "utf8")) as RcFile;
    } catch {
      process.stderr.write(`Warning: Could not parse .deadcoderc.json\n`);
    }
  }

  const args = parseArgs(argv);

  const srcArg = args.src;
  const includeTestsArg = args["include-tests"];
  const failArg = args.fail;

  return {
    src: typeof srcArg === "string" ? srcArg : (rc.src ?? DEFAULTS.src),
    extensions: parseExtensions(args.ext) ?? rc.extensions ?? DEFAULTS.extensions,
    includeTests: typeof includeTestsArg === "boolean" ? includeTestsArg : (rc.includeTests ?? DEFAULTS.includeTests),
    ignorePatterns: rc.ignorePatterns ?? DEFAULTS.ignorePatterns,
    ignoreFiles: rc.ignoreFiles ?? DEFAULTS.ignoreFiles,
    fail: typeof failArg === "boolean" ? failArg : DEFAULTS.fail,
  };
}

function parseArgs(argv: string[]): Record<string, string | boolean | undefined> {
  const result: Record<string, string | boolean | undefined> = {};
  for (const arg of argv) {
    if (arg.startsWith("--")) {
      const eq = arg.indexOf("=");
      if (eq !== -1) {
        result[arg.slice(2, eq)] = arg.slice(eq + 1);
      } else {
        result[arg.slice(2)] = true;
      }
    }
  }
  return result;
}

function parseExtensions(ext: string | boolean | undefined): string[] | null {
  if (typeof ext !== "string") return null;
  return ext.split(",").map((e) => (e.startsWith(".") ? e : `.${e}`));
}
