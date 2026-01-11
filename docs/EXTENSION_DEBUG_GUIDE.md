# Extension Development Host Launch Guide

## Current Configuration Status

✅ Launch configuration fixed in [.vscode/launch.json](file:///c:/Users/thesh/OneDrive/Desktop/inline/.vscode/launch.json)  
✅ Build output verified at `packages/extension/dist/extension.js`  
✅ Sample workspace exists with test files  
✅ PreLaunchTask configured correctly

## How to Launch Extension Development Host

### Method 1: Using Debug Panel (Recommended)

1. **Open the Run and Debug panel**:
   - Press `Ctrl+Shift+D` (Windows/Linux) or `Cmd+Shift+D` (Mac)
   - Or click the "Run and Debug" icon in the Activity Bar

2. **Select the launch configuration**:
   - At the top of the panel, click the dropdown menu
   - Select **"Run Extension (Sample Workspace)"**

3. **Start debugging**:
   - Click the green play button (▶️) or press `F5`
   - Wait for the compile task to complete
   - A new VS Code window (Extension Development Host) should open

### Method 2: Using F5 Shortcut

1. Press `F5`
2. If prompted, select **"Run Extension (Sample Workspace)"** from the dropdown
3. Wait for compilation
4. Extension Development Host window opens

## What Should Happen

When you launch successfully:

1. **Terminal Output**: You'll see the compile task running:
   ```
   > inline@0.1.0 compile
   > turbo run compile --filter=inline
   ```

2. **New Window Opens**: A new VS Code window titled **"[Extension Development Host]"** appears

3. **Workspace Loaded**: The new window should show:
   - Folder: `sample-workspace`
   - Files visible in Explorer:
     - `hello.c`
     - `liner-serch.cpp`
     - `test-decorators.ts`
     - `test.py`
     - `test.ts`

4. **Extension Activates**: You should see:
   - "Inline is ready!" notification
   - Inline icon in the Activity Bar
   - Status bar shows Inline status

## Troubleshooting

### Issue: Extension Development Host opens but no workspace folder

**Symptoms**: New window opens but shows "No Folder Open" or empty workspace

**Solution**: The workspace path might not be resolving correctly. Try:

1. **Use absolute path** in launch.json:
   ```json
   "args": [
       "C:\\Users\\thesh\\OneDrive\\Desktop\\inline\\packages\\extension\\test\\fixtures\\sample-workspace",
       "--extensionDevelopmentPath=${workspaceFolder}/packages/extension"
   ]
   ```

2. **Or use the workspace file approach**:
   - Create `sample-workspace.code-workspace` in the sample-workspace folder
   - Update launch.json to point to the workspace file

### Issue: Compile task fails

**Symptoms**: Error message about task not found or compilation errors

**Check**:
```powershell
cd c:\Users\thesh\OneDrive\Desktop\inline
pnpm compile
```

If this fails, the preLaunchTask will also fail.

### Issue: Extension doesn't activate

**Symptoms**: Window opens with workspace but no "Inline is ready!" message

**Check**:
1. Look for errors in Debug Console (`Ctrl+Shift+Y`)
2. Check Output panel > "Inline" channel
3. Verify extension.js was built: `Test-Path packages\extension\dist\extension.js`

## Current Launch Configurations

### 1. Run Extension (Sample Workspace)
- Opens sample workspace with test files
- Best for testing extension features in isolation
- Workspace: `packages/extension/test/fixtures/sample-workspace`

### 2. Run Extension  
- Opens the current workspace (entire inline project)
- Best for testing extension in a real monorepo environment
- Workspace: Root of inline project

## Next Steps

**Please clarify what you're experiencing:**

1. Does the Extension Development Host window open at all?
2. If it opens, does it show "No Folder Open" or does it show the sample-workspace folder?
3. Are there any error messages in the Debug Console or Terminal?
4. Does the extension activate (do you see "Inline is ready!" notification)?

This information will help me provide a more targeted fix.
