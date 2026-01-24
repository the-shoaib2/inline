
import { vi } from 'vitest';

// Mock VS Code API first
// Mock VS Code API
vi.mock('vscode', () => {
    return {
        workspace: {
            getConfiguration: vi.fn(() => ({
                get: vi.fn((key, defaultValue) => defaultValue)
            })),
            onDidChangeConfiguration: vi.fn(() => ({ dispose: vi.fn() })),
        },
        window: {
            setStatusBarMessage: vi.fn(() => ({ dispose: vi.fn() })),
            createOutputChannel: vi.fn(() => ({ appendLine: vi.fn(), show: vi.fn() })),
            createStatusBarItem: vi.fn(() => ({ show: vi.fn(), hide: vi.fn(), text: '', tooltip: '' })),
        },
        commands: {
            registerCommand: vi.fn(),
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
            token = { isCancellationRequested: false, onCancellationRequested: vi.fn() };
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
        },
        languages: {
            getDiagnostics: vi.fn(() => []),
            createDiagnosticCollection: vi.fn(() => ({ clear: vi.fn(), set: vi.fn(), dispose: vi.fn() })),
        }
    };
});

// Mock @inline/shared
vi.mock('@inline/shared', () => ({
    NetworkDetector: class { isOnline = true; },
    ResourceManager: class {
        getCurrentUsage() { return { cpu: 0, memory: 0 }; }
        checkResourceAvailability() { return true; }
    },
    PerformanceMonitor: class { setEnabled() { } record() { } },
    Logger: class { info() { } error() { } warn() { } debug() { } },
    CompletionMetrics: class { },
    // Add other exports as needed logic
}));

// Mock @inline/context
vi.mock('@inline/context', () => ({
    ContextEngine: class {
        buildContext() { return Promise.resolve({ prefix: 'console.', suffix: '', fileContext: [] }); }
        generatePrompt() { return Promise.resolve('prompt'); }
    },
    CodeContext: class { }
}));

// Mock @inline/events
vi.mock('@inline/events', () => ({
    EventBus: class { emit() { } on() { } },
    EventNormalizer: class { }
}));

// Mock @inline/storage
vi.mock('@inline/storage', () => ({
    CacheManager: class { get() { } set() { } },
    StateManager: class { }
}));

// Mock @inline/language
vi.mock('@inline/language', () => ({
    DuplicationDetector: class { detectDuplicates() { return false; } },
    LanguageService: class { },
    ASTParser: class { parse() { return {}; } },
    TreeSitterService: class { init() { } getParser() { } }
}));

// Mock @inline/intelligence
// Note: We might want real ModelManager logic in test, but if it imports vscode, we mock it.
// The test uses ModelManager, typically passed in constructor.
// If CompletionProvider imports LlamaInference directly, we mock it.
vi.mock('@inline/intelligence', () => ({
    ModelManager: class {
        getCurrentModel() { return null; }
        getInferenceEngine() { return null; }
        getFimTemplateId() { return 'default'; }
    },
    LlamaInference: class { },
    ModelRegistry: class { }
}));
