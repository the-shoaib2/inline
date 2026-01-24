/**
 * Quick Test Script for Auto-Suggestions
 * Run this in the Extension Development Host to verify everything works
 */

import * as vscode from 'vscode';

export async function runQuickTest() {
    const results: string[] = [];

    results.push('=== INLINE AUTO-SUGGESTION QUICK TEST ===\n');

    // Test 1: Extension loaded
    results.push('1. Testing extension loaded...');
    const extension = vscode.extensions.getExtension('inline.inline');
    if (extension) {
        results.push('   ✅ Extension loaded');
        results.push(`   Version: ${extension.packageJSON.version}`);
    } else {
        results.push('   ❌ Extension not found');
        return results.join('\n');
    }

    // Test 2: .inline folder exists
    results.push('\n2. Testing .inline folder...');
    const workspaceFolders = vscode.workspace.workspaceFolders;
    if (workspaceFolders && workspaceFolders.length > 0) {
        const inlineUri = vscode.Uri.joinPath(workspaceFolders[0].uri, '.inline');
        try {
            const stat = await vscode.workspace.fs.stat(inlineUri);
            if (stat.type === vscode.FileType.Directory) {
                results.push('   ✅ .inline folder exists');
            }
        } catch {
            results.push('   ❌ .inline folder not found');
        }
    } else {
        results.push('   ⚠️  No workspace folder open');
    }

    // Test 3: context.md exists
    results.push('\n3. Testing context.md...');
    if (workspaceFolders && workspaceFolders.length > 0) {
        const contextUri = vscode.Uri.joinPath(workspaceFolders[0].uri, '.inline', 'context.md');
        try {
            const content = await vscode.workspace.fs.readFile(contextUri);
            const text = new TextDecoder().decode(content);
            results.push('   ✅ context.md exists');
            results.push(`   Size: ${text.length} characters`);

            // Check content
            if (text.includes('Project Context')) {
                results.push('   ✅ Contains project context');
            }
            if (text.includes('Project Type')) {
                results.push('   ✅ Contains project type');
            }
            if (text.includes('Coding Conventions')) {
                results.push('   ✅ Contains coding conventions');
            }
        } catch {
            results.push('   ❌ context.md not found');
        }
    }

    // Test 4: Commands registered
    results.push('\n4. Testing commands...');
    const commands = await vscode.commands.getCommands();
    const inlineCommands = [
        'inline.regenerateContext',
        'inline.openContextFile',
        'inline.addCustomContext'
    ];

    for (const cmd of inlineCommands) {
        if (commands.includes(cmd)) {
            results.push(`   ✅ ${cmd}`);
        } else {
            results.push(`   ❌ ${cmd} not found`);
        }
    }

    // Test 5: Context engine
    results.push('\n5. Testing context engine...');
    const api = extension.exports;
    if (api && api.completionProvider) {
        results.push('   ✅ Completion provider available');

        const contextEngine = api.completionProvider.getContextEngine();
        if (contextEngine) {
            results.push('   ✅ Context engine available');

            // Try to build context
            const editor = vscode.window.activeTextEditor;
            if (editor) {
                try {
                    const context = await contextEngine.buildContext(
                        editor.document,
                        editor.selection.active
                    );
                    results.push('   ✅ Context built successfully');

                    if (context.inlineContext) {
                        results.push('   ✅ .inline context loaded into completions');
                    } else {
                        results.push('   ⚠️  .inline context not yet loaded');
                    }
                } catch (error) {
                    results.push(`   ❌ Context build failed: ${error}`);
                }
            } else {
                results.push('   ⚠️  No active editor to test context');
            }
        } else {
            results.push('   ❌ Context engine not available');
        }
    } else {
        results.push('   ❌ Completion provider not available');
    }

    // Test 6: Configuration
    results.push('\n6. Testing configuration...');
    const config = vscode.workspace.getConfiguration('inline.context');
    results.push(`   autoGenerate: ${config.get('autoGenerate')}`);
    results.push(`   scanDepth: ${config.get('scanDepth')}`);
    results.push(`   maxFiles: ${config.get('maxFiles')}`);

    // Summary
    results.push('\n=== TEST SUMMARY ===');
    const passed = results.filter(r => r.includes('✅')).length;
    const failed = results.filter(r => r.includes('❌')).length;
    const warnings = results.filter(r => r.includes('⚠️')).length;

    results.push(`Passed: ${passed}`);
    results.push(`Failed: ${failed}`);
    results.push(`Warnings: ${warnings}`);

    if (failed === 0) {
        results.push('\n🎉 ALL TESTS PASSED! Auto-suggestions ready!');
    } else {
        results.push('\n⚠️  Some tests failed. Check details above.');
    }

    return results.join('\n');
}

// Register command to run test
export function registerQuickTest(context: vscode.ExtensionContext) {
    context.subscriptions.push(
        vscode.commands.registerCommand('inline.runQuickTest', async () => {
            const results = await runQuickTest();

            // Show results in new document
            const doc = await vscode.workspace.openTextDocument({
                content: results,
                language: 'markdown'
            });
            await vscode.window.showTextDocument(doc, {
                preview: true,
                viewColumn: vscode.ViewColumn.Beside
            });
        })
    );
}
