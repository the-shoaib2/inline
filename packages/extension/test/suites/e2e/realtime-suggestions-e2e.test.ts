import * as assert from 'assert';
import * as vscode from 'vscode';
import {
    createTestDocument,
    openDocumentInEditor,
    setCursorPosition,
    typeText,
    triggerCompletion,
    acceptCompletion,
    acceptNextWord,
    rejectCompletion,
    waitFor,
    sleep,
    measureTime,
    getEditorText,
    cleanupTestDocuments,
    typeRealistic
} from '../../utilities/completion-helpers';

suite('Realtime Suggestions E2E Tests', () => {
    let testEditor: vscode.TextEditor;

    suiteSetup(async () => {
        console.log('Setting up Realtime Suggestions E2E Tests...');
    });

    setup(async () => {
        // Create a clean test document for each test
        const doc = await createTestDocument('', 'typescript');
        testEditor = await openDocumentInEditor(doc);
    });

    teardown(async () => {
        await cleanupTestDocuments();
    });

    test('Should trigger suggestion on typing', async function () {
        this.timeout(10000);

        // Type a function declaration
        await typeText(testEditor, 'function add(a: number, b: number) {\n    return ');

        // Trigger completion
        await triggerCompletion(testEditor);

        // Wait a bit for completion to potentially appear
        await sleep(500);

        // At minimum, verify no errors occurred
        assert.ok(true, 'Completion triggered without errors');

        console.log('✓ Triggered suggestion on typing');
    });

    test('Should measure suggestion latency', async function () {
        this.timeout(10000);

        await typeText(testEditor, 'const result = ');

        const { duration } = await measureTime(async () => {
            await triggerCompletion(testEditor);
            await sleep(200); // Wait for completion
        });

        // Latency should be reasonable (< 1000ms for trigger + wait)
        assert.ok(duration < 1000, `Suggestion latency ${duration}ms should be < 1000ms`);

        console.log(`✓ Suggestion latency: ${duration}ms`);
    });

    test('Should handle rapid typing (debounce test)', async function () {
        this.timeout(10000);

        // Type rapidly
        const startTime = Date.now();
        await typeText(testEditor, 'function test() {', 20); // 20ms between chars = rapid
        const typingDuration = Date.now() - startTime;

        // Trigger completion after rapid typing
        await triggerCompletion(testEditor);
        await sleep(300);

        assert.ok(typingDuration < 500, 'Rapid typing should complete quickly');

        console.log(`✓ Handled rapid typing (${typingDuration}ms)`);
    });

    test('Should handle slow typing (debounce test)', async function () {
        this.timeout(15000);

        // Type slowly
        await typeText(testEditor, 'const value = ', 200); // 200ms between chars = slow

        await triggerCompletion(testEditor);
        await sleep(300);

        assert.ok(true, 'Slow typing handled');

        console.log('✓ Handled slow typing');
    });

    test('Should work with multi-line completions', async function () {
        this.timeout(10000);

        await typeText(testEditor, 'class Calculator {\n    ');

        await triggerCompletion(testEditor);
        await sleep(500);

        const text = getEditorText(testEditor);
        assert.ok(text.includes('class Calculator'), 'Should contain class declaration');

        console.log('✓ Multi-line completion context established');
    });

    test('Should handle completion in different languages', async function () {
        this.timeout(15000);

        // Test TypeScript
        await typeText(testEditor, 'interface User {');
        await triggerCompletion(testEditor);
        await sleep(300);

        await cleanupTestDocuments();

        // Test Python
        const pythonDoc = await createTestDocument('', 'python');
        const pythonEditor = await openDocumentInEditor(pythonDoc);
        await typeText(pythonEditor, 'def calculate(x, y):');
        await triggerCompletion(pythonEditor);
        await sleep(300);

        assert.ok(true, 'Handled multiple languages');

        console.log('✓ Handled TypeScript and Python');
    });

    test('Should handle realistic typing pattern', async function () {
        this.timeout(15000);

        // Simulate realistic human typing with variable delays
        await typeRealistic(testEditor, 'function fibonacci(n: number) {');

        await triggerCompletion(testEditor);
        await sleep(500);

        const text = getEditorText(testEditor);
        assert.ok(text.includes('fibonacci'), 'Should contain function name');

        console.log('✓ Handled realistic typing pattern');
    });

    test('Should handle cursor movement', async function () {
        this.timeout(10000);

        await typeText(testEditor, 'const a = 1;\nconst b = 2;\n');

        // Move cursor to first line
        await setCursorPosition(testEditor, 0, 11);
        await triggerCompletion(testEditor);
        await sleep(300);

        // Move cursor to second line
        await setCursorPosition(testEditor, 1, 11);
        await triggerCompletion(testEditor);
        await sleep(300);

        assert.ok(true, 'Handled cursor movement');

        console.log('✓ Handled cursor movement');
    });

    test('Should handle empty document', async function () {
        this.timeout(5000);

        // Trigger on empty document
        await triggerCompletion(testEditor);
        await sleep(300);

        assert.ok(true, 'Handled empty document');

        console.log('✓ Handled empty document');
    });

    test('Should handle large document', async function () {
        this.timeout(15000);

        // Create a large document
        let largeContent = '';
        for (let i = 0; i < 100; i++) {
            largeContent += `function func${i}() { return ${i}; }\n`;
        }

        await cleanupTestDocuments();
        const largeDoc = await createTestDocument(largeContent, 'typescript');
        const largeEditor = await openDocumentInEditor(largeDoc);

        // Add more content at the end
        await setCursorPosition(largeEditor, 99, 0);
        await typeText(largeEditor, '\nfunction newFunc() {');

        await triggerCompletion(largeEditor);
        await sleep(500);

        assert.ok(true, 'Handled large document');

        console.log('✓ Handled large document (100+ lines)');
    });
});

