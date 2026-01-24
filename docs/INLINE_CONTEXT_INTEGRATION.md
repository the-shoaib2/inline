# .inline Context Folder - Integration Guide

## Quick Integration Steps

To activate the .inline context system in your extension, add this to `extension.ts`:

```typescript
import { ContextFileManager, WorkspaceScanner } from '@inline/context';
import { ContextCommands } from './commands/context-commands';

export async function activate(context: vscode.ExtensionContext) {
    // ... existing activation code
    
    // Initialize .inline context system
    const contextFileManager = new ContextFileManager();
    const workspaceScanner = new WorkspaceScanner();
    const contextCommands = new ContextCommands(contextFileManager, workspaceScanner);
    
    // Register commands
    contextCommands.registerCommands(context);
    
    // Auto-generate context on activation (if enabled)
    const config = vscode.workspace.getConfiguration('inline.context');
    const autoGenerate = config.get<boolean>('autoGenerate', true);
    
    if (autoGenerate && vscode.workspace.workspaceFolders) {
        for (const workspace of vscode.workspace.workspaceFolders) {
            try {
                // Create .inline folder
                await contextFileManager.initializeContextFolder(workspace.uri);
                
                // Scan and generate context
                const projectContext = await workspaceScanner.scanWorkspace(workspace.uri);
                await contextFileManager.generateContextFile(workspace.uri, projectContext);
                
                // Watch for changes
                contextFileManager.watchContextFiles(workspace.uri);
            } catch (error) {
                console.error('[Inline] Failed to initialize context:', error);
            }
        }
    }
    
    // Cleanup on deactivation
    context.subscriptions.push({
        dispose: () => contextFileManager.dispose()
    });
}
```

## Available Commands

Users can access these commands via Command Palette (Ctrl+Shift+P):

- **Inline: Regenerate Project Context** - Rescan workspace and update context.md
- **Inline: Open .inline/context.md** - Open context file for editing
- **Inline: Add Custom Context** - Add custom context snippet

## Configuration

Users can configure in VS Code settings:

```json
{
  "inline.context.autoGenerate": true,
  "inline.context.scanDepth": 3,
  "inline.context.maxFiles": 1000,
  "inline.context.includePatterns": ["**/*.ts", "**/*.js", "**/*.py"],
  "inline.context.excludePatterns": ["**/node_modules/**", "**/dist/**"]
}
```

## Testing

To test the implementation:

1. Open a workspace
2. Activate extension
3. Check for `.inline` folder creation
4. Verify `context.md` contains project info
5. Edit context.md and regenerate
6. Verify custom edits are preserved

## Files Created

- `context-file-manager.ts` - Folder and file management
- `workspace-scanner.ts` - Project analysis
- `context-templates.ts` - Framework templates
- `context-commands.ts` - VS Code commands
- Configuration in `package.json`
- Integration in `context-engine.ts`
