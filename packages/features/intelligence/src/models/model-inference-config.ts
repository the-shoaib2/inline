import * as vscode from 'vscode';

/**
 * Dynamic model configuration and inference.
 * Infers model capabilities from filenames, metadata, and user configuration.
 */
export class ModelInferenceConfig {
    /**
     * Get all supported code languages.
     * Returns a comprehensive list of common programming languages.
     */
    public static getAllSupportedLanguages(): string[] {
        // Comprehensive list of code languages
        return [
            // Popular languages
            'python', 'javascript', 'typescript', 'java', 'cpp', 'c', 'go', 'rust',
            'ruby', 'php', 'swift', 'kotlin', 'csharp', 'scala', 'dart', 'lua',

            // Functional languages
            'haskell', 'elixir', 'clojure', 'ocaml', 'fsharp', 'erlang', 'scheme',

            // Systems/Low-level
            'zig', 'nim', 'crystal', 'fortran', 'cobol', 'assembly',

            // Scripting
            'perl', 'r', 'julia', 'bash', 'shell', 'powershell',

            // Web
            'html', 'css', 'scss', 'sass', 'less', 'jsx', 'tsx', 'vue', 'svelte',

            // Data/Config
            'sql', 'yaml', 'json', 'xml', 'toml', 'ini',

            // Markup/Documentation
            'markdown', 'latex', 'restructuredtext',

            // Blockchain
            'solidity', 'vyper', 'move',

            // Query
            'graphql', 'sparql'
        ];
    }

    /**
     * Infer supported languages from model name/architecture.
     */
    public static inferLanguagesFromModel(modelName: string, architecture?: string): string[] {
        const name = (modelName + (architecture || '')).toLowerCase();

        // Language-specific models
        if (name.includes('python') || name.includes('pycode')) {
            return ['python'];
        }
        if (name.includes('javascript') || name.includes('jscode')) {
            return ['javascript', 'typescript', 'jsx', 'tsx'];
        }
        if (name.includes('java') && !name.includes('javascript')) {
            return ['java', 'kotlin', 'scala'];
        }
        if (name.includes('sql')) {
            return ['sql', 'plsql', 'mysql', 'postgresql'];
        }

        // Multi-language code models (most common)
        if (name.includes('code') || name.includes('coder') || name.includes('starcoder') ||
            name.includes('codellama') || name.includes('deepseek')) {
            // Return all code languages
            return this.getAllSupportedLanguages();
        }

        // General-purpose models - support all languages
        return ['all'];
    }

    /**
     * Infer context window size from model metadata.
     */
    public static inferContextWindow(
        modelName: string,
        architecture?: string,
        parameterCount?: string
    ): number {
        const name = (modelName + (architecture || '')).toLowerCase();

        // Known architectures with specific context windows

        // Large context models (32K+)
        if (name.includes('mistral') || name.includes('mixtral')) {
            return 32768; // Mistral has 32K context
        }
        if (name.includes('qwen')) {
            return 32768; // Qwen 2.5 has 32K context
        }

        // Medium context models (8K-16K)
        if (name.includes('llama-3') || name.includes('llama3')) {
            return 8192; // Llama 3 has 8K context
        }
        if (name.includes('deepseek')) {
            return 16384; // DeepSeek has 16K context
        }
        if (name.includes('gemma') || name.includes('codegemma')) {
            return 8192; // Gemma has 8K context
        }

        // Small/efficient models (2K-4K)
        if (name.includes('phi')) {
            return 4096; // Phi has 4K context
        }
        if (name.includes('tinyllama')) {
            return 2048; // TinyLlama has 2K context
        }
        if (name.includes('smollm')) {
            return 2048; // SmolLM has 2K context
        }
        if (name.includes('minicpm')) {
            return 4096; // MiniCPM has 4K context
        }
        if (name.includes('stablelm')) {
            return 4096; // StableLM has 4K context
        }
        if (name.includes('openelm')) {
            return 2048; // OpenELM has 2K context
        }

        // Infer from parameter count (larger models often have larger context)
        if (parameterCount) {
            const match = parameterCount.match(/([\d.]+)[bB]/);
            if (match) {
                const params = parseFloat(match[1]);
                if (params >= 13) return 16384; // 13B+ models
                if (params >= 7) return 8192;   // 7B+ models
                if (params >= 3) return 4096;   // 3B+ models
                if (params >= 1) return 2048;   // 1B+ models
                return 2048; // Sub-1B models
            }
        }

        // Default based on user config or conservative 4K
        const config = vscode.workspace.getConfiguration('inline');
        return config.get<number>('defaultContextWindow', 4096);
    }

    /**
     * Infer architecture from filename patterns.
     */
    public static inferArchitecture(filename: string): string {
        const name = filename.toLowerCase();

        // Large models
        if (name.includes('llama')) return 'llama';
        if (name.includes('mistral') || name.includes('mixtral')) return 'mistral';
        if (name.includes('qwen')) return 'qwen';
        if (name.includes('deepseek')) return 'deepseek';

        // Code-specific models
        if (name.includes('starcoder')) return 'starcoder';
        if (name.includes('codellama')) return 'codellama';
        if (name.includes('codegemma')) return 'gemma';

        // Small/efficient models
        if (name.includes('phi')) return 'phi';
        if (name.includes('tinyllama')) return 'tinyllama';
        if (name.includes('smollm')) return 'smollm';
        if (name.includes('minicpm')) return 'minicpm';
        if (name.includes('stablelm')) return 'stablelm';
        if (name.includes('openelm')) return 'openelm';

        // Other models
        if (name.includes('gemma')) return 'gemma';
        if (name.includes('yi')) return 'yi';

        // Default to llama (most common)
        return 'llama';
    }

    /**
     * Get default language list based on configuration.
     */
    public static getDefaultLanguages(): string[] {
        const config = vscode.workspace.getConfiguration('inline');
        const customLanguages = config.get<string[]>('defaultLanguages');

        if (customLanguages && customLanguages.length > 0) {
            return customLanguages;
        }

        // Default to all supported languages
        return this.getAllSupportedLanguages();
    }

    /**
     * Estimate RAM requirements from model size.
     */
    public static estimateRAM(sizeBytes: number): number {
        const sizeGB = sizeBytes / (1024 * 1024 * 1024);

        // Rule of thumb: model size + 2GB overhead for context and processing
        return Math.ceil(sizeGB) + 2;
    }
}
