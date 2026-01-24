import { CodeContext } from '@inline/shared';

/**
 * Centralized post-processor for cleaning and validating LLM outputs.
 * 
 * Responsibilities:
 * - Remove markdown code blocks and formatting
 * - Extract code-only content
 * - Remove hallucinated imports/comments
 * - Validate syntax
 * - Sanitize output for display
 */
export class PostProcessor {
    /**
     * Clean raw LLM output by removing markdown, extra whitespace, and formatting.
     */
    public cleanOutput(raw: string): string {
        if (!raw) return '';

        let cleaned = raw;

        // Remove markdown code blocks (```language ... ```)
        cleaned = cleaned.replace(/^```[\w]*\s*/gm, '');
        cleaned = cleaned.replace(/```$/gm, '');

        // Remove inline code markers that might leak through
        cleaned = cleaned.replace(/`([^`]+)`/g, '$1');

        // Remove common LLM artifacts
        cleaned = cleaned.replace(/^(Here's|Here is|The code|This is|Output:).*$/gm, '');

        // Trim excessive blank lines (more than 2 consecutive)
        cleaned = cleaned.replace(/\n{3,}/g, '\n\n');

        // Trim leading/trailing whitespace
        cleaned = cleaned.trim();

        return cleaned;
    }

    /**
     * Extract only code content, removing explanations and comments.
     */
    public extractCodeOnly(text: string): string {
        if (!text) return '';

        // First clean markdown
        let code = this.cleanOutput(text);

        // Remove explanation paragraphs (lines that don't look like code)
        const lines = code.split('\n');
        const codeLines: string[] = [];

        for (const line of lines) {
            const trimmed = line.trim();

            // Skip empty lines at start
            if (codeLines.length === 0 && !trimmed) continue;

            // Skip lines that look like explanations
            if (this.isExplanationLine(trimmed)) continue;

            codeLines.push(line);
        }

        return codeLines.join('\n').trim();
    }

    /**
     * Check if a line looks like an explanation rather than code.
     */
    private isExplanationLine(line: string): boolean {
        if (!line) return false;

        // Common explanation patterns
        const explanationPatterns = [
            /^(This|The|Here|Now|First|Next|Then|Finally|Note|Remember)/i,
            /^(In this|To do|You can|We can|Let's|I've|I'll)/i,
            /\?$/,  // Questions
            /^(Explanation|Description|Summary):/i
        ];

        return explanationPatterns.some(pattern => pattern.test(line));
    }

    /**
     * Remove hallucinated imports that don't exist in the context.
     */
    public removeHallucinations(code: string, context: CodeContext): string {
        if (!code || !context) return code;

        const lines = code.split('\n');
        const validLines: string[] = [];

        for (const line of lines) {
            const trimmed = line.trim();

            // Check for import statements
            if (this.isImportStatement(trimmed)) {
                // Only keep if it exists in context or is a standard library
                if (this.isValidImport(trimmed, context)) {
                    validLines.push(line);
                }
                // Skip hallucinated imports
                continue;
            }

            validLines.push(line);
        }

        return validLines.join('\n');
    }

    /**
     * Check if a line is an import statement.
     */
    private isImportStatement(line: string): boolean {
        return /^(import|from|require|using|include)\s+/.test(line);
    }

    /**
     * Validate if an import exists in context or is a standard library.
     */
    private isValidImport(importLine: string, context: CodeContext): boolean {
        // Check if import exists in context
        const existingImports = context.imports || [];
        // ImportInfo has a 'module' property
        if (existingImports.some(imp => importLine.includes(imp.module || ''))) {
            return true;
        }

        // Check for standard library imports (language-specific)
        const standardLibraries = this.getStandardLibraries(context.language);
        return standardLibraries.some(lib => importLine.includes(lib));
    }

    /**
     * Get standard library names for a language.
     */
    private getStandardLibraries(language: string): string[] {
        const libraries: Record<string, string[]> = {
            'typescript': ['react', 'node:', 'fs', 'path', 'util'],
            'javascript': ['react', 'node:', 'fs', 'path', 'util'],
            'python': ['os', 'sys', 'json', 'math', 'datetime', 're'],
            'java': ['java.util', 'java.io', 'java.lang'],
            'go': ['fmt', 'os', 'io', 'net', 'http'],
            'rust': ['std::', 'core::']
        };

        return libraries[language] || [];
    }

    /**
     * Validate syntax (basic check, not full parsing).
     */
    public validateSyntax(code: string, language: string): boolean {
        if (!code) return false;

        // Basic syntax checks per language
        switch (language) {
            case 'typescript':
            case 'javascript':
                return this.validateJavaScriptSyntax(code);
            case 'python':
                return this.validatePythonSyntax(code);
            default:
                // For other languages, just check it's not empty
                return code.trim().length > 0;
        }
    }

    /**
     * Basic JavaScript/TypeScript syntax validation.
     */
    private validateJavaScriptSyntax(code: string): boolean {
        // Check for balanced braces
        const openBraces = (code.match(/{/g) || []).length;
        const closeBraces = (code.match(/}/g) || []).length;

        // Check for balanced parentheses
        const openParens = (code.match(/\(/g) || []).length;
        const closeParens = (code.match(/\)/g) || []).length;

        // Check for balanced brackets
        const openBrackets = (code.match(/\[/g) || []).length;
        const closeBrackets = (code.match(/\]/g) || []).length;

        return openBraces === closeBraces &&
            openParens === closeParens &&
            openBrackets === closeBrackets;
    }

    /**
     * Basic Python syntax validation.
     */
    private validatePythonSyntax(code: string): boolean {
        // Check for balanced parentheses and brackets
        const openParens = (code.match(/\(/g) || []).length;
        const closeParens = (code.match(/\)/g) || []).length;
        const openBrackets = (code.match(/\[/g) || []).length;
        const closeBrackets = (code.match(/\]/g) || []).length;

        // Check for proper indentation (no mixing tabs and spaces)
        const lines = code.split('\n');
        const hasSpaces = lines.some(line => /^ +/.test(line));
        const hasTabs = lines.some(line => /^\t+/.test(line));

        return openParens === closeParens &&
            openBrackets === closeBrackets &&
            !(hasSpaces && hasTabs); // Don't mix tabs and spaces
    }

    /**
     * Full processing pipeline: clean → extract → validate → sanitize.
     */
    public process(raw: string, context: CodeContext): string {
        // Step 1: Clean markdown and formatting
        let processed = this.cleanOutput(raw);

        // Step 2: Extract code only
        processed = this.extractCodeOnly(processed);

        // Step 3: Remove hallucinations
        processed = this.removeHallucinations(processed, context);

        // Step 4: Validate syntax
        if (!this.validateSyntax(processed, context.language)) {
            // If invalid, return original cleaned version
            return this.cleanOutput(raw);
        }

        return processed;
    }
}
