/**
 * FileSystem Interface
 * Allows switching between VS Code API (production) and Node.js fs (testing/benchmarking)
 */
import * as vscode from 'vscode';

export enum FileType {
    Unknown = 0,
    File = 1,
    Directory = 2,
    SymbolicLink = 64
}

export interface FileSystem {
    readDirectory(uri: vscode.Uri): Promise<[string, FileType][]>;
    readFile(uri: vscode.Uri): Promise<Uint8Array>;
    stat(uri: vscode.Uri): Promise<{ type: FileType }>;
    findFiles(pattern: string, exclude: string | null, maxResults?: number): Promise<vscode.Uri[]>;
}
