/**
 * Context File Manager
 * Manages .inline folder and context files for improved code suggestions
 */

import * as vscode from 'vscode';
import * as path from 'path';
import * as fs from 'fs';

export interface ContextFileConfig {
    autoGenerate: boolean;
    scanDepth: number;
    maxFiles: number;
    includePatterns: string[];
    excludePatterns: string[];
}

export interface ProjectContext {
    projectName: string;
    projectType: string;
    framework?: string;
    dependencies: Record<string, string>;
    structure: string[];
    conventions: {
        indentation: string;
        quotes: string;
        semicolons: boolean;
    };
    customContext?: string;
}

export class ContextFileManager {
    private static readonly INLINE_FOLDER = '.inline';
    private static readonly CONTEXT_FILE = 'context.md';
    private static readonly CUSTOM_SECTION_MARKER = '<!-- CUSTOM CONTEXT -->';

    private fileWatchers: Map<string, vscode.FileSystemWatcher> = new Map();
    private contextCache: Map<string, string> = new Map();

    /**
     * Initialize .inline folder in workspace
     */
    async initializeContextFolder(workspaceUri: vscode.Uri): Promise<void> {
        const inlineFolderUri = vscode.Uri.joinPath(workspaceUri, ContextFileManager.INLINE_FOLDER);

        try {
            // Check if folder exists
            await vscode.workspace.fs.stat(inlineFolderUri);
            console.log(`[ContextFileManager] .inline folder already exists: ${inlineFolderUri.fsPath}`);
        } catch {
            // Create folder silently
            await vscode.workspace.fs.createDirectory(inlineFolderUri);
            console.log(`[ContextFileManager] Created .inline folder: ${inlineFolderUri.fsPath}`);
        }
    }

    /**
     * Generate context.md from workspace scan
     */
    async generateContextFile(
        workspaceUri: vscode.Uri,
        projectContext: ProjectContext
    ): Promise<void> {
        const contextFileUri = vscode.Uri.joinPath(
            workspaceUri,
            ContextFileManager.INLINE_FOLDER,
            ContextFileManager.CONTEXT_FILE
        );

        // Check if file exists and has custom content
        let customContent = '';
        try {
            const existingContent = await vscode.workspace.fs.readFile(contextFileUri);
            const existingText = new TextDecoder().decode(existingContent);
            customContent = this.extractCustomContent(existingText);
        } catch {
            // File doesn't exist yet
        }

        // Generate new content
        console.log('[ContextFileManager] Building content...');
        const content = this.buildContextContent(projectContext, customContent);
        console.log('[ContextFileManager] Content built, length:', content.length);

        // Write to file
        console.log(`[ContextFileManager] Writing to ${contextFileUri.fsPath}`);
        await vscode.workspace.fs.writeFile(
            contextFileUri,
            new TextEncoder().encode(content)
        );

        console.log(`[ContextFileManager] Generated context.md: ${contextFileUri.fsPath}`);

        // Clear cache
        this.contextCache.delete(workspaceUri.toString());
    }

    /**
     * Load all context files from .inline folder
     * Optimized with caching to avoid redundant disk I/O
     */
    async loadContextFiles(workspaceUri: vscode.Uri): Promise<string> {
        const cacheKey = workspaceUri.toString();

        // Check cache first
        const cached = this.contextCache.get(cacheKey);
        if (cached !== undefined) {
            return cached;
        }

        const inlineFolderUri = vscode.Uri.joinPath(workspaceUri, ContextFileManager.INLINE_FOLDER);

        try {
            // Read all files in .inline folder
            const files = await vscode.workspace.fs.readDirectory(inlineFolderUri);
            let combinedContext = '';

            // Sort files to ensure stable context order (prioritize context.md)
            files.sort((a, b) => {
                if (a[0] === ContextFileManager.CONTEXT_FILE) return -1;
                if (b[0] === ContextFileManager.CONTEXT_FILE) return 1;
                return a[0].localeCompare(b[0]);
            });

            for (const [filename, fileType] of files) {
                if (fileType === vscode.FileType.File && this.isContextFile(filename)) {
                    const fileUri = vscode.Uri.joinPath(inlineFolderUri, filename);
                    try {
                        const content = await vscode.workspace.fs.readFile(fileUri);
                        const text = new TextDecoder().decode(content);

                        combinedContext += `\n// Context from ${filename}\n`;
                        combinedContext += text;
                        combinedContext += '\n';
                    } catch (e) {
                        console.warn(`[ContextFileManager] Failed to read ${filename}:`, e);
                    }
                }
            }

            // Cache the result (even if empty to avoid re-scanning)
            this.contextCache.set(cacheKey, combinedContext);

            return combinedContext;
        } catch (error) {
            console.warn('[ContextFileManager] Failed to load context directory:', error);
            // Cache error state as empty to avoid spamming
            this.contextCache.set(cacheKey, '');
            return '';
        }
    }

