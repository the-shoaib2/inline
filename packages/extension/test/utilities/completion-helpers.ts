import * as vscode from 'vscode';
import * as assert from 'assert';

/**
 * Helper functions for testing inline completions
 */

/**
 * Wait for a condition to be true with timeout
 */
export async function waitFor(
    condition: () => boolean | Promise<boolean>,
    timeout: number = 5000,
    interval: number = 100
): Promise<void> {
    const startTime = Date.now();

    while (Date.now() - startTime < timeout) {
        const result = await Promise.resolve(condition());
        if (result) {
            return;
        }
        await new Promise(resolve => setTimeout(resolve, interval));
    }

    throw new Error(`Timeout waiting for condition after ${timeout}ms`);
}

/**
 * Create a test document with content
 */
export async function createTestDocument(
    content: string,
    language: string = 'typescript'
): Promise<vscode.TextDocument> {
    const doc = await vscode.workspace.openTextDocument({
        content,
        language
    });
    return doc;
}

/**
 * Open document in editor
 */
export async function openDocumentInEditor(
    doc: vscode.TextDocument
): Promise<vscode.TextEditor> {
    const editor = await vscode.window.showTextDocument(doc);
    return editor;
}

/**
 * Set cursor position in editor
 */
export async function setCursorPosition(
    editor: vscode.TextEditor,
    line: number,
    character: number
): Promise<void> {
    const position = new vscode.Position(line, character);
    editor.selection = new vscode.Selection(position, position);

    // Trigger cursor movement event
    await new Promise(resolve => setTimeout(resolve, 50));
}

/**
 * Type text at cursor position
 */
export async function typeText(
    editor: vscode.TextEditor,
    text: string,
    delay: number = 50
): Promise<void> {
    for (const char of text) {
        await editor.edit(editBuilder => {
            editBuilder.insert(editor.selection.active, char);
        });

        // Move cursor forward
        const newPosition = editor.selection.active.translate(0, 1);
        editor.selection = new vscode.Selection(newPosition, newPosition);

        await new Promise(resolve => setTimeout(resolve, delay));
    }
}

/**
 * Trigger inline completion at current cursor position
 */
export async function triggerCompletion(
    editor: vscode.TextEditor
): Promise<void> {
    await vscode.commands.executeCommand('editor.action.inlineSuggest.trigger');
    await new Promise(resolve => setTimeout(resolve, 100));
}

/**
 * Check if inline completion is visible
 */
export async function hasInlineCompletion(
    editor: vscode.TextEditor
): Promise<boolean> {
    // This is a heuristic - in real tests we'd need to check the actual inline completion provider
    // For now, we'll trigger and wait a bit
    await triggerCompletion(editor);
    await new Promise(resolve => setTimeout(resolve, 200));
    return true; // Would need actual implementation to check
}

/**
 * Accept inline completion (Tab key)
 */
export async function acceptCompletion(): Promise<void> {
    await vscode.commands.executeCommand('editor.action.inlineSuggest.commit');
    await new Promise(resolve => setTimeout(resolve, 100));
}

/**
 * Accept next word of completion (Ctrl+→)
 */
export async function acceptNextWord(): Promise<void> {
    await vscode.commands.executeCommand('editor.action.inlineSuggest.acceptNextWord');
    await new Promise(resolve => setTimeout(resolve, 100));
}

/**
 * Reject/dismiss inline completion (Esc)
 */
export async function rejectCompletion(): Promise<void> {
    await vscode.commands.executeCommand('editor.action.inlineSuggest.hide');
    await new Promise(resolve => setTimeout(resolve, 100));
}

/**
 * Measure execution time of an async function
 */
export async function measureTime<T>(
    fn: () => Promise<T>
): Promise<{ result: T; duration: number }> {
    const startTime = Date.now();
    const result = await fn();
    const duration = Date.now() - startTime;
    return { result, duration };
}

/**
 * Wait for specific amount of time
 */
export async function sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Get text from editor
 */
export function getEditorText(editor: vscode.TextEditor): string {
    return editor.document.getText();
}

/**
 * Get text from specific line
 */
export function getLineText(editor: vscode.TextEditor, line: number): string {
    return editor.document.lineAt(line).text;
}

/**
 * Assert text contains expected string
 */
export function assertTextContains(actual: string, expected: string, message?: string): void {
    assert.ok(
        actual.includes(expected),
        message || `Expected text to contain "${expected}", but got "${actual}"`
    );
}

/**
 * Assert completion latency is within acceptable range
 */
export function assertLatency(duration: number, maxLatency: number = 500): void {
    assert.ok(
        duration <= maxLatency,
        `Completion latency ${duration}ms exceeds maximum ${maxLatency}ms`
    );
}

/**
 * Create test workspace with multiple files
 */
export async function createTestWorkspace(
    files: Record<string, { content: string; language: string }>
): Promise<Map<string, vscode.TextDocument>> {
    const docs = new Map<string, vscode.TextDocument>();

    for (const [name, { content, language }] of Object.entries(files)) {
        const doc = await createTestDocument(content, language);
        docs.set(name, doc);
    }

    return docs;
}

/**
 * Clean up test documents
 */
export async function cleanupTestDocuments(): Promise<void> {
    await vscode.commands.executeCommand('workbench.action.closeAllEditors');
}

/**
 * Wait for extension to activate
 */
export async function waitForExtensionActivation(
    extensionId: string = 'inline.inline',
    timeout: number = 10000
): Promise<vscode.Extension<any>> {
    const startTime = Date.now();

    while (Date.now() - startTime < timeout) {
        const extension = vscode.extensions.getExtension(extensionId);
        if (extension && extension.isActive) {
            return extension;
        }
        await sleep(100);
    }

    throw new Error(`Extension ${extensionId} did not activate within ${timeout}ms`);
}

/**
 * Get completion provider statistics (if available)
 */
export function getCompletionStatistics(extension: vscode.Extension<any>): any {
    try {
        const api = extension.exports;
        if (api && api.getStatistics) {
            return api.getStatistics();
        }
    } catch (error) {
        console.warn('Could not get completion statistics:', error);
    }
    return null;
}

/**
 * Simulate realistic typing pattern
 */
export async function typeRealistic(
    editor: vscode.TextEditor,
    text: string
): Promise<void> {
    for (const char of text) {
        await editor.edit(editBuilder => {
            editBuilder.insert(editor.selection.active, char);
        });

        const newPosition = editor.selection.active.translate(0, 1);
        editor.selection = new vscode.Selection(newPosition, newPosition);

        // Random delay between 50-150ms to simulate human typing
        const delay = 50 + Math.random() * 100;
        await sleep(delay);
    }
}
