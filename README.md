# deadcode

> Find dead exports in TypeScript/JavaScript projects — unused functions, types, and constants you can safely delete.

![Demo](.github/demo.svg)

## Quick Start

```bash
npx deadcode
```

No install required. Scans your `src/` directory and shows every exported symbol that is never imported anywhere.

## Sample Output

```
  Analyzing files in src/...
  Found 34 files.

  src/utils/formatters.ts
    export function formatBytes        (line 12)  — never imported
    export function formatRelativeTime (line 28)  — never imported

  src/hooks/useDebounce.ts
    export function useDebounce        (line 5)   — never imported

  src/types/legacy.ts
    export type LegacyUser             (line 3)   — never imported
    export interface OldApiResponse    (line 11)  — never imported

  5 dead exports in 3 files. Safe to remove.
  Note: Dynamic imports and string-based access not detected.
```

## Options

| Flag | Default | Description |
|------|---------|-------------|
| `--src=<dir>` | `src` | Directory to scan |
| `--ext=<exts>` | `.ts,.tsx,.js,.jsx` | Comma-separated extensions |
| `--include-tests` | off | Include `*.test.*` / `*.spec.*` files |
| `--fail` | off | Exit code 1 if dead exports found (useful in CI) |
| `--help` | — | Show help |
| `--version` | — | Show version |

```bash
# Scan a different directory
npx deadcode --src=lib

# Only TypeScript files
npx deadcode --ext=.ts,.tsx

# Include test files in analysis
npx deadcode --include-tests

# Fail CI if dead exports exist
npx deadcode --fail
```

## Config File

Create `.deadcoderc.json` in your project root:

```json
{
  "src": "src",
  "extensions": [".ts", ".tsx"],
  "includeTests": false,
  "ignorePatterns": ["generated", "vendor"],
  "ignoreFiles": ["src/polyfills.ts"]
}
```

| Key | Type | Description |
|-----|------|-------------|
| `src` | `string` | Source directory |
| `extensions` | `string[]` | File extensions to scan |
| `includeTests` | `boolean` | Include test files |
| `ignorePatterns` | `string[]` | Regex patterns — matching paths are skipped |
| `ignoreFiles` | `string[]` | File substrings — matching paths are skipped |

CLI flags override `.deadcoderc.json` values.

## GitHub Actions

```yaml
name: Dead Code Check
on: [push, pull_request]

jobs:
  deadcode:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
      - name: Check for dead exports
        run: npx deadcode --src=src
        # Add --fail to block merges when dead exports are introduced:
        # run: npx deadcode --src=src --fail
```

## How It Works

`deadcode` uses pure static analysis — no compiler, no AST library, no dependencies:

1. **Walk** all `.ts/.tsx/.js/.jsx` files under `src/`
2. **Extract exports** per file using regex patterns:
   - `export function name`, `export const name`, `export class name`
   - `export type name`, `export interface name`, `export enum name`
   - `export default`, `export { name }`, `export { name as alias }`
3. **Extract imports** per file — every named symbol and its source path
4. **Resolve** relative import paths to absolute file paths
5. **Cross-reference**: any export not found in any import list is flagged

Index files (`index.ts`, `index.tsx`, etc.) are excluded from export collection — they are barrel files that typically just re-export everything, and treating them as dead would produce false positives.

## Limitations

- **Dynamic imports** (`import(variable)`) are not detected. If you dynamically import a module using a computed path, those exports will be reported as unused.
- **String-based access** (`obj['methodName']()`, `require(variable)`) is invisible to static analysis.
- **Barrel file re-exports**: If module A exports `foo`, barrel `index.ts` re-exports `foo`, and your code imports `foo` from the barrel, `deadcode` will correctly detect that `foo` from `index.ts` is used — but `foo` in `module A` is never directly imported. Use the barrel exclusion behavior (index files are skipped for export collection) to handle this.
- **Type-only imports/exports**: Partially supported. `import type { Foo }` is recognized, but some edge cases may be missed.
- **Monorepos**: `deadcode` analyzes one package at a time. Cross-package imports will not be tracked.

## Comparison

| Feature | deadcode | ts-prune | knip |
|---------|----------|----------|------|
| Zero dependencies | ✓ | ✗ (ts compiler) | ✗ |
| TypeScript AST | ✗ (regex) | ✓ | ✓ |
| Accuracy | Good | Better | Best |
| Speed | Very fast | Fast | Moderate |
| Config needed | None | None | Recommended |
| Unused files | ✗ | ✗ | ✓ |
| Unused deps | ✗ | ✗ | ✓ |
| JS support | ✓ | Partial | ✓ |
| npx (no install) | ✓ | ✓ | ✓ |

**When to use deadcode**: You want a fast, zero-dependency sanity check with no setup. Great for CI scripts and quick audits.

**When to use ts-prune**: You want TypeScript compiler-level accuracy and are okay with having `typescript` as a dependency.

**When to use knip**: You want a comprehensive audit — unused files, unused dependencies, unused exports — and are willing to spend time on configuration.

## Zero Dependencies

`deadcode` uses only Node.js built-ins: `fs`, `path`. No `node_modules` to install, no supply-chain risk, no version conflicts.

## License

MIT