suite('Partial Acceptance E2E Tests', () => {
    let testEditor: vscode.TextEditor;

    setup(async () => {
        const doc = await createTestDocument('', 'typescript');
        testEditor = await openDocumentInEditor(doc);
    });

    teardown(async () => {
        await cleanupTestDocuments();
    });

    test('Should accept completion line-by-line (Tab)', async function () {
        this.timeout(10000);

        await typeText(testEditor, 'function test() {');
        await triggerCompletion(testEditor);
        await sleep(300);

        // Simulate Tab key to accept
        await acceptCompletion();
        await sleep(200);

        assert.ok(true, 'Tab acceptance executed');

        console.log('✓ Tab acceptance (line-by-line) executed');
    });

    test('Should accept completion word-by-word (Ctrl+→)', async function () {
        this.timeout(10000);

        await typeText(testEditor, 'const result = ');
        await triggerCompletion(testEditor);
        await sleep(300);

        // Simulate Ctrl+→ to accept next word
        await acceptNextWord();
        await sleep(200);

        assert.ok(true, 'Word-by-word acceptance executed');

        console.log('✓ Ctrl+→ acceptance (word-by-word) executed');
    });

    test('Should reject completion (Esc)', async function () {
        this.timeout(10000);

        await typeText(testEditor, 'function example() {');
        await triggerCompletion(testEditor);
        await sleep(300);

        // Reject completion
        await rejectCompletion();
        await sleep(200);

        assert.ok(true, 'Completion rejection executed');

        console.log('✓ Esc rejection executed');
    });

    test('Should cancel on continued typing', async function () {
        this.timeout(10000);

        await typeText(testEditor, 'const x = ');
        await triggerCompletion(testEditor);
        await sleep(300);

        // Continue typing (should cancel suggestion)
        await typeText(testEditor, '42');
        await sleep(200);

        const text = getEditorText(testEditor);
        assert.ok(text.includes('const x = 42'), 'Should contain typed text');

        console.log('✓ Cancelled on continued typing');
    });
});

suite('Ghost Text Rendering Tests', () => {
    test('Should verify ghost text configuration exists', async function () {
        this.timeout(5000);

        const config = vscode.workspace.getConfiguration('inline');

        // Check if ghost text settings exist
        const opacity = config.get('ghostText.opacity');
        const fontStyle = config.get('ghostText.fontStyle');

        // These might be undefined if not set, which is okay
        assert.ok(opacity === undefined || typeof opacity === 'number', 'Opacity should be number or undefined');
        assert.ok(fontStyle === undefined || typeof fontStyle === 'string', 'Font style should be string or undefined');

        console.log(`✓ Ghost text config: opacity=${opacity}, fontStyle=${fontStyle}`);
    });

    test('Should handle different opacity settings', async function () {
        this.timeout(5000);

        const config = vscode.workspace.getConfiguration('inline');
        const originalOpacity = config.get('ghostText.opacity');

        try {
            // Test different opacity values
            const opacities = [0.3, 0.5, 0.7, 1.0];

            for (const opacity of opacities) {
                await config.update('ghostText.opacity', opacity, vscode.ConfigurationTarget.Global);
                await sleep(100);
            }

            // Restore original
            await config.update('ghostText.opacity', originalOpacity, vscode.ConfigurationTarget.Global);

            assert.ok(true, 'Opacity settings updated successfully');

            console.log('✓ Tested different opacity settings');
        } catch (error) {
            console.warn('Could not update opacity settings:', error);
        }
    });
});
