/**
 * Context Commands
 * VS Code commands for managing .inline context folder
 */

import * as vscode from 'vscode';
import { ContextFileManager, WorkspaceScanner } from '@inline/context';

export class ContextCommands {
    private contextFileManager: ContextFileManager;
    private workspaceScanner: WorkspaceScanner;

    constructor(
        contextFileManager: ContextFileManager,
        workspaceScanner: WorkspaceScanner
    ) {
        this.contextFileManager = contextFileManager;
        this.workspaceScanner = workspaceScanner;
    }

    /**
     * Register all context commands
     */
    registerCommands(context: vscode.ExtensionContext): void {
        context.subscriptions.push(
            vscode.commands.registerCommand('inline.regenerateContext', () => this.regenerateContext()),
            vscode.commands.registerCommand('inline.openContextFile', () => this.openContextFile()),
            vscode.commands.registerCommand('inline.addCustomContext', () => this.addCustomContext())
        );
    }

    /**
     * Regenerate context.md from workspace scan
     */
    private async regenerateContext(): Promise<void> {
        const workspaceFolders = vscode.workspace.workspaceFolders;

        if (!workspaceFolders || workspaceFolders.length === 0) {
            vscode.window.showWarningMessage('No workspace folder open');
            return;
        }

        try {
            await vscode.window.withProgress({
                location: vscode.ProgressLocation.Notification,
                title: 'Regenerating project context...',
                cancellable: false
            }, async (progress) => {
                for (const workspace of workspaceFolders) {
                    progress.report({ message: `Scanning ${workspace.name}...` });

                    // Scan workspace
                    const projectContext = await this.workspaceScanner.scanWorkspace(workspace.uri);

                    progress.report({ message: 'Generating context.md...' });

                    // Generate context file
                    await this.contextFileManager.generateContextFile(workspace.uri, projectContext);
                }
            });

            vscode.window.showInformationMessage(
                '✅ Project context regenerated successfully!',
                'Open Context File'
            ).then(selection => {
                if (selection === 'Open Context File') {
                    this.openContextFile();
                }
            });
        } catch (error) {
            vscode.window.showErrorMessage(`Failed to regenerate context: ${error}`);
        }
    }

    /**
     * Open .inline/context.md file
     */
    private async openContextFile(): Promise<void> {
        const workspaceFolders = vscode.workspace.workspaceFolders;

        if (!workspaceFolders || workspaceFolders.length === 0) {
            vscode.window.showWarningMessage('No workspace folder open');
            return;
        }

        try {
            const contextFileUri = vscode.Uri.joinPath(
                workspaceFolders[0].uri,
                '.inline',
                'context.md'
            );

            // Check if file exists
            try {
                await vscode.workspace.fs.stat(contextFileUri);
            } catch {
                // File doesn't exist, create it first
                const answer = await vscode.window.showInformationMessage(
                    'Context file not found. Generate it now?',
                    'Yes',
                    'No'
                );

                if (answer === 'Yes') {
                    await this.regenerateContext();
                    return;
                } else {
                    return;
                }
            }

            // Open file
            const document = await vscode.workspace.openTextDocument(contextFileUri);
            await vscode.window.showTextDocument(document);
        } catch (error) {
            vscode.window.showErrorMessage(`Failed to open context file: ${error}`);
        }
    }

    /**
     * Add custom context snippet
     */
    private async addCustomContext(): Promise<void> {
        const workspaceFolders = vscode.workspace.workspaceFolders;

        if (!workspaceFolders || workspaceFolders.length === 0) {
            vscode.window.showWarningMessage('No workspace folder open');
            return;
        }

        // Prompt for context type
        const contextType = await vscode.window.showQuickPick([
            { label: 'API Endpoint', description: 'Document an API endpoint' },
            { label: 'Common Pattern', description: 'Document a coding pattern' },
            { label: 'Utility Function', description: 'Document a utility function' },
            { label: 'Data Model', description: 'Document a data model' },
            { label: 'Custom', description: 'Add custom context' }
        ], {
            placeHolder: 'Select context type'
        });

        if (!contextType) return;

        // Prompt for context content
        const content = await vscode.window.showInputBox({
            prompt: 'Enter context content',
            placeHolder: 'e.g., POST /api/users - Create new user',
        });

        if (!content) return;

        try {
            const contextFileUri = vscode.Uri.joinPath(
                workspaceFolders[0].uri,
                '.inline',
                'context.md'
            );

            // Read existing content
            let existingContent = '';
            try {
                const fileContent = await vscode.workspace.fs.readFile(contextFileUri);
                existingContent = new TextDecoder().decode(fileContent);
            } catch {
                // File doesn't exist, will be created
            }

            // Find custom context section
            const marker = '<!-- CUSTOM CONTEXT -->';
            const markerIndex = existingContent.indexOf(marker);

            let newContent: string;
            if (markerIndex !== -1) {
                // Insert after marker
                const beforeMarker = existingContent.substring(0, markerIndex + marker.length);
                const afterMarker = existingContent.substring(markerIndex + marker.length);

                newContent = beforeMarker + '\n\n### ' + contextType.label + '\n' + content + '\n' + afterMarker;
            } else {
                // Append to end
                newContent = existingContent + '\n\n### ' + contextType.label + '\n' + content + '\n';
            }

            // Write updated content
            await vscode.workspace.fs.writeFile(
                contextFileUri,
                new TextEncoder().encode(newContent)
            );

            vscode.window.showInformationMessage(
                '✅ Custom context added!',
                'Open Context File'
            ).then(selection => {
                if (selection === 'Open Context File') {
                    this.openContextFile();
                }
            });
        } catch (error) {
            vscode.window.showErrorMessage(`Failed to add custom context: ${error}`);
        }
    }
}
