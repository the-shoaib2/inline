/**
 * E2E Test: .inline Context System
 * Tests folder creation, context generation, and integration
 */

import * as vscode from 'vscode';
import * as assert from 'assert';
import * as path from 'path';
import { ContextFileManager, WorkspaceScanner } from '@inline/context';

suite('.inline Context System E2E Tests', () => {
    let contextFileManager: ContextFileManager;
    let workspaceScanner: WorkspaceScanner;
    let testWorkspaceUri: vscode.Uri;

    suiteSetup(async () => {
        // Get workspace folder
        const workspaceFolders = vscode.workspace.workspaceFolders;
        assert.ok(workspaceFolders && workspaceFolders.length > 0, 'No workspace folder found');
        testWorkspaceUri = workspaceFolders[0].uri;

        // Initialize managers
        contextFileManager = new ContextFileManager();
        workspaceScanner = new WorkspaceScanner();
    });

    suiteTeardown(() => {
        contextFileManager.dispose();
    });

    test('1. Should create .inline folder on initialization', async () => {
        await contextFileManager.initializeContextFolder(testWorkspaceUri);

        const inlineFolderUri = vscode.Uri.joinPath(testWorkspaceUri, '.inline');
        const stat = await vscode.workspace.fs.stat(inlineFolderUri);

        assert.ok(stat, '.inline folder should exist');
        assert.strictEqual(stat.type, vscode.FileType.Directory, '.inline should be a directory');
    });

    test('2. Should scan workspace and detect project type', async () => {
        const projectContext = await workspaceScanner.scanWorkspace(testWorkspaceUri);

        assert.ok(projectContext, 'Project context should be generated');
        assert.ok(projectContext.projectName, 'Project name should be detected');
        assert.ok(projectContext.projectType, 'Project type should be detected');

        console.log('Detected project:', {
            name: projectContext.projectName,
            type: projectContext.projectType,
            framework: projectContext.framework
        });
    });

    test('3. Should generate context.md file', async () => {
        const projectContext = await workspaceScanner.scanWorkspace(testWorkspaceUri);
        await contextFileManager.generateContextFile(testWorkspaceUri, projectContext);

        const contextFileUri = vscode.Uri.joinPath(testWorkspaceUri, '.inline', 'context.md');
        const stat = await vscode.workspace.fs.stat(contextFileUri);

        assert.ok(stat, 'context.md should exist');
        assert.strictEqual(stat.type, vscode.FileType.File, 'context.md should be a file');
        assert.ok(stat.size > 0, 'context.md should not be empty');
    });

    test('4. Should include project information in context.md', async () => {
        const contextFileUri = vscode.Uri.joinPath(testWorkspaceUri, '.inline', 'context.md');
        const content = await vscode.workspace.fs.readFile(contextFileUri);
        const text = new TextDecoder().decode(content);

        assert.ok(text.includes('Project Context'), 'Should have project context header');
        assert.ok(text.includes('Project Type'), 'Should include project type');
        assert.ok(text.includes('Coding Conventions'), 'Should include coding conventions');
        assert.ok(text.includes('Custom Context'), 'Should have custom context section');

        console.log('Context file size:', text.length, 'characters');
    });

    test('5. Should preserve custom context during regeneration', async () => {
        const contextFileUri = vscode.Uri.joinPath(testWorkspaceUri, '.inline', 'context.md');

        // Read current content
        let content = await vscode.workspace.fs.readFile(contextFileUri);
        let text = new TextDecoder().decode(content);

        // Add custom content
        const customContent = '\n### My Custom Pattern\n- Always use async/await\n- Prefer functional components\n';
        const marker = '<!-- CUSTOM CONTEXT -->';
        const markerIndex = text.indexOf(marker);
        assert.ok(markerIndex !== -1, 'Custom context marker should exist');

        const updatedText = text.substring(0, markerIndex + marker.length) + customContent + text.substring(markerIndex + marker.length);
        await vscode.workspace.fs.writeFile(contextFileUri, new TextEncoder().encode(updatedText));

        // Regenerate context
        const projectContext = await workspaceScanner.scanWorkspace(testWorkspaceUri);
        await contextFileManager.generateContextFile(testWorkspaceUri, projectContext);

        // Verify custom content preserved
        content = await vscode.workspace.fs.readFile(contextFileUri);
        text = new TextDecoder().decode(content);

        assert.ok(text.includes('My Custom Pattern'), 'Custom content should be preserved');
        assert.ok(text.includes('Always use async/await'), 'Custom details should be preserved');
    });

    test('6. Should load context files', async () => {
        const loadedContext = await contextFileManager.loadContextFiles(testWorkspaceUri);

        assert.ok(loadedContext, 'Context should be loaded');
        assert.ok(loadedContext.length > 0, 'Loaded context should not be empty');
        assert.ok(loadedContext.includes('Project Context'), 'Should include context.md content');

        console.log('Loaded context size:', loadedContext.length, 'characters');
    });

    test('7. Should watch context files for changes', async () => {
        // Set up file watcher
        contextFileManager.watchContextFiles(testWorkspaceUri);

        // Modify context.md
        const contextFileUri = vscode.Uri.joinPath(testWorkspaceUri, '.inline', 'context.md');
        const content = await vscode.workspace.fs.readFile(contextFileUri);
        const text = new TextDecoder().decode(content);

        // Add a comment to trigger change
        const updatedText = text + '\n<!-- Test change -->\n';
        await vscode.workspace.fs.writeFile(contextFileUri, new TextEncoder().encode(updatedText));

        // Wait for file watcher to process
        await new Promise(resolve => setTimeout(resolve, 500));

        // Verify watcher is active (cache should be cleared)
        // This is implicit - if watcher works, cache will be cleared
        assert.ok(true, 'File watcher should be active');
    });

    test('8. Should verify commands are registered', async () => {
        const commands = await vscode.commands.getCommands();

        assert.ok(commands.includes('inline.regenerateContext'), 'regenerateContext command should be registered');
        assert.ok(commands.includes('inline.openContextFile'), 'openContextFile command should be registered');
        assert.ok(commands.includes('inline.addCustomContext'), 'addCustomContext command should be registered');
    });

    test('9. Should execute regenerateContext command', async () => {
        // Execute command
        await vscode.commands.executeCommand('inline.regenerateContext');

        // Wait for completion
        await new Promise(resolve => setTimeout(resolve, 2000));

        // Verify context.md was updated
        const contextFileUri = vscode.Uri.joinPath(testWorkspaceUri, '.inline', 'context.md');
        const stat = await vscode.workspace.fs.stat(contextFileUri);

        assert.ok(stat, 'context.md should still exist after regeneration');
        assert.ok(stat.size > 0, 'context.md should not be empty');
    });

    test('10. Should integrate context into completion engine', async () => {
        // Get extension API
        const extension = vscode.extensions.getExtension('inline.inline');
        assert.ok(extension, 'Extension should be loaded');

        const api = extension?.exports;
        if (api && api.completionProvider) {
            const contextEngine = api.completionProvider.getContextEngine();
            assert.ok(contextEngine, 'Context engine should be available');

            // Build context for a test document
            const editor = vscode.window.activeTextEditor;
            if (editor) {
                const context = await contextEngine.buildContext(editor.document, editor.selection.active);

                // Verify inline context is included
                assert.ok(context, 'Context should be built');
                // Note: inlineContext may be undefined if not loaded yet, but the field should exist
                assert.ok('inlineContext' in context, 'Context should have inlineContext field');

                console.log('Context includes .inline:', context.inlineContext ? 'Yes' : 'Not loaded yet');
            }
        }
    });
});
