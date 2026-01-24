
// Mock VS Code API
const vscode = {
    workspace: {
        getConfiguration: () => ({
            get: (key: string, defaultValue: any) => defaultValue
        }),
        onDidChangeConfiguration: () => ({ dispose: () => { } }),
    },
    window: {
        setStatusBarMessage: () => ({ dispose: () => { } }),
        createOutputChannel: () => ({ appendLine: () => { }, show: () => { } }),
        createStatusBarItem: () => ({ show: () => { }, hide: () => { }, text: '', tooltip: '' }),
    },
    commands: {
        registerCommand: () => { },
    },
    Position: class {
        constructor(public line: number, public character: number) { }
    },
    Range: class {
        constructor(public start: any, public end: any) { }
    },
    InlineCompletionItem: class {
        constructor(public insertText: string, public range?: any) { }
    },
    InlineCompletionTriggerKind: {
        Automatic: 0,
        Invoke: 1,
    },
    CancellationTokenSource: class {
        token = { isCancellationRequested: false, onCancellationRequested: () => { } };
        cancel() { }
        dispose() { }
    },
    Uri: {
        file: (path: string) => ({ fsPath: path, scheme: 'file' }),
        parse: (path: string) => ({ fsPath: path, scheme: 'file' })
    },
    LanguageModel: class { },
    EventEmitter: class {
        event = () => { };
        fire() { }
        dispose() { }
    }
};

export default vscode;
export const workspace = vscode.workspace;
export const window = vscode.window;
export const commands = vscode.commands;
export const Position = vscode.Position;
export const Range = vscode.Range;
export const InlineCompletionItem = vscode.InlineCompletionItem;
export const InlineCompletionTriggerKind = vscode.InlineCompletionTriggerKind;
export const CancellationTokenSource = vscode.CancellationTokenSource;
export const Uri = vscode.Uri;
export const EventEmitter = vscode.EventEmitter;
