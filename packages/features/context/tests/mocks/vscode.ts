export const Uri = {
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

export class RelativePattern {
    constructor(public base: any, public pattern: string) { }
}

export const workspace = {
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
    }
};

export const commands = {
    executeCommand: () => Promise.resolve([])
};

export class Range {
    constructor(public start: Position, public end: Position) { }
}

export class Location {
    constructor(public uri: any, public range: Range) { }
}

export class Position {
    constructor(public line: number, public character: number) { }
}

export enum FileType {
    Unknown = 0,
    File = 1,
    Directory = 2,
    SymbolicLink = 64
}
