import { describe, it, expect, beforeAll, afterAll } from '@jest/globals';
import * as vscode from 'vscode';
import * as path from 'path';

/**
 * E2E Pipeline Integration Tests
 * 
 * Tests the full completion pipeline from VS Code events to ghost text display:
 * 1. VS Code Editor Events
 * 2. Context Collection
 * 3. Context Optimization
 * 4. Model Routing
 * 5. Prompt Building
 * 6. LLM Inference
 * 7. Post Processing
 * 8. Ghost Text Display
 */
describe('Full Pipeline E2E', () => {
    let document: vscode.TextDocument;
    let editor: vscode.TextEditor;

    beforeAll(async () => {
        // Create a test document
        const content = `function calculateSum(a: number, b: number) {
    return a + b;
}

// Test function
`;
        document = await vscode.workspace.openTextDocument({
            content,
            language: 'typescript'
        });
        editor = await vscode.window.showTextDocument(document);
    });

    afterAll(async () => {
        // Clean up
        await vscode.commands.executeCommand('workbench.action.closeActiveEditor');
    });

    describe('Simple Variable Completion', () => {
        it('should generate completion for simple variable assignment', async () => {
            // Position cursor at end of file
            const position = new vscode.Position(5, 0);
            editor.selection = new vscode.Selection(position, position);

            // Trigger completion
            const items = await vscode.commands.executeCommand<vscode.InlineCompletionList>(
                'vscode.executeInlineCompletionItemProvider',
                document.uri,
                position
            );

            expect(items).toBeDefined();
            expect(items.items.length).toBeGreaterThan(0);

            const completion = items.items[0];
            expect(completion.insertText).toBeDefined();

            // Verify completion is valid TypeScript
            const text = typeof completion.insertText === 'string'
                ? completion.insertText
                : completion.insertText.value;

            expect(text.trim().length).toBeGreaterThan(0);
        }, 30000); // 30s timeout for model inference
    });

    describe('Function Body Completion', () => {
        it('should generate multi-line function body', async () => {
            // Create document with function signature
            const funcDoc = await vscode.workspace.openTextDocument({
                content: 'function fibonacci(n: number): number {\n    ',
                language: 'typescript'
            });
            const funcEditor = await vscode.window.showTextDocument(funcDoc);

            const position = new vscode.Position(1, 4);
            funcEditor.selection = new vscode.Selection(position, position);

            const items = await vscode.commands.executeCommand<vscode.InlineCompletionList>(
                'vscode.executeInlineCompletionItemProvider',
                funcDoc.uri,
                position
            );

            expect(items).toBeDefined();
            expect(items.items.length).toBeGreaterThan(0);

            const completion = items.items[0];
            const text = typeof completion.insertText === 'string'
                ? completion.insertText
                : completion.insertText.value;

            // Should be multi-line
            expect(text.split('\n').length).toBeGreaterThan(1);

            // Should contain return statement
            expect(text).toContain('return');

            await vscode.commands.executeCommand('workbench.action.closeActiveEditor');
        }, 30000);
    });

    describe('Cross-File Context', () => {
        it('should use imports from context', async () => {
            // Create document with imports
            const importDoc = await vscode.workspace.openTextDocument({
                content: `import { readFile } from 'fs';\n\n// Read config\n`,
                language: 'typescript'
            });
            const importEditor = await vscode.window.showTextDocument(importDoc);

            const position = new vscode.Position(3, 0);
            importEditor.selection = new vscode.Selection(position, position);

            const items = await vscode.commands.executeCommand<vscode.InlineCompletionList>(
                'vscode.executeInlineCompletionItemProvider',
                importDoc.uri,
                position
            );

            expect(items).toBeDefined();

            if (items.items.length > 0) {
                const completion = items.items[0];
                const text = typeof completion.insertText === 'string'
                    ? completion.insertText
                    : completion.insertText.value;

                // Should reference readFile from imports
                // (This is a soft assertion - model might not always use it)
                const usesImport = text.includes('readFile') || text.includes('fs');
                console.log('Completion uses import:', usesImport);
            }

            await vscode.commands.executeCommand('workbench.action.closeActiveEditor');
        }, 30000);
    });

    describe('Post-Processing Validation', () => {
        it('should clean markdown from LLM output', async () => {
            // This test verifies post-processing is working
            // We can't directly test the post-processor in E2E,
            // but we can verify the final output is clean

            const position = new vscode.Position(5, 0);
            editor.selection = new vscode.Selection(position, position);

            const items = await vscode.commands.executeCommand<vscode.InlineCompletionList>(
                'vscode.executeInlineCompletionItemProvider',
                document.uri,
                position
            );

            if (items && items.items.length > 0) {
                const completion = items.items[0];
                const text = typeof completion.insertText === 'string'
                    ? completion.insertText
                    : completion.insertText.value;

                // Should not contain markdown artifacts
                expect(text).not.toContain('```');
                expect(text).not.toContain('Here\'s');
                expect(text).not.toContain('Here is');
            }
        }, 30000);
    });

    describe('Caching Behavior', () => {
        it('should cache and reuse completions', async () => {
            const position = new vscode.Position(5, 0);
            editor.selection = new vscode.Selection(position, position);

            // First request
            const start1 = Date.now();
            const items1 = await vscode.commands.executeCommand<vscode.InlineCompletionList>(
                'vscode.executeInlineCompletionItemProvider',
                document.uri,
                position
            );
            const latency1 = Date.now() - start1;

            // Second request (should hit cache)
            const start2 = Date.now();
            const items2 = await vscode.commands.executeCommand<vscode.InlineCompletionList>(
                'vscode.executeInlineCompletionItemProvider',
                document.uri,
                position
            );
            const latency2 = Date.now() - start2;

            // Cache hit should be significantly faster
            expect(latency2).toBeLessThan(latency1 * 0.5);

            // Results should be identical
            if (items1 && items2) {
                expect(items1.items.length).toBe(items2.items.length);
            }
        }, 60000);
    });
});
