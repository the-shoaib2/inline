/**
 * Workspace Scanner
 * Scans workspace to extract project information for context generation
 */

import * as vscode from 'vscode';
import * as path from 'path';
import { ProjectContext } from './context-file-manager';
import { LANGUAGE_DEFINITIONS } from './languages';
import { FileSystem, FileType } from './interfaces/file-system';
import { VSCodeFileSystem } from './services/vscode-fs';

interface PackageJson {
    dependencies?: Record<string, string>;
    devDependencies?: Record<string, string>;
}

export class WorkspaceScanner {
    private fs: FileSystem;

    constructor(fs?: FileSystem) {
        this.fs = fs || new VSCodeFileSystem();
    }
    /**
     * Scan workspace and build project context
     */
    async scanWorkspace(workspaceUri: vscode.Uri): Promise<ProjectContext> {
        console.log(`[WorkspaceScanner] Scanning workspace: ${workspaceUri.fsPath}`);

        const projectName = path.basename(workspaceUri.fsPath);

        // Run scanning tasks in parallel
        const [
            { projectType, framework },
            dependencies,
            structure,
            conventions
        ] = await Promise.all([
            this.detectProjectType(workspaceUri),
            this.extractDependencies(workspaceUri),
            this.analyzeFolderStructure(workspaceUri),
            this.detectCodingConventions(workspaceUri)
        ]);

        return {
            projectName,
            projectType,
            framework,
            dependencies,
            structure,
            conventions
        };
    }

    /**
     * Detect project type based on config files or extensions (Data-Driven)
     */
    private async detectProjectType(workspaceUri: vscode.Uri): Promise<{
        projectType: string;
        framework?: string;
    }> {
        // Iterate over definitions to find a match
        for (const [key, def] of Object.entries(LANGUAGE_DEFINITIONS)) {
            // Check all identifying patterns
            for (const pattern of def.identifyingFiles) {
                // If scanning root (no wildcard), check existence directly
                if (!pattern.includes('*')) {
                    if (await this.fileExists(workspaceUri, pattern)) {
                        require('fs').appendFileSync('fs_debug.log', `[detectProjectType] MATCHED: ${def.projectType} via exact file ${pattern}\n`);
                        return { projectType: def.projectType };
                    }
                } else {
                    // Wildcard check
                    if (await this.hasFiles(workspaceUri, pattern)) {
                        require('fs').appendFileSync('fs_debug.log', `[detectProjectType] MATCHED: ${def.projectType} via wildcard ${pattern}\n`);
                        return { projectType: def.projectType };
                    }
                }
            }
        }

        return {
            projectType: 'Unknown'
        };
    }

    /**
     * Check if workspace contains files matching pattern
     */
    private async hasFiles(workspaceUri: vscode.Uri, pattern: string): Promise<boolean> {
        const files = await this.fs.findFiles(new vscode.RelativePattern(workspaceUri, pattern).pattern, null, 1);
        if (files.length > 0) {
            console.log(`[WorkspaceScanner] Pattern '${pattern}' MATCHED file: ${files[0].fsPath}`);
        }
        return files.length > 0;
    }

    /**
     * Extract dependencies from package.json
     */
    private async extractDependencies(workspaceUri: vscode.Uri): Promise<Record<string, string>> {
        const packageJson = await this.readPackageJson(workspaceUri);

        if (packageJson) {
            const deps = {
                ...packageJson.dependencies,
                ...packageJson.devDependencies
            };

            // Return top 15 dependencies
            return Object.fromEntries(
                Object.entries(deps).slice(0, 15)
            );
        }

        return {};
    }

