export interface ExportedSymbol {
    name: string;
    file: string;
    line: number;
    kind: "function" | "class" | "const" | "type" | "interface" | "default" | "unknown";
}
export interface ImportedSymbol {
    name: string;
    fromFile: string;
    inFile: string;
}
export interface DeadExport {
    symbol: ExportedSymbol;
}
export interface AnalysisResult {
    dead: DeadExport[];
    totalFiles: number;
    totalExports: number;
}
export interface Config {
    src: string;
    extensions: string[];
    includeTests: boolean;
    ignorePatterns: string[];
    ignoreFiles: string[];
    fail: boolean;
}
//# sourceMappingURL=types.d.ts.map