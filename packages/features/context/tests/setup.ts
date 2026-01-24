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
        constructor(public base: any, public pattern: string) { }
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
            stat: () => Promise.resolve({ type: 1, size: 100 }),
            readFile: () => Promise.resolve(new Uint8Array())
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