    /**
     * Analyze folder structure
     */
    /**
     * Analyze folder structure (up to 3 levels deep) and extract key symbols
     */
    private async analyzeFolderStructure(workspaceUri: vscode.Uri): Promise<string[]> {
        const structure: string[] = [];
        const MAX_DEPTH = 3;
        const IGNORED = new Set(['node_modules', 'dist', 'build', 'out', '__pycache__', '.git', '.vscode', '.idea']);

        const scan = async (dir: vscode.Uri, depth: number, prefix: string = '') => {
            if (depth > MAX_DEPTH) return;

            try {
                const entries = await this.fs.readDirectory(dir);
                // Sort directories first, then files
                entries.sort((a, b) => {
                    if (a[1] === b[1]) return a[0].localeCompare(b[0]);
                    return a[1] === FileType.Directory ? -1 : 1; // Use FileType enum
                });

                let count = 0;
                for (const [name, type] of entries) {
                    if (name.startsWith('.') || IGNORED.has(name)) continue;
                    if (count++ > 20) {
                        structure.push(`${prefix}... (more)`);
                        break;
                    }

                    if (type === FileType.Directory) {
                        structure.push(`${prefix}${name}/`);
                        await scan(vscode.Uri.joinPath(dir, name), depth + 1, prefix + '  ');
                    } else {
                        if (depth < 2) {
                            // Extract symbols for important files
                            const summary = await this.summarizeFile(vscode.Uri.joinPath(dir, name));
                            if (summary) {
                                structure.push(`${prefix}${name}  [${summary}]`);
                            } else {
                                structure.push(`${prefix}${name}`);
                            }
                        }
                    }
                }
            } catch (error) {
                console.warn(`[WorkspaceScanner] Failed to scan directory ${dir.fsPath}:`, error);
            }
        };

        await scan(workspaceUri, 0);
        return structure;
    }

    /**
     * Quickly extract key symbols (classes, functions) using Regex
     * Optimized for speed: reads only first 2KB of file
     */
    private async summarizeFile(fileUri: vscode.Uri): Promise<string | null> {
        const ext = path.extname(fileUri.fsPath).toLowerCase();
        if (!['.ts', '.js', '.py', '.java', '.c', '.cpp', '.rs', '.go'].includes(ext)) {
            return null;
        }

        try {
            // Read only start of file for speed
            const fileData = await this.fs.readFile(fileUri);
            const content = new TextDecoder().decode(fileData.slice(0, 4096)); // First 4KB

            const symbols: string[] = [];

            // Regex patterns for different languages
            let classPattern: RegExp | null = null;
            let funcPattern: RegExp | null = null;

            if (['.ts', '.js', '.java', '.cpp'].includes(ext)) {
                classPattern = /class\s+(\w+)/g;
                funcPattern = /(?:function\s+|export\s+const\s+|public\s+|private\s+)(\w+)\s*=/g; // Simplified
                if (ext === '.cpp' || ext === '.c') {
                    funcPattern = /(\w+)\s*\([^)]*\)\s*\{/g; // C-style functions
                }
            } else if (ext === '.py') {
                classPattern = /class\s+(\w+)/g;
                funcPattern = /def\s+(\w+)/g;
            } else if (ext === '.rs') {
                classPattern = /(?:struct|enum|trait)\s+(\w+)/g;
                funcPattern = /fn\s+(\w+)/g;
            } else if (ext === '.go') {
                classPattern = /type\s+(\w+)\s+(?:struct|interface)/g;
                funcPattern = /func\s+(\w+)/g;
            }

            // Extract classes (max 2)
            if (classPattern) {
                let match;
                let count = 0;
                while ((match = classPattern.exec(content)) !== null && count++ < 2) {
                    symbols.push(`C:${match[1]}`);
                }
            }

            // Extract functions (max 3)
            if (funcPattern) {
                let match;
                let count = 0;
                while ((match = funcPattern.exec(content)) !== null && count++ < 3) {
                    if (!symbols.includes(`C:${match[1]}`)) { // Avoid duplicates
                        symbols.push(`F:${match[1]}`);
                    }
                }
            }

            return symbols.length > 0 ? symbols.join(', ') : null;

        } catch {
            return null;
        }
    }