    /**
     * Watch context files for changes
     */
    watchContextFiles(workspaceUri: vscode.Uri): void {
        const watcherKey = workspaceUri.toString();

        // Dispose existing watcher if any
        this.fileWatchers.get(watcherKey)?.dispose();

        const pattern = new vscode.RelativePattern(
            workspaceUri,
            `${ContextFileManager.INLINE_FOLDER}/**/*.{md,txt,json}`
        );

        const watcher = vscode.workspace.createFileSystemWatcher(pattern);

        // Clear cache on any change
        const clearCache = () => {
            this.contextCache.delete(watcherKey);
            console.log('[ContextFileManager] Context cache cleared due to file change');
        };

        watcher.onDidChange(clearCache);
        watcher.onDidCreate(clearCache);
        watcher.onDidDelete(clearCache);

        this.fileWatchers.set(watcherKey, watcher);
    }

    /**
     * Extract custom content section from existing context file
     */
    private extractCustomContent(content: string): string {
        const marker = ContextFileManager.CUSTOM_SECTION_MARKER;
        const markerIndex = content.indexOf(marker);

        if (markerIndex === -1) {
            return '';
        }

        // Extract everything after the marker
        return content.substring(markerIndex + marker.length).trim();
    }

    /**
     * Build context.md content
     */
    private buildContextContent(context: ProjectContext, customContent: string): string {
        let content = `# Project Context - ${context.projectName}\n\n`;
        content += `> Auto-generated by Inline extension\n`;
        content += `> Last updated: ${new Date().toISOString()}\n\n`;

        content += `---\n\n`;

        // Project Type
        content += `## Project Type\n\n`;
        content += `- **Type**: ${context.projectType}\n`;
        if (context.framework) {
            content += `- **Framework**: ${context.framework}\n`;
        }
        content += '\n';

        // Dependencies
        if (Object.keys(context.dependencies).length > 0) {
            content += `## Key Dependencies\n\n`;
            const deps = Object.entries(context.dependencies)
                .slice(0, 10) // Top 10
                .map(([name, version]) => `- \`${name}\`: ${version}`)
                .join('\n');
            content += deps + '\n\n';
        }

        // Project Structure
        if (context.structure.length > 0) {
            content += `## Project Structure\n\n`;
            content += '```\n';
            content += context.structure.join('\n');
            content += '\n```\n\n';
        }

        // Coding Conventions
        content += `## Coding Conventions\n\n`;
        content += `- **Indentation**: ${context.conventions.indentation}\n`;
        content += `- **Quotes**: ${context.conventions.quotes}\n`;
        content += `- **Semicolons**: ${context.conventions.semicolons ? 'Yes' : 'No'}\n\n`;

        // Template-based patterns (NEW)
        const { ContextTemplates } = require('./context-templates');
        const templateContent = ContextTemplates.buildFromTemplate(context);
        if (templateContent) {
            content += templateContent;
        }

        // Custom Context Section
        content += `---\n\n`;
        content += `## Custom Context\n\n`;
        content += `${ContextFileManager.CUSTOM_SECTION_MARKER}\n\n`;

        if (customContent) {
            content += customContent + '\n';
        } else {
            content += `<!-- Add your custom project context below -->\n`;
            content += `<!-- This section will be preserved during regeneration -->\n\n`;
            content += `### Examples:\n`;
            content += `- Project-specific patterns\n`;
            content += `- Common utilities and helpers\n`;
            content += `- API endpoints and data models\n`;
            content += `- Business logic and domain knowledge\n`;
        }

        return content;
    }

    /**
     * Check if file is a context file
     */
    private isContextFile(filename: string): boolean {
        const ext = path.extname(filename).toLowerCase();
        return ['.md', '.txt', '.json'].includes(ext);
    }

    /**
     * Get configuration
     */
    getConfig(): ContextFileConfig {
        const config = vscode.workspace.getConfiguration('inline.context');

        return {
            autoGenerate: config.get<boolean>('autoGenerate', true),
            scanDepth: config.get<number>('scanDepth', 3),
            maxFiles: config.get<number>('maxFiles', 1000),
            includePatterns: config.get<string[]>('includePatterns', [
                '**/*.ts', '**/*.js', '**/*.tsx', '**/*.jsx',
                '**/*.py', '**/*.java', '**/*.go', '**/*.rs'
            ]),
            excludePatterns: config.get<string[]>('excludePatterns', [
                '**/node_modules/**',
                '**/dist/**',
                '**/build/**',
                '**/.git/**',
                '**/out/**'
            ])
        };
    }

    /**
     * Dispose all watchers
     */
    dispose(): void {
        for (const watcher of this.fileWatchers.values()) {
            watcher.dispose();
        }
        this.fileWatchers.clear();
        this.contextCache.clear();
    }
}
