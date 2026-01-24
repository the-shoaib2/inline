
import * as vscode from 'vscode';
import * as path from 'path';

/**
 * Inverted Token Index for fast context retrieval (RAG-lite).
 * Maps tokens to files to allow O(1) lookup of relevant code.
 */
export class TokenIndex {
    // Inverted index: Token -> Set of File URIs
    private index: Map<string, Set<string>> = new Map();

    // File metadata: File URI -> Set of unique tokens in that file
    private fileTokens: Map<string, Set<string>> = new Map();

    // Document frequency: Token -> Number of documents containing it
    // Used to calculate IDF (Inverse Document Frequency) - rarity score
    private docFrequency: Map<string, number> = new Map();

    private totalDocuments: number = 0;

    // Common stop words to ignore (keeps index small and relevant)
    private static readonly STOP_WORDS = new Set([
        'if', 'else', 'for', 'while', 'return', 'function', 'class', 'const', 'let', 'var',
        'import', 'export', 'from', 'as', 'true', 'false', 'null', 'undefined', 'this',
        'new', 'try', 'catch', 'throw', 'async', 'await', 'extends', 'implements',
        'interface', 'type', 'public', 'private', 'protected', 'static', 'readonly',
        'string', 'number', 'boolean', 'void', 'any', 'object', 'array', 'map', 'set'
    ]);

    constructor() { }

    /**
     * Update the index for a specific file.
     */
    public update(uri: vscode.Uri, content: string): void {
        const filePath = uri.toString();
        const tokens = this.tokenize(content);

        // 1. Remove old entries for this file
        this.remove(uri);

        // 2. Add new tokens
        this.fileTokens.set(filePath, tokens);
        this.totalDocuments++;

        for (const token of tokens) {
            // Update inverted index
            if (!this.index.has(token)) {
                this.index.set(token, new Set());
            }
            this.index.get(token)!.add(filePath);

            // Update document frequency
            this.docFrequency.set(token, (this.docFrequency.get(token) || 0) + 1);
        }
    }

    /**
     * Remove a file from the index.
     */
    public remove(uri: vscode.Uri): void {
        const filePath = uri.toString();
        if (!this.fileTokens.has(filePath)) {
            return;
        }

        const tokens = this.fileTokens.get(filePath)!;
        this.fileTokens.delete(filePath);
        this.totalDocuments--;

        for (const token of tokens) {
            const fileSet = this.index.get(token);
            if (fileSet) {
                fileSet.delete(filePath);
                if (fileSet.size === 0) {
                    this.index.delete(token);
                }
            }

            const freq = this.docFrequency.get(token);
            if (freq) {
                if (freq <= 1) {
                    this.docFrequency.delete(token);
                } else {
                    this.docFrequency.set(token, freq - 1);
                }
            }
        }
    }

    /**
     * Search for relevant files based on a query (code snippet).
     * Uses simplified TF-IDF scoring.
     */
    public search(query: string, limit: number = 5, excludeUri?: vscode.Uri): Array<{ uri: string, score: number }> {
        const queryTokens = this.tokenize(query);
        const scores = new Map<string, number>();

        // Calculate scores
        for (const token of queryTokens) {
            const files = this.index.get(token);
            if (!files) continue;

            const idf = this.calculateIDF(token);

            for (const file of files) {
                if (excludeUri && file === excludeUri.toString()) continue;

                // Simple scoring: Sum of IDF for matching tokens
                // We could add Term Frequency (TF) here but boolean match is usually enough for code
                const currentScore = scores.get(file) || 0;
                scores.set(file, currentScore + idf);
            }
        }

        // Convert to array and sort
        const results = Array.from(scores.entries())
            .map(([uri, score]) => ({ uri, score }))
            .sort((a, b) => b.score - a.score)
            .slice(0, limit);

        return results;
    }

    /**
     * Parse text into unique normalized tokens.
     */
    private tokenize(text: string): Set<string> {
        // Split by non-alphanumeric characters (keep underscores)
        // This splits CamelCase? No, this regex splits by non-word chars.
        // We really want to split `UserAuth` -> `User`, `Auth` too? 
        // For now, let's stick to whole word tokens to avoid noise.
        const words = text.split(/[^a-zA-Z0-9_]+/);
        const tokens = new Set<string>();

        for (const word of words) {
            // Filter short words and stop words
            if (word.length < 3) continue;
            // if (/^\d+$/.test(word)) continue; // Skip pure numbers?

            // Normalize? Case sensitivity matters in code, but for retrieval,
            // case-insensitive is often safer to find `userAuth` vs `UserAuth`.
            // Let's go case-insensitive for the index.
            const lower = word.toLowerCase();

            if (!TokenIndex.STOP_WORDS.has(lower)) {
                tokens.add(lower);
            }
        }

        return tokens;
    }

    /**
     * Calculate Inverse Document Frequency.
     * High value = Rare token (Important)
     * Low value = Common token (Not important)
     */
    private calculateIDF(token: string): number {
        const docFreq = this.docFrequency.get(token) || 0;
        if (docFreq === 0) return 0;

        // standard IDF formula: log(TotalDocuments / (DocumentFrequency + 1)) + 1
        return Math.log(this.totalDocuments / (docFreq + 1)) + 1;
    }

    public getStats(): { documents: number, tokens: number } {
        return {
            documents: this.totalDocuments,
            tokens: this.index.size
        };
    }
}
