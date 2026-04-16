# Design Document — deadcode

> Architecture and design decisions for the `deadcode` static analysis CLI.

---

## Overview

`deadcode` is a zero-dependency Node.js CLI that identifies exported symbols in TypeScript/JavaScript projects that are never imported anywhere. It is intentionally simple: regex-based extraction, no compiler invocation, no AST library.

---

## Goals

| Goal | Decision |
|------|----------|
| Zero runtime dependencies | Use only `node:fs`, `node:path`, `node:readline` |
| Fast cold start | No TypeScript compiler, no heavy AST library |
| Easy to reason about | Each module has one clear job |
| Safe for CI | Exit 0 by default; opt-in `--fail` |
| Portable | Pure ESM, Node 20+, no platform-specific code |

---

## Module Responsibilities

```
src/
  index.ts      CLI entry — parse argv, orchestrate, exit code
  config.ts     Merge CLI flags + .deadcoderc.json into Config
  walker.ts     Recursively walk a directory, filter by extension
  extractor.ts  Regex-based export and import extraction per file
  analyzer.ts   Cross-reference exports vs imports, return dead list
  reporter.ts   Format and print results grouped by file
  types.ts      Shared TypeScript interfaces
```

### Data Flow

```
argv + .deadcoderc.json
        │
        ▼
     config.ts  ──► Config
        │
        ▼
     walker.ts  ──► string[] (file paths)
        │
        ├──► extractor.ts  ──► ExportedSymbol[] (per file)
        │
        └──► extractor.ts  ──► ImportedSymbol[] (per file)
                │
                ▼
            analyzer.ts  ──► AnalysisResult { dead[], totalFiles, totalExports }
                │
                ▼
            reporter.ts  ──► stdout
```

---

## Key Design Decisions

### 1. Regex over AST

Using a TypeScript/Babel AST would be more accurate, but:

- Adds heavy dependencies (`typescript`, `@babel/parser`)
- Significantly increases cold-start time
- Requires maintaining compatibility with new syntax

Regex covers the common cases well enough for a "quick audit" tool. Accuracy tradeoffs are clearly documented.

### 2. Index File Exclusion

`index.ts` barrel files are excluded from **export collection** (not from import tracking). This is because barrel files exist specifically to re-export — if we recorded their exports, every symbol they forward would appear unused (because consumers import from the barrel, not the barrel's sources).

This is configurable via `.deadcoderc.json` `ignoreFiles`.

### 3. Exit Code Strategy

Exit 0 by default makes `deadcode` informational. Many projects have intentionally exported-but-unused symbols (public API surface, library entrypoints). Opt-in `--fail` makes it a gate.

### 4. Path Resolution

Import specifiers are resolved relative to the importing file using `node:path`. The resolver tries:

1. Exact path
2. Path + each configured extension
3. Path + `/index` + each configured extension

External package imports (no leading `./` or `../`) are ignored — we only care about intra-project references.

### 5. Namespace Import Handling

`import * as X from './foo'` is treated as "all exports of foo are used." We record the wildcard key `${resolvedFile}::*` and check for it before flagging any export from that file.

---

## Accuracy Tradeoffs

| Scenario | Handled? | Notes |
|----------|----------|-------|
| Named exports | ✓ | `export function`, `export const`, etc. |
| Default exports | ✓ | Tracked as `"default"` |
| Re-exports (`export { x } from '...'`) | Skipped | Would be false positives |
| Namespace imports (`* as X`) | ✓ | Marks entire file as used |
| Dynamic imports | ✗ | Invisible to regex |
| String-keyed access | ✗ | Invisible to static analysis |
| Type-only imports | ✓ | `import type { T }` patterns recognized |
| Decorator usage | ✗ | Not tracked |

---

## Extension Points

Future improvements that preserve the zero-dependency constraint:

- **`--json` flag**: Output structured JSON for piping into other tools
- **`--ignore-default`**: Skip `export default` analysis (common false-positive source)
- **`--threshold=N`**: Only report files with N+ dead exports
- **Watch mode**: Re-run on file change using `fs.watch`

---

## References

- [VoltAgent Architecture Patterns](https://github.com/voltagent/voltagent) — inspiration for modular, single-responsibility design
- [awesome-design-docs](https://github.com/maturity-model/awesome-design-docs) — format and structure reference
- [ts-prune](https://github.com/nadeesha/ts-prune) — prior art, TypeScript compiler-based
- [knip](https://github.com/webpro-nl/knip) — comprehensive unused code detection
