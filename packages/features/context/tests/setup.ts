import { vi } from 'vitest';

const Uri = {
    parse: (s: string) => ({
        toString: () => s,
        fsPath: s.replace('file://', ''),
        scheme: 'file',
        with: (args: any) => ({ ...args, toString: () => s })
    }),
    file: (s: string) => ({
        toString: () => `file://${s}`,
        fsPath: s,
        scheme: 'file',
        with: (args: any) => ({ ...args, toString: () => `file://${s}` })
    }),
    joinPath: (uri: any, ...parts: string[]) => {
        const newPath = `${uri.fsPath}/${parts.join('/')}`.replace(/\/+/g, '/');
        return {
            toString: () => `file://${newPath}`,
            fsPath: newPath,
            scheme: 'file'
        };
    }
};

vi.mock('vscode', () => ({
    Uri,
    RelativePattern: class {
        public base: any;
        public pattern: string;
        constructor(base: any, pattern: string) {
            this.base = base;
            const path = require('path');
            const fsSync = require('fs');
            this.pattern = path.join(base.fsPath, pattern).replace(/\\/g, '/');
            fsSync.appendFileSync('fs_debug.log', `[RelativePattern Mock] Created: ${this.pattern}\n`);
        }
    },
    workspace: {
        getWorkspaceFolder: () => ({ uri: Uri.file('/test/workspace') }),
        findFiles: () => Promise.resolve([]),
        openTextDocument: () => Promise.resolve({
            getText: () => 'mock content',
            uri: Uri.file('mock.ts'),
            fileName: 'mock.ts',
            languageId: 'typescript'
        }),
        fs: {
            stat: (uri: vscode.Uri) => {
                const fsReal = require('fs/promises');
                const fsSync = require('fs');
                fsSync.appendFileSync('fs_debug.log', `[MOCK FS] stat: ${uri.fsPath}\n`);
                return fsReal.stat(uri.fsPath).then((s: any) => ({
                    type: s.isDirectory() ? 2 : 1,
                    size: s.size
                })).catch((e: any) => {
                    fsSync.appendFileSync('fs_debug.log', `[MOCK FS] stat FAILED: ${uri.fsPath}\n`);
                    throw e;
                });
            },
            readFile: (uri: vscode.Uri) => {
                const fsReal = require('fs/promises');
                return fsReal.readFile(uri.fsPath);
            },
            writeFile: (uri: vscode.Uri, content: Uint8Array) => {
                const fsReal = require('fs/promises');
                console.log(`[MOCK FS] Writing to: ${uri.fsPath}`);
                return fsReal.writeFile(uri.fsPath, content);
            },
            createDirectory: (uri: vscode.Uri) => {
                const fsReal = require('fs/promises');
                return fsReal.mkdir(uri.fsPath, { recursive: true });
            },
            readDirectory: (uri: vscode.Uri) => {
                const fsReal = require('fs/promises');
                return fsReal.readdir(uri.fsPath, { withFileTypes: true }).then((entries: any[]) =>
                    entries.map(e => [e.name, e.isDirectory() ? 2 : 1])
                );
            }
        },
        onDidSaveTextDocument: () => ({ dispose: () => { } }),
        getConfiguration: () => ({ get: () => true })
    },
    commands: {
        executeCommand: () => Promise.resolve([])
    },
    Range: class {
        constructor(public start: any, public end: any) { }
    },
    Location: class {
        constructor(public uri: any, public range: any) { }
    },
    Position: class {
        constructor(public line: number, public character: number) { }
    },
    FileType: {
        Unknown: 0,
        File: 1,
        Directory: 2,
        SymbolicLink: 64
    },
    ProgressLocation: {
        Notification: 15
    },
    window: {
        showInformationMessage: () => Promise.resolve(''),
        showWarningMessage: () => Promise.resolve(''),
        showErrorMessage: () => Promise.resolve(''),
        withProgress: (options: any, task: any) => task({ report: () => { } })
    }
}));
