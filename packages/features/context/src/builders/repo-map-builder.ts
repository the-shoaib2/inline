
import * as vscode from 'vscode';
import * as path from 'path';

/**
 * Builds a compressed "map" of the repository structure.
 * This gives the LLM awareness of files it hasn't seen yet.
 */
export class RepoMapBuilder {
    private static readonly MAX_FILES = 200;
    private static readonly MAX_DEPTH = 5;

    /**
     * Build a string representation of the repository topology.
     */
    public async build(workspaceFolder: vscode.WorkspaceFolder): Promise<string> {
        if (!workspaceFolder) {
            return '';
        }

        try {
            // efficient find: exclude common noise
            const excludePattern = '**/{node_modules,dist,out,build,coverage,.git,.vscode,.idea,tmp,temp}/**';
            // limit search to essential code files
            const includePattern = '**/*.{ts,tsx,js,jsx,py,java,c,cpp,h,hpp,cs,go,rs,php,rb,md,json}';

            const files = await vscode.workspace.findFiles(
                new vscode.RelativePattern(workspaceFolder, includePattern),
                new vscode.RelativePattern(workspaceFolder, excludePattern),
                RepoMapBuilder.MAX_FILES
            );

            // Sort files to ensure stable output
            files.sort((a, b) => a.fsPath.localeCompare(b.fsPath));

            return this.generateTree(files, workspaceFolder.uri.fsPath);
        } catch (error) {
            console.error('[RepoMapBuilder] Failed to build map:', error);
            return '';
        }
    }

    /**
     * Convert flat file list to tree structure string
     */
    private generateTree(uris: vscode.Uri[], rootPath: string): string {
        const tree: any = {};

        // 1. Build partial tree object
        for (const uri of uris) {
            const relPath = path.relative(rootPath, uri.fsPath);
            const parts = relPath.split(path.sep);

            // Limit depth
            if (parts.length > RepoMapBuilder.MAX_DEPTH) continue;

            let currentLevel = tree;
            for (let i = 0; i < parts.length; i++) {
                const part = parts[i];
                if (!currentLevel[part]) {
                    currentLevel[part] = i === parts.length - 1 ? null : {};
                }
                currentLevel = currentLevel[part];
            }
        }

        // 2. Render tree to string
        return this.renderTree(tree, '');
    }

    private renderTree(node: any, prefix: string): string {
        let output = '';
        const keys = Object.keys(node || {});

        // Sort: directories first, then files
        keys.sort((a, b) => {
            const aIsDir = node[a] !== null;
            const bIsDir = node[b] !== null;
            if (aIsDir === bIsDir) return a.localeCompare(b);
            return aIsDir ? -1 : 1;
        });

        keys.forEach((key, index) => {
            const isLast = index === keys.length - 1;
            const marker = isLast ? '└── ' : '├── ';
            const childPrefix = isLast ? '    ' : '│   '; // Standard tree prefixes

            output += `${prefix}${marker}${key}\n`;

            if (node[key] !== null) {
                output += this.renderTree(node[key], prefix + childPrefix);
            }
        });

        return output;
    }
}
