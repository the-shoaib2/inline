/**
 * Node.js File System Implementation
 * Used for testing and benchmarking outside VS Code
 */
import * as fs from 'fs/promises';
import * as path from 'path';
import { FileSystem, FileType } from '../interfaces/file-system';
import * as vscode from 'vscode'; // We only use types, not values for logic if possible, but identifying Uri is tricky.
// Getting generic Uri behavior in node is hard without the vscode package. 
// For benchmark we might mock the Uri object or use a simple { fsPath: string } shape.

// We will assume for the benchmark script that we polyfill 'vscode' global or pass distinct objects.
// Actually, to keep it simple, I'll allow the benchmark script to handle the 'Uri' shape.

export class NodeFileSystem implements FileSystem {
    async readDirectory(uri: vscode.Uri): Promise<[string, FileType][]> {
        const absolutePath = path.resolve(uri.fsPath);
        // console.log(`[DEBUG] readDirectory: ${absolutePath}`);
        try {
            const dirents = await fs.readdir(absolutePath, { withFileTypes: true });
            return dirents.map(d => {
                let type = FileType.Unknown;
                if (d.isFile()) type = FileType.File;
                else if (d.isDirectory()) type = FileType.Directory;
                else if (d.isSymbolicLink()) type = FileType.SymbolicLink;
                return [d.name, type];
            });
        } catch (e) {
            const errorMessage = e instanceof Error ? e.message : String(e);
            console.error(`[DEBUG] Error reading directory ${absolutePath}: ${errorMessage}`);
            return [];
        }
    }

    async readFile(uri: vscode.Uri): Promise<Uint8Array> {
        const absolutePath = path.resolve(uri.fsPath);
        return await fs.readFile(absolutePath);
    }

    async stat(uri: vscode.Uri): Promise<{ type: FileType }> {
        const absolutePath = path.resolve(uri.fsPath);
        const fsSync = require('fs');
        fsSync.appendFileSync('fs_debug.log', `[NodeFS] stat: ${uri.fsPath} -> ${absolutePath}\n`);

        try {
            const stats = await fs.stat(absolutePath);
            let type = FileType.Unknown;
            if (stats.isFile()) type = FileType.File;
            else if (stats.isDirectory()) type = FileType.Directory;
            return { type };
        } catch (e) {
            return { type: FileType.Unknown };
        }
    }

    async findFiles(pattern: string, exclude: string | null, maxResults?: number): Promise<vscode.Uri[]> {
        const results: vscode.Uri[] = [];
        const isGlob = pattern.includes('*');
        const fileNameToMatch = isGlob ? null : path.basename(pattern);

        const extMatch = pattern.match(/\*\.({[^}]+}|[\w]+)/);
        const extensions = extMatch ?
            (extMatch[1].startsWith('{') ? extMatch[1].slice(1, -1).split(',') : [extMatch[1]])
            : [];

        // Debug logging to a file to avoid console truncation issues
        const fsSync = require('fs');
        const logLine = `[findFiles] Pattern: ${pattern} (isGlob: ${isGlob}, extensions: ${extensions})\n`;
        fsSync.appendFileSync('fs_debug.log', logLine);

        const createUri = (fsPath: string) => ({ fsPath: path.resolve(fsPath), scheme: 'file' } as vscode.Uri);

        const scan = async (dir: string) => {
            if (maxResults && results.length >= maxResults) return;

            try {
                const entries = await fs.readdir(dir, { withFileTypes: true });
                for (const entry of entries) {
                    const fullPath = path.join(dir, entry.name);
                    if (entry.isDirectory()) {
                        if (entry.name !== 'node_modules' && !entry.name.startsWith('.')) {
                            await scan(fullPath);
                        }
                    } else if (entry.isFile()) {
                        if (!isGlob) {
                            if (entry.name === fileNameToMatch) {
                                results.push(createUri(fullPath));
                                if (maxResults && results.length >= maxResults) return;
                            }
                        } else {
                            const entryExt = path.extname(entry.name).slice(1);
                            const matchesAll = pattern.endsWith('**/*') || pattern.endsWith('**/*.*');

                            if (matchesAll || (extensions.length > 0 && extensions.includes(entryExt))) {
                                results.push(createUri(fullPath));
                                if (maxResults && results.length >= maxResults) return;
                            }
                        }
                    }
                }
            } catch { }
        };

        // Determine scanPath: in WorkspaceScanner, pattern is built from RelativePattern.base + pattern
        // So we should try to extract the directory part before any wildcards
        let scanPath = process.cwd();

        // Robust absolute path check
        const isAbsolute = pattern.startsWith('/') || pattern.startsWith('\\') || /^[a-zA-Z]:/.test(pattern);

        if (isAbsolute) {
            if (isGlob) {
                const firstWildcard = pattern.indexOf('*');
                const basePart = pattern.substring(0, firstWildcard);
                if (basePart) {
                    // If basePart is a directory, use it. Otherwise get parent dir.
                    try {
                        const resolvedBase = path.resolve(basePart);
                        const stats = fsSync.statSync(resolvedBase);
                        scanPath = stats.isDirectory() ? resolvedBase : path.dirname(resolvedBase);
                    } catch {
                        scanPath = path.dirname(path.resolve(basePart));
                    }
                }
            } else {
                scanPath = path.dirname(path.resolve(pattern));
            }
        }

        fsSync.appendFileSync('fs_debug.log', `[findFiles] Resolved scanPath: ${scanPath}\n`);

        await scan(scanPath);
        fsSync.appendFileSync('fs_debug.log', `[findFiles] Found ${results.length} results\n`);
        return results;
    }
}
