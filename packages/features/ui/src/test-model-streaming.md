# Test Model Streaming Implementation

This document contains reference code for implementing streaming functionality in the Test Model feature.

## Implementation Notes

This method should be added to the `WebviewProvider` class to replace the existing `testModel()` method.

## Code Reference

```typescript
/**
 * Streaming implementation for Test Model feature
 * This method replaces the testModel() method in webview-provider.ts
 */

// Add this method to WebviewProvider class:

private async testModelWithStreaming(): Promise<void> {
    try {
        // Step 1: Check if model is loaded
        const currentModel = this.modelManager.getCurrentModel();
        if(!currentModel) {
            this._view?.webview.postMessage({
                command: 'testModelResult',
                success: false,
                error: '❌ No model loaded\n\n📋 Steps to fix:\n1. Go to Model tab\n2. Select a model\n3. Click "Load Model"\n4. Wait for "Model loaded successfully"\n5. Return here and test again'
            });
            return;
        }

        // Step 2: Check if inference engine is available
        const engine = this.modelManager.getInferenceEngine();
        if(!engine) {
            this._view?.webview.postMessage({
                command: 'testModelResult',
                success: false,
                error: `❌ Inference engine not initialized\n\nModel: ${currentModel.name}\n\n📋 Possible causes:\n- Model still loading\n- Insufficient RAM\n- Corrupted model file\n\n💡 Try:\n1. Unload model\n2. Reload model\n3. Check available RAM`
            });
            return;
        }

        // Step 3: Run test inference with STREAMING
        const testPrompt = 'function add(a, b) {\n    return';
        const startTime = Date.now();

        console.log('[Inline] 🧪 Testing model with sample prompt...');

        // Access internal streaming API
        const llamaEngine = engine as any;

        if(!llamaEngine.model || !llamaEngine.activeSequence) {
            throw new Error('Model or sequence not available');
        }

        // Tokenize prompt
        const tokens = llamaEngine.model.tokenize(testPrompt);

        // Evaluate and stream tokens
        const stream = await llamaEngine.activeSequence.evaluate(tokens, {
            temperature: 0.3,
            topP: 0.95,
            topK: 40,
            repeatPenalty: 1.1
        });

        // Stream tokens in real-time to webview
        let streamedText = '';
        let tokenCount = 0;
        const maxTokens = 50;

        for await (const token of stream) {
            if (tokenCount >= maxTokens) break;

            const text = llamaEngine.model.detokenize([token]);
            streamedText += text;
            tokenCount++;

            // Send each token to webview for live display
            this._view?.webview.postMessage({
                command: 'testModelStreaming',
                token: text
            });

            // Small delay for visual effect (10ms)
            await new Promise(resolve => setTimeout(resolve, 10));
        }

        const latency = Date.now() - startTime;

        // Step 4: Validate result
        if (!streamedText || streamedText.trim().length === 0) {
            this._view?.webview.postMessage({
                command: 'testModelResult',
                success: false,
                error: `⚠️ Model returned empty completion\n\nModel: ${currentModel.name}\nLatency: ${latency}ms\n\n📋 This might indicate:\n- Model still warming up\n- Incompatible prompt format\n- Model configuration issue\n\n💡 Try:\n1. Wait 10 seconds\n2. Test again`
            });
            return;
        }

        // Step 5: Quality check
        const completionLength = streamedText.trim().length;
        const hasCode = /[a-zA-Z0-9+\-*\/=]/.test(streamedText);
        const quality = completionLength > 5 && hasCode ? 'Good' : 'Poor';

        // Send final result
        this._view?.webview.postMessage({
            command: 'testModelResult',
            success: true,
            result: `✅ Model is working properly!\n\n📊 Test Results:\n━━━━━━━━━━━━━━━━━━━━━━\nModel: ${currentModel.name}\nLatency: ${latency}ms\nQuality: ${quality}\nTokens: ${tokenCount}\nOutput Length: ${completionLength} chars\n\n📝 Test Prompt:\n${testPrompt}\n\n🤖 Model Completion:\n${streamedText}\n\n${latency < 1000 ? '⚡ Excellent speed!' : latency < 3000 ? '✓ Good speed' : '⚠️ Slow'}\n${quality === 'Good' ? '✓ Quality looks good' : '⚠️ Quality could be better'}`
        });

        console.log(`[Inline] ✅ Model test passed: ${latency}ms, ${tokenCount} tokens`);

    } catch (error: any) {
        console.error('[Inline] ❌ Model test failed:', error);

        let errorDetails = error.message || String(error);
        let suggestions = '';

        if (errorDetails.includes('Timeout')) {
            suggestions = '\n\n📋 Model is too slow:\n- Try smaller model\n- Close other applications';
        } else if (errorDetails.includes('memory') || errorDetails.includes('RAM')) {
            suggestions = '\n\n📋 Insufficient memory:\n- Close other applications\n- Use smaller model';
        } else {
            suggestions = '\n\n📋 General troubleshooting:\n- Restart VS Code\n- Reload model';
        }

        this._view?.webview.postMessage({
            command: 'testModelResult',
            success: false,
            error: `❌ Test failed\n\n🔍 Error:\n${errorDetails}${suggestions}`
        });
    }
}
```

## Usage

To integrate this streaming functionality:

1. Add this method to the `WebviewProvider` class in `webview-provider.ts`
2. Update the message handler to call `testModelWithStreaming()` instead of `testModel()`
3. Update the webview HTML/JS to handle the `testModelStreaming` command for real-time token display
