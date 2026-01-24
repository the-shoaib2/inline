import { describe, it, expect, beforeEach, vi } from 'vitest';
import * as vscode from 'vscode';
import { WorkspaceScanner } from '../src/workspace-scanner';
import { FileType } from '../src/interfaces/file-system';

describe('WorkspaceScanner (Auto-Suggestion Logic)', () => {
    let scanner: WorkspaceScanner;
    let mockFs: any;

    beforeEach(() => {
        mockFs = {
            readDirectory: vi.fn(),
            readFile: vi.fn(),
            stat: vi.fn(),
            findFiles: vi.fn()
        };
        scanner = new WorkspaceScanner(mockFs);
    });

    it('1. Should correctly detect a TypeScript project and its dependencies', async () => {
        const workspaceUri = vscode.Uri.file('/test-ts-project');

        // Mock folder structure
        mockFs.readDirectory.mockImplementation((uri: vscode.Uri) => {
            if (uri.fsPath === '/test-ts-project') {
                return Promise.resolve([
                    ['src', FileType.Directory],
                    ['package.json', FileType.File],
                    ['tsconfig.json', FileType.File]
                ]);
            }
            if (uri.fsPath === '/test-ts-project/src') {
                return Promise.resolve([
                    ['index.ts', FileType.File]
                ]);
            }
            return Promise.resolve([]);
        });

        // Mock package.json
        mockFs.readFile.mockImplementation((uri: vscode.Uri) => {
            if (uri.fsPath.endsWith('package.json')) {
                return Promise.resolve(new TextEncoder().encode(JSON.stringify({
                    dependencies: { 'react': '^18.0.0', 'lodash': '^4.17.21' },
                    devDependencies: { 'typescript': '^5.0.0' }
                })));
            }
            if (uri.fsPath.endsWith('index.ts')) {
                return Promise.resolve(new TextEncoder().encode('export class UserSerivce { constructor() {} }'));
            }
            return Promise.resolve(new TextEncoder().encode(''));
        });

        // Mock file existence for project detection
        mockFs.stat.mockImplementation((uri: vscode.Uri) => {
            if (uri.fsPath.endsWith('tsconfig.json')) return Promise.resolve({ type: FileType.File });
            return Promise.reject(new Error('File not found'));
        });

        mockFs.findFiles.mockResolvedValue([]);

        const context = await scanner.scanWorkspace(workspaceUri);

        expect(context.projectName).toBe('test-ts-project');
        expect(context.projectType).toBe('TypeScript');
        expect(context.dependencies).toHaveProperty('react');
        expect(context.dependencies).toHaveProperty('lodash');
        expect(context.structure).toContain('src/');
        expect(context.structure).toContain('  index.ts  [C:UserSerivce]');
    });

    it('2. Should correctly detect a Python project', async () => {
        const workspaceUri = vscode.Uri.file('/test-py-project');

        mockFs.readDirectory.mockResolvedValue([
            ['app.py', FileType.File],
            ['requirements.txt', FileType.File]
        ]);

        mockFs.readFile.mockImplementation((uri: vscode.Uri) => {
            if (uri.fsPath.endsWith('app.py')) {
                return Promise.resolve(new TextEncoder().encode('class AppManager:\n    def run(self):\n        pass'));
            }
            return Promise.resolve(new TextEncoder().encode(''));
        });

        mockFs.stat.mockImplementation((uri: vscode.Uri) => {
            if (uri.fsPath.endsWith('requirements.txt')) return Promise.resolve({ type: FileType.File });
            return Promise.reject(new Error('File not found'));
        });

        mockFs.findFiles.mockResolvedValue([]);

        const context = await scanner.scanWorkspace(workspaceUri);

        expect(context.projectType).toBe('Python');
        expect(context.structure).toContain('app.py  [C:AppManager, F:run]');
    });

    it('3. Should detect coding conventions (indentation, quotes)', async () => {
        const workspaceUri = vscode.Uri.file('/test-conventions');

        mockFs.readDirectory.mockResolvedValue([
            ['src', FileType.Directory]
        ]);

        // Mock sample file with double quotes and 4-space indentation
        const sampleContent = 'function test() {\n    const x = "hello";\n    return x;\n}';
        mockFs.readFile.mockResolvedValue(new TextEncoder().encode(sampleContent));

        // Mock findFiles to return the sample file
        mockFs.findFiles.mockResolvedValue([
            vscode.Uri.file('/test-conventions/src/index.ts')
        ]);

        mockFs.stat.mockRejectedValue(new Error('No config files'));

        const context = await scanner.scanWorkspace(workspaceUri);

        expect(context.conventions.indentation).toBe('2 spaces');
        expect(context.conventions.quotes).toBe('double');
    });

    it('4. Should limit dependency extraction to top 15', async () => {
        const workspaceUri = vscode.Uri.file('/many-deps');

        const manyDeps: Record<string, string> = {};
        for (let i = 0; i < 30; i++) {
            manyDeps[`dep-${i}`] = '1.0.0';
        }

        mockFs.readFile.mockResolvedValue(new TextEncoder().encode(JSON.stringify({ dependencies: manyDeps })));
        mockFs.readDirectory.mockResolvedValue([['package.json', FileType.File]]);
        mockFs.stat.mockResolvedValue({ type: FileType.File });
        mockFs.findFiles.mockResolvedValue([]);

        const context = await scanner.scanWorkspace(workspaceUri);

        expect(Object.keys(context.dependencies).length).toBe(15);
    });
});
