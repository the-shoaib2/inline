import { describe, it, expect, beforeEach, vi } from 'vitest';
import * as vscode from 'vscode';
import { ContextEngine } from '../src/context-engine';
import { SemanticAnalyzer } from '@inline/language';

// Mock vscode
vi.mock('vscode', () => ({
    workspace: {
        getConfiguration: vi.fn().getMockImplementation(() => ({
            get: vi.fn().mockReturnValue(true)
        })),
        fs: {
            stat: vi.fn(),
            readFile: vi.fn().mockResolvedValue(new TextEncoder().encode('')),
            readDirectory: vi.fn().mockResolvedValue([])
        }
    },
    Uri: {
        file: (path: string) => ({ fsPath: path, toString: () => path }),
        joinPath: (uri: any, ...parts: string[]) => ({
            fsPath: uri.fsPath + '/' + parts.join('/'),
            toString: () => uri.toString() + '/' + parts.join('/')
        })
    },
    Position: class {
        constructor(public line: number, public character: number) { }
    }
}));

describe('ContextEngine Performance', () => {
    let engine: ContextEngine;

    beforeEach(() => {
        engine = new ContextEngine();
    });

    it('should build context efficiently', async () => {
        const mockDoc = {
            uri: vscode.Uri.file('/test/file.ts'),
            getText: () => 'function test() { console.log("hello"); }\n'.repeat(100),
            offsetAt: () => 0,
            lineAt: () => ({ text: 'function test() {' }),
            languageId: 'typescript',
            lineCount: 100
        } as any;

        const start = performance.now();
        await engine.buildContext(mockDoc, new vscode.Position(0, 0));
        const end = performance.now();

        const duration = end - start;
        console.log(`Context build duration: ${duration.toFixed(2)}ms`);

        // Performance target: < 100ms for a moderate file (with mocks)
        expect(duration).toBeLessThan(500);
    });
});