    /**
     * Detect coding conventions
     */
    private async detectCodingConventions(workspaceUri: vscode.Uri): Promise<{
        indentation: string;
        quotes: string;
        semicolons: boolean;
    }> {
        // Try to read from .editorconfig
        const editorConfig = await this.readEditorConfig(workspaceUri);
        if (editorConfig) {
            return editorConfig;
        }

        // Try to detect from sample files
        const sampleConventions = await this.detectFromSampleFiles(workspaceUri);
        if (sampleConventions) {
            return sampleConventions;
        }

        // Default conventions
        return {
            indentation: '2 spaces',
            quotes: 'single',
            semicolons: true
        };
    }

    /**
     * Read .editorconfig
     */
    private async readEditorConfig(workspaceUri: vscode.Uri): Promise<{
        indentation: string;
        quotes: string;
        semicolons: boolean;
    } | null> {
        try {
            const configUri = vscode.Uri.joinPath(workspaceUri, '.editorconfig');
            const content = await this.fs.readFile(configUri);
            const text = new TextDecoder().decode(content);

            const indentStyle = text.match(/indent_style\s*=\s*(\w+)/)?.[1];
            const indentSize = text.match(/indent_size\s*=\s*(\d+)/)?.[1];

            if (indentStyle) {
                return {
                    indentation: indentStyle === 'tab' ? 'tabs' : `${indentSize || '2'} spaces`,
                    quotes: 'single', // Can't detect from editorconfig
                    semicolons: true
                };
            }
        } catch {
            // File doesn't exist
        }

        return null;
    }

    /**
     * Detect conventions from sample files
     */
    private async detectFromSampleFiles(workspaceUri: vscode.Uri): Promise<{
        indentation: string;
        quotes: string;
        semicolons: boolean;
    } | null> {
        try {
            // Find TypeScript/JavaScript files
            const files = await this.fs.findFiles(
                new vscode.RelativePattern(workspaceUri, '**/*.{ts,tsx,js,jsx}').pattern,
                '**/node_modules/**',
                5 // Sample 5 files
            );

            if (files.length === 0) {
                return null;
            }

            let totalSpaces = 0;
            let totalTabs = 0;
            let singleQuotes = 0;
            let doubleQuotes = 0;
            let withSemicolons = 0;
            let withoutSemicolons = 0;

            for (const file of files) {
                const content = await this.fs.readFile(file);
                const text = new TextDecoder().decode(content);
                const lines = text.split('\n');

                for (const line of lines) {
                    // Detect indentation
                    if (line.startsWith('  ')) totalSpaces++;
                    if (line.startsWith('\t')) totalTabs++;

                    // Detect quotes
                    singleQuotes += (line.match(/'/g) || []).length;
                    doubleQuotes += (line.match(/"/g) || []).length;

                    // Detect semicolons
                    if (line.trim().endsWith(';')) withSemicolons++;
                    if (line.trim().length > 0 && !line.trim().endsWith(';') &&
                        !line.trim().endsWith('{') && !line.trim().endsWith('}')) {
                        withoutSemicolons++;
                    }
                }
            }

            return {
                indentation: totalTabs > totalSpaces ? 'tabs' : '2 spaces',
                quotes: singleQuotes > doubleQuotes ? 'single' : 'double',
                semicolons: withSemicolons > withoutSemicolons
            };
        } catch (error) {
            console.warn('[WorkspaceScanner] Failed to detect conventions from files:', error);
            return null;
        }
    }

    /**
     * Read package.json
     */
    private async readPackageJson(workspaceUri: vscode.Uri): Promise<PackageJson | null> {
        try {
            const packageJsonUri = vscode.Uri.joinPath(workspaceUri, 'package.json');
            const content = await this.fs.readFile(packageJsonUri);
            const text = new TextDecoder().decode(content);
            return JSON.parse(text);
        } catch {
            return null;
        }
    }

    /**
     * Check if file exists
     */
    private async fileExists(workspaceUri: vscode.Uri, filename: string): Promise<boolean> {
        try {
            const fileUri = vscode.Uri.joinPath(workspaceUri, filename);
            await this.fs.stat(fileUri);
            return true;
        } catch {
            return false;
        }
    }
}
