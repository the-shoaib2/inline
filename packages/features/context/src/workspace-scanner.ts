/**
 * Workspace Scanner
 * Scans workspace to extract project information for context generation
 */

import * as vscode from 'vscode';
import * as path from 'path';
import { ProjectContext } from './context-file-manager';

interface PackageJson {
    name?: string;
    dependencies?: Record<string, string>;
    devDependencies?: Record<string, string>;
    scripts?: Record<string, string>;
}

export class WorkspaceScanner {
    /**
     * Scan workspace and build project context
     */
    async scanWorkspace(workspaceUri: vscode.Uri): Promise<ProjectContext> {
        console.log(`[WorkspaceScanner] Scanning workspace: ${workspaceUri.fsPath}`);

        const projectName = path.basename(workspaceUri.fsPath);

        // Detect project type and framework
        const { projectType, framework } = await this.detectProjectType(workspaceUri);

        // Extract dependencies
        const dependencies = await this.extractDependencies(workspaceUri);

        // Analyze folder structure
        const structure = await this.analyzeFolderStructure(workspaceUri);

        // Detect coding conventions
        const conventions = await this.detectCodingConventions(workspaceUri);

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
     * Detect project type and framework
     */
    private async detectProjectType(workspaceUri: vscode.Uri): Promise<{
        projectType: string;
        framework?: string;
    }> {
        // Check for package.json (Node.js/JavaScript)
        const packageJson = await this.readPackageJson(workspaceUri);
        if (packageJson) {
            const framework = this.detectJavaScriptFramework(packageJson);
            return {
                projectType: 'JavaScript/TypeScript',
                framework
            };
        }

        // Check for requirements.txt or pyproject.toml (Python)
        if (await this.fileExists(workspaceUri, 'requirements.txt') ||
            await this.fileExists(workspaceUri, 'pyproject.toml')) {
            const framework = await this.detectPythonFramework(workspaceUri);
            return {
                projectType: 'Python',
                framework
            };
        }

        // Check for pom.xml or build.gradle (Java)
        if (await this.fileExists(workspaceUri, 'pom.xml') ||
            await this.fileExists(workspaceUri, 'build.gradle')) {
            return {
                projectType: 'Java',
                framework: 'Maven/Gradle'
            };
        }

        // Check for go.mod (Go)
        if (await this.fileExists(workspaceUri, 'go.mod')) {
            return {
                projectType: 'Go'
            };
        }

        // Check for Cargo.toml (Rust)
        if (await this.fileExists(workspaceUri, 'Cargo.toml')) {
            return {
                projectType: 'Rust'
            };
        }

        return {
            projectType: 'Unknown'
        };
    }

    /**
     * Detect JavaScript/TypeScript framework
     */
    private detectJavaScriptFramework(packageJson: PackageJson): string | undefined {
        const deps = {
            ...packageJson.dependencies,
            ...packageJson.devDependencies
        };

        if (deps['react']) return 'React';
        if (deps['vue']) return 'Vue';
        if (deps['@angular/core']) return 'Angular';
        if (deps['next']) return 'Next.js';
        if (deps['nuxt']) return 'Nuxt';
        if (deps['svelte']) return 'Svelte';
        if (deps['express']) return 'Express';
        if (deps['nestjs']) return 'NestJS';
        if (deps['vite']) return 'Vite';

        return undefined;
    }

    /**
     * Detect Python framework
     */
    private async detectPythonFramework(workspaceUri: vscode.Uri): Promise<string | undefined> {
        try {
            const requirementsUri = vscode.Uri.joinPath(workspaceUri, 'requirements.txt');
            const content = await vscode.workspace.fs.readFile(requirementsUri);
            const text = new TextDecoder().decode(content);

            if (text.includes('django')) return 'Django';
            if (text.includes('flask')) return 'Flask';
            if (text.includes('fastapi')) return 'FastAPI';
            if (text.includes('streamlit')) return 'Streamlit';
        } catch {
            // File doesn't exist
        }

        return undefined;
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
    private async analyzeFolderStructure(workspaceUri: vscode.Uri): Promise<string[]> {
        const structure: string[] = [];

        try {
            const entries = await vscode.workspace.fs.readDirectory(workspaceUri);

            for (const [name, type] of entries) {
                // Skip hidden and common ignore folders
                if (name.startsWith('.') ||
                    ['node_modules', 'dist', 'build', 'out', '__pycache__'].includes(name)) {
                    continue;
                }

                if (type === vscode.FileType.Directory) {
                    // Add folder with description
                    const description = this.getFolderDescription(name);
                    structure.push(`${name}/ - ${description}`);
                }
            }
        } catch (error) {
            console.warn('[WorkspaceScanner] Failed to analyze folder structure:', error);
        }

        return structure.slice(0, 20); // Limit to 20 folders
    }

    /**
     * Get folder description based on common conventions
     */
    private getFolderDescription(folderName: string): string {
        const descriptions: Record<string, string> = {
            'src': 'Source code',
            'lib': 'Library code',
            'app': 'Application code',
            'components': 'React/Vue components',
            'pages': 'Page components',
            'views': 'View components',
            'hooks': 'Custom hooks',
            'utils': 'Utility functions',
            'helpers': 'Helper functions',
            'services': 'Service layer',
            'api': 'API endpoints',
            'models': 'Data models',
            'types': 'Type definitions',
            'interfaces': 'Interface definitions',
            'styles': 'Stylesheets',
            'assets': 'Static assets',
            'public': 'Public files',
            'tests': 'Test files',
            'test': 'Test files',
            '__tests__': 'Test files',
            'docs': 'Documentation',
            'scripts': 'Build/utility scripts',
            'config': 'Configuration files'
        };

        return descriptions[folderName.toLowerCase()] || 'Project files';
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
            const content = await vscode.workspace.fs.readFile(configUri);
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
            const files = await vscode.workspace.findFiles(
                new vscode.RelativePattern(workspaceUri, '**/*.{ts,tsx,js,jsx}'),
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
                const content = await vscode.workspace.fs.readFile(file);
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
            const content = await vscode.workspace.fs.readFile(packageJsonUri);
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
            await vscode.workspace.fs.stat(fileUri);
            return true;
        } catch {
            return false;
        }
    }
}
