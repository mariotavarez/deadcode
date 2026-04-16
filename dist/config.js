import { readFileSync, existsSync } from "fs";
import { resolve } from "path";
const DEFAULTS = {
    src: "src",
    extensions: [".ts", ".tsx", ".js", ".jsx"],
    includeTests: false,
    ignorePatterns: [],
    ignoreFiles: [],
    fail: false,
};
export function loadConfig(cwd, argv) {
    const rcPath = resolve(cwd, ".deadcoderc.json");
    let rc = {};
    if (existsSync(rcPath)) {
        try {
            rc = JSON.parse(readFileSync(rcPath, "utf8"));
        }
        catch {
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
function parseArgs(argv) {
    const result = {};
    for (const arg of argv) {
        if (arg.startsWith("--")) {
            const eq = arg.indexOf("=");
            if (eq !== -1) {
                result[arg.slice(2, eq)] = arg.slice(eq + 1);
            }
            else {
                result[arg.slice(2)] = true;
            }
        }
    }
    return result;
}
function parseExtensions(ext) {
    if (typeof ext !== "string")
        return null;
    return ext.split(",").map((e) => (e.startsWith(".") ? e : `.${e}`));
}
//# sourceMappingURL=config.js.map