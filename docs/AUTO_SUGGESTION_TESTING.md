# Auto-Suggestion Testing Guide

## 🚀 Quick Start - Test in 3 Steps

### Step 1: Launch Extension (Press F5)

1. Open VS Code
2. Press **F5** (or Run > Start Debugging)
3. A new "Extension Development Host" window opens
4. Wait ~1-2 seconds for initialization

**Expected Output:**
- Status bar shows "Inline is ready!"
- Check Output panel (View > Output > Select "Inline")
- Should see: ".inline context initialized"

---

### Step 2: Verify .inline Context Created

In the Extension Development Host window:

1. Open File Explorer (Ctrl+Shift+E)
2. Look for `.inline` folder in workspace root
3. Open `.inline/context.md`

**Expected Content:**
```markdown
# Project Context - <your-project-name>

## Project Type
- Type: JavaScript/TypeScript (or Python, Java, etc.)
- Framework: React (or Vue, Angular, etc.)

## Key Dependencies
- react: ^18.2.0
- typescript: ^5.0.0
...

## Coding Conventions
- Indentation: 2 spaces
- Quotes: single
- Semicolons: Yes

## Component Patterns
(Framework-specific patterns)
```

---

### Step 3: Test Auto-Suggestions

#### Test 1: Basic Completion

1. Create a new file: `test.ts` (or `.js`, `.py`, etc.)
2. Type:
```typescript
function fetchUser
```
3. **Wait 1-2 seconds**
4. Look for ghost text suggestion

**Expected:** Inline suggestion appears with function implementation

#### Test 2: Context-Aware Completion

1. In same file, type:
```typescript
const MyComponent = () => {
  
```
2. **Wait 1-2 seconds**

**Expected:** Suggestion should match your project's patterns from context.md
- Uses your coding style (quotes, semicolons)
- Follows your framework conventions
- Matches your project structure

#### Test 3: Partial Acceptance

1. When suggestion appears:
   - Press **Tab** → Accept next line
   - Press **Ctrl+→** → Accept next word
   - Press **Esc** → Reject suggestion

---

## 🧪 Detailed Testing Checklist

### ✅ Extension Activation
- [ ] Extension loads without errors
- [ ] Status bar shows "Inline is ready!"
- [ ] No error notifications

### ✅ .inline Context System
- [ ] `.inline` folder created in workspace
- [ ] `context.md` file exists
- [ ] context.md contains project info
- [ ] Project type detected correctly
- [ ] Dependencies listed
- [ ] Coding conventions detected

### ✅ Commands Working
Test each command (Ctrl+Shift+P):

- [ ] `Inline: Regenerate Project Context`
  - Should update context.md
  - Should show success notification
  
- [ ] `Inline: Open .inline/context.md`
  - Should open context file
  
- [ ] `Inline: Add Custom Context`
  - Should prompt for context type
  - Should add to context.md

### ✅ Auto-Suggestions
- [ ] Suggestions appear when typing
- [ ] Ghost text is visible (faded text)
- [ ] Suggestions are relevant to code
- [ ] Suggestions match project style
- [ ] Tab accepts suggestion
- [ ] Esc rejects suggestion

### ✅ Context Integration
- [ ] Suggestions use project conventions
- [ ] Suggestions reference project dependencies
- [ ] Suggestions follow framework patterns
- [ ] Multi-line completions work

---

## 🔍 Debugging Tests

### Check Logs

1. View > Output
2. Select "Inline" from dropdown
3. Look for:
```
[INFO] Activating Inline extension...
[INFO] .inline context commands registered
[INFO] Initializing .inline context for: <workspace>
[INFO] .inline context initialized for <workspace>
[INFO] All .inline contexts initialized
```

### Check Extension API

Open Debug Console (Ctrl+Shift+Y) and run:
```javascript
// Get extension
const ext = vscode.extensions.getExtension('inline.inline');
const api = ext.exports;

// Check context engine
const contextEngine = api.completionProvider.getContextEngine();
console.log('Context Engine:', contextEngine);

// Check if context loaded
const editor = vscode.window.activeTextEditor;
if (editor) {
  contextEngine.buildContext(editor.document, editor.selection.active)
    .then(ctx => console.log('Has inline context:', !!ctx.inlineContext));
}
```

---

## 📊 Performance Testing

### Measure Initialization Time

1. Close Extension Development Host
2. Press F5 again
3. Note timestamps in Output panel:
   - Extension activation start
   - .inline context initialized
   - Total time should be **< 2.5 seconds**

### Measure Suggestion Speed

1. Type code
2. Note time until suggestion appears
3. Should be **< 1 second** for most cases

---

## 🐛 Common Issues & Fixes

### Issue: No .inline folder created

**Fix:**
1. Check: `inline.context.autoGenerate` is `true`
2. Check: Workspace folder is open
3. Try: Run "Inline: Regenerate Project Context"

### Issue: No suggestions appearing

**Fix:**
1. Check: Model is loaded (status bar)
2. Check: No errors in Output panel
3. Try: Run "Inline: Clear Cache"
4. Try: Reload window (Ctrl+Shift+P > Reload Window)

### Issue: Suggestions not using context

**Fix:**
1. Check: .inline/context.md exists and has content
2. Check: Output logs show "context initialized"
3. Try: Regenerate context
4. Try: Restart extension (F5 again)

### Issue: Extension crashes on activation

**Fix:**
1. Check Output panel for error details
2. Check: All dependencies installed (`pnpm install`)
3. Check: Extension compiled (`pnpm run compile`)

---

## 🎯 Success Criteria

Your auto-suggestions are working correctly if:

✅ Extension activates in < 2.5 seconds
✅ .inline folder created automatically
✅ context.md contains accurate project info
✅ Suggestions appear within 1 second of typing
✅ Suggestions match your coding style
✅ Suggestions reference your dependencies
✅ Commands execute without errors
✅ Context updates when regenerated

---

## 📝 Test Report Template

After testing, document results:

```markdown
## Test Results - [Date]

### Environment
- VS Code Version: 
- Extension Version: 
- Project Type: 
- Project Size: 

### Initialization
- Time to activate: 
- .inline created: ✅/❌
- context.md generated: ✅/❌
- Errors: 

### Auto-Suggestions
- Suggestions appear: ✅/❌
- Suggestion quality: ⭐⭐⭐⭐⭐ (1-5)
- Context awareness: ✅/❌
- Performance: ⭐⭐⭐⭐⭐ (1-5)

### Commands
- Regenerate: ✅/❌
- Open context: ✅/❌
- Add custom: ✅/❌

### Issues Found
1. 
2. 
3. 

### Overall: ✅ PASS / ❌ FAIL
```

---

## 🚀 Next Steps After Testing

If tests pass:
1. ✅ System is ready for use!
2. Customize context.md with project-specific info
3. Add custom patterns and conventions
4. Enjoy better code suggestions!

If tests fail:
1. Check logs for errors
2. Review troubleshooting section
3. Report issues with test results
