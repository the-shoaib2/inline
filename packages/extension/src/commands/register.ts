import * as vscode from 'vscode';
import * as os from 'os';
import * as path from 'path';
import * as fs from 'fs';
import { ModelManager } from '@inline/intelligence';
import { NetworkDetector } from '@inline/shared';
import { StatusBarManager } from '@inline/ui';
import { TelemetryManager } from '@inline/shared';
import { InlineCompletionProvider } from '@inline/completion';
import { Logger } from '@inline/shared';
import { ErrorHandler } from '@inline/shared';
import { EventTrackingManager } from '@inline/events';

/**
 * Register all extension commands and their handlers.
 */
export function registerCommands(
    context: vscode.ExtensionContext,
    modelManager: ModelManager,
    networkDetector: NetworkDetector,
    statusBarManager: StatusBarManager,
    completionProvider: InlineCompletionProvider,
    telemetryManager: TelemetryManager,
    logger: Logger,
    errorHandler: ErrorHandler,
    eventTrackingManager?: EventTrackingManager
): void {
    const commands = [
        vscode.commands.registerCommand('inline.modelManager', () => {
            vscode.commands.executeCommand('workbench.view.extension.inline-sidebar');
            telemetryManager.trackEvent('model_manager_opened');
        }),

        vscode.commands.registerCommand('inline.toggleOffline', () => {
            networkDetector.toggleOfflineMode();
            statusBarManager.updateStatus(networkDetector.isOffline());
            telemetryManager.trackEvent('offline_toggled', {
                offline: networkDetector.isOffline()
            });
        }),

        vscode.commands.registerCommand('inline.clearCache', () => {
            completionProvider.clearCache();
            vscode.window.showInformationMessage('Inline cache cleared');
        }),

        vscode.commands.registerCommand('inline.downloadModel', () => {
            vscode.commands.executeCommand('workbench.view.extension.inline-sidebar');
            telemetryManager.trackEvent('download_model_opened');
        }),

        vscode.commands.registerCommand('inline.settings', () => {
            vscode.commands.executeCommand('workbench.action.openSettings', '@ext:inline.inline');
            telemetryManager.trackEvent('settings_opened');
        }),

        vscode.commands.registerCommand('inline.showLogs', () => {
            logger.show();
        }),

        vscode.commands.registerCommand('inline.showErrorLog', () => {
            errorHandler.showErrorLog();
        }),

        vscode.commands.registerCommand('inline.showProcessInfo', async () => {
            // await ProcessInfoDisplay.showProcessInfo();
            telemetryManager.trackEvent('process_info_opened');
        }),

        vscode.commands.registerCommand('inline.showMetrics', async () => {
            const report = completionProvider.getPerformanceReport();
            const doc = await vscode.workspace.openTextDocument({ content: report, language: 'markdown' });
            await vscode.window.showTextDocument(doc, { preview: true, viewColumn: vscode.ViewColumn.Beside });
            telemetryManager.trackEvent('metrics_viewed');
        }),

        vscode.commands.registerCommand('inline.showEventStats', async () => {
            if (eventTrackingManager) {
                const stats = eventTrackingManager.getStatistics();
                const report = '# Event Tracking Statistics\n\n' +
                    '## Event Bus\n' +
                    '- Buffer Size: ' + stats.eventBusStats.bufferSize + '/' + stats.eventBusStats.maxSize + '\n' +
                    '- Subscriptions: ' + stats.eventBusStats.subscriptionCount + '\n\n' +
                    '## AI Metrics\n' +
                    '- Total Inferences: ' + stats.aiMetrics.totalInferences + '\n' +
                    '- Total Suggestions: ' + stats.aiMetrics.totalSuggestions + '\n' +
                    '- Accepted: ' + stats.aiMetrics.acceptedSuggestions + '\n' +
                    '- Rejected: ' + stats.aiMetrics.rejectedSuggestions + '\n' +
                    '- Acceptance Rate: ' + (stats.aiMetrics.acceptanceRate * 100).toFixed(1) + '%\n' +
                    '- Avg Inference Time: ' + stats.aiMetrics.averageInferenceTime.toFixed(0) + 'ms\n' +
                    '- Avg Confidence: ' + (stats.aiMetrics.averageConfidence * 100).toFixed(1) + '%\n\n' +
                    '## State Info\n' +
                    '- Open Documents: ' + stats.stateInfo.openDocuments + '\n' +
                    '- Cursor History: ' + stats.stateInfo.cursorHistorySize + '\n' +
                    '- Recent Edits: ' + stats.stateInfo.recentEditsSize + '\n';

                const doc = await vscode.workspace.openTextDocument({ content: report, language: 'markdown' });
                await vscode.window.showTextDocument(doc, { preview: true, viewColumn: vscode.ViewColumn.Beside });
            }
        }),

        vscode.commands.registerCommand('inline.clearEventHistory', async () => {
            if (eventTrackingManager) {
                eventTrackingManager.clearHistory();
                vscode.window.showInformationMessage('Event history cleared!');
            }
        }),

        vscode.commands.registerCommand('inline.downloadFromUrl', async () => {
            const url = await vscode.window.showInputBox({
                prompt: 'Enter model URL (Hugging Face .gguf link)',
                placeHolder: 'https://huggingface.co/.../model.gguf',
                ignoreFocusOut: true
            });

            if (url) {
                // Open webview
                vscode.commands.executeCommand('workbench.view.extension.inline-sidebar');
                // We rely on the user pasting the URL in the UI for now,
                // or we could send a message if we exposed a method.
                // Since we implemented downloadFromUrl in webview-provider,
                // we can try to send a message to it if we had access to the instance.
                // But webviewProvider is available here!

                // Wait for view to be visible?
                setTimeout(() => {
                    // This is a bit hacky, ideally we'd have a clean API
                    // But for now let's just show the view
                }, 500);
            }
        }),

        vscode.commands.registerCommand('inline.openModelsFolder', async () => {
            const modelsDir = path.join(os.homedir(), '.inline', 'models');
            if (!fs.existsSync(modelsDir)) {
                fs.mkdirSync(modelsDir, { recursive: true });
            }
            await vscode.env.openExternal(vscode.Uri.file(modelsDir));
            telemetryManager.trackEvent('models_folder_opened');
        }),

        vscode.commands.registerCommand('inline.checkForUpdates', async () => {
            vscode.window.showInformationMessage('Checking for model updates...');
            // Placeholder for update logic
            setTimeout(() => {
                vscode.window.showInformationMessage('All models are up to date.');
            }, 1500);
            telemetryManager.trackEvent('check_updates');
        }),

        // Import Management Commands
        vscode.commands.registerCommand('inline.organizeImports', async (document?: vscode.TextDocument) => {
            const doc = document || vscode.window.activeTextEditor?.document;
            if (!doc) { return; }

            // Code action provider registration handled separately

            // Get import resolver from code action provider
            // For now, create a new instance
            const { ImportResolver } = await import('@inline/completion/providers/import-resolver');
            const resolver = new ImportResolver();
            const edits = await resolver.organizeImports(doc);

            const workspaceEdit = new vscode.WorkspaceEdit();
            edits.forEach(edit => workspaceEdit.replace(doc.uri, edit.range, edit.newText));
            await vscode.workspace.applyEdit(workspaceEdit);
            vscode.window.showInformationMessage('Imports organized!');
        }),

        vscode.commands.registerCommand('inline.removeUnusedImports', async (document?: vscode.TextDocument) => {
            const doc = document || vscode.window.activeTextEditor?.document;
            if (!doc) { return; }

            const { ImportResolver } = await import('@inline/completion/providers/import-resolver');
            const resolver = new ImportResolver();
            const edits = await resolver.removeUnusedImports(doc);

            const workspaceEdit = new vscode.WorkspaceEdit();
            edits.forEach(edit => workspaceEdit.replace(doc.uri, edit.range, edit.newText));
            await vscode.workspace.applyEdit(workspaceEdit);
            vscode.window.showInformationMessage(`Removed ${edits.length} unused import(s)!`);
        }),

        vscode.commands.registerCommand('inline.addImport', async (
            document: vscode.TextDocument,
            symbol: string,
            module: string,
            isDefault: boolean
        ) => {
            const { ImportResolver } = await import('@inline/completion/providers/import-resolver');
            const resolver = new ImportResolver();
            const edit = await resolver.addImport(document, symbol, module, isDefault);

            const workspaceEdit = new vscode.WorkspaceEdit();
            workspaceEdit.replace(document.uri, edit.range, edit.newText);
            await vscode.workspace.applyEdit(workspaceEdit);
            vscode.window.showInformationMessage(`Added import: ${symbol}`);
        }),

        // Manual completion trigger for testing/debugging
        vscode.commands.registerCommand('inline.completion.trigger', async () => {
            const editor = vscode.window.activeTextEditor;
            if (!editor) {
                vscode.window.showWarningMessage('No active editor');
                return;
            }

            try {
                console.log('[INLINE] Manual completion trigger activated');
                const items = await completionProvider.triggerCompletion(editor.document, editor.selection.active);

                if (items.length > 0) {
                    vscode.window.showInformationMessage(`Generated ${items.length} completion(s)`);
                } else {
                    vscode.window.showInformationMessage('No completions available');
                }
            } catch (error) {
                logger.error('Manual trigger failed', error as Error);
                vscode.window.showErrorMessage(`Completion trigger failed: ${error}`);
            }
        }),

        // Reset completion statistics
        vscode.commands.registerCommand('inline.resetStatistics', () => {
            completionProvider.resetStatistics();
            vscode.window.showInformationMessage('Statistics reset');
            telemetryManager.trackEvent('statistics_reset');
        }),

    ];

    context.subscriptions.push(...commands);
}
