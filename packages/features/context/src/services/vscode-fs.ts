/**
 * VS Code File System Implementation
 * Default implementation using vscode.workspace.fs
 */
import * as vscode from 'vscode';
import { FileSystem, FileType } from '../interfaces/file-system';

export class VSCodeFileSystem implements FileSystem {
    async readDirectory(uri: vscode.Uri): Promise<[string, FileType][]> {
        const entries = await vscode.workspace.fs.readDirectory(uri);
        // Map vscode.FileType to our FileType enum (they verify to match usually, but explicit map is safer)
        return entries.map(([name, type]) => [name, type as unknown as FileType]);
    }

    async readFile(uri: vscode.Uri): Promise<Uint8Array> {
        return await vscode.workspace.fs.readFile(uri);
    }

    async stat(uri: vscode.Uri): Promise<{ type: FileType }> {
        const stat = await vscode.workspace.fs.stat(uri);
        return { type: stat.type as unknown as FileType };
    }

    async findFiles(pattern: string, exclude: string | null, maxResults?: number): Promise<vscode.Uri[]> {
        return await vscode.workspace.findFiles(pattern, exclude, maxResults);
    }
}
