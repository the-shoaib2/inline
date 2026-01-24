import { describe, it } from 'vitest';
import * as path from 'path';
import { WorkspaceScanner } from '../src/workspace-scanner';
import { NodeFileSystem } from '../src/services/node-fs';
import { ContextFileManager } from '../src/context-file-manager';
import * as vscode from 'vscode';

describe('Sample Workspace Verification', () => {
    it('should scan the sample workspace fixture', async () => {
        const fixturePath = path.resolve(__dirname, '../../../extension/test/fixtures/sample-workspace');
        console.log(`Checking fixture at: ${fixturePath}`);

        const fs = new NodeFileSystem();
        const scanner = new WorkspaceScanner(fs);
        const fileManager = new ContextFileManager(fs);

        const workspaceUri = vscode.Uri.file(fixturePath);

        try {
            const context = await scanner.scanWorkspace(workspaceUri as any);
            const fsSync = require('fs');
            fsSync.writeFileSync('scan_result.json', JSON.stringify(context, null, 2));
            console.log('SUCCESS: wrote scan_result.json');
        } catch (error: any) {
            const fsSync = require('fs');
            fsSync.writeFileSync('scan_error.txt', error.stack || error.message);
            throw error;
        }
    });
});
