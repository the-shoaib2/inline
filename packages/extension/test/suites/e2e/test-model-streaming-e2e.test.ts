import * as assert from 'assert';
import * as vscode from 'vscode';
import { MockModel } from '../../utilities/model-mock';
import { waitFor, sleep, measureTime } from '../../utilities/completion-helpers';

suite('Model Streaming E2E Tests', () => {
    let mockModel: MockModel;

    suiteSetup(async () => {
        console.log('Setting up Model Streaming E2E Tests...');
    });

    setup(() => {
        mockModel = new MockModel(50, 25); // 50ms latency, 25 tokens/sec
    });

    teardown(async () => {
        mockModel.resetTokenCount();
    });

    test('Should stream tokens in real-time', async () => {
        const prompt = 'function add(a, b) {\n    return';
        const expectedResponse = ' a + b;\n}';
        mockModel.setPredefinedResponse(prompt, expectedResponse);

        const tokens: string[] = [];
        const startTime = Date.now();

        for await (const token of mockModel.generateStream(prompt, 50)) {
            tokens.push(token);
        }

        const duration = Date.now() - startTime;
        const fullText = tokens.join('');

        // Assertions
        assert.ok(tokens.length > 0, 'Should generate tokens');
        assert.strictEqual(fullText, expectedResponse, 'Should match expected response');
        assert.ok(duration >= 50, 'Should respect initial latency');

        console.log(`✓ Streamed ${tokens.length} tokens in ${duration}ms`);
    });

    test('Should measure token generation speed', async () => {
        const prompt = 'function multiply(a, b) {';
        const response = ' return a * b;\n}';
        mockModel.setPredefinedResponse(prompt, response);

        const startTime = Date.now();
        const tokens: string[] = [];

        for await (const token of mockModel.generateStream(prompt, 50)) {
            tokens.push(token);
        }

        const duration = Date.now() - startTime;
        const tokensPerSecond = (tokens.length / duration) * 1000;

        assert.ok(tokensPerSecond >= 15, `Token generation speed should be >= 15 tokens/sec, got ${tokensPerSecond.toFixed(2)}`);

        console.log(`✓ Token generation speed: ${tokensPerSecond.toFixed(2)} tokens/sec`);
    });

    test('Should handle empty prompt gracefully', async () => {
        const prompt = '';
        const tokens: string[] = [];

        try {
            for await (const token of mockModel.generateStream(prompt, 10)) {
                tokens.push(token);
            }
            // Should still work, just return default response
            assert.ok(true, 'Should handle empty prompt');
        } catch (error) {
            assert.fail('Should not throw error on empty prompt');
        }
    });

    test('Should respect max tokens limit', async () => {
        const prompt = 'function test() {';
        const maxTokens = 5;
        const tokens: string[] = [];

        for await (const token of mockModel.generateStream(prompt, maxTokens)) {
            tokens.push(token);
        }

        assert.ok(tokens.length <= maxTokens, `Should not exceed ${maxTokens} tokens, got ${tokens.length}`);

        console.log(`✓ Respected max tokens limit: ${tokens.length}/${maxTokens}`);
    });

    test('Should track token count correctly', async () => {
        const prompt = 'class Example {';
        mockModel.resetTokenCount();

        const tokens: string[] = [];
        for await (const token of mockModel.generateStream(prompt, 20)) {
            tokens.push(token);
        }

        const tokenCount = mockModel.getTokenCount();
        assert.strictEqual(tokenCount, tokens.length, 'Token count should match generated tokens');

        console.log(`✓ Token count tracked: ${tokenCount}`);
    });

    test('Should simulate realistic completion latency', async () => {
        const prompt = 'import React from';
        const { duration } = await measureTime(async () => {
            const tokens: string[] = [];
            for await (const token of mockModel.generateStream(prompt, 10)) {
                tokens.push(token);
            }
            return tokens;
        });

        // Should have initial latency + token generation time
        assert.ok(duration >= 50, 'Should include initial latency');
        assert.ok(duration < 2000, 'Should complete in reasonable time');

        console.log(`✓ Completion latency: ${duration}ms`);
    });

    test('Should handle multiple consecutive generations', async () => {
        const prompts = [
            'function add(a, b) {',
            'function subtract(a, b) {',
            'function multiply(a, b) {'
        ];

        for (const prompt of prompts) {
            const tokens: string[] = [];
            for await (const token of mockModel.generateStream(prompt, 15)) {
                tokens.push(token);
            }
            assert.ok(tokens.length > 0, `Should generate tokens for: ${prompt}`);
        }

        console.log('✓ Handled multiple consecutive generations');
    });

    test('Should provide different responses for different prompts', async () => {
        const prompt1 = 'function test1() {';
        const prompt2 = 'class Test2 {';

        const tokens1: string[] = [];
        for await (const token of mockModel.generateStream(prompt1, 20)) {
            tokens1.push(token);
        }

        const tokens2: string[] = [];
        for await (const token of mockModel.generateStream(prompt2, 20)) {
            tokens2.push(token);
        }

        const text1 = tokens1.join('');
        const text2 = tokens2.join('');

        assert.notStrictEqual(text1, text2, 'Should provide different responses for different prompts');

        console.log('✓ Generated different responses for different prompts');
    });
});

suite('Model Streaming Performance Tests', () => {
    test('Should meet latency requirements', async () => {
        const fastModel = new MockModel(30, 50); // Fast model
        const prompt = 'const result =';

        const { duration } = await measureTime(async () => {
            const tokens: string[] = [];
            for await (const token of fastModel.generateStream(prompt, 10)) {
                tokens.push(token);
            }
            return tokens;
        });

        // Target: < 500ms for small completions
        assert.ok(duration < 500, `Latency ${duration}ms should be < 500ms`);

        console.log(`✓ Met latency requirement: ${duration}ms < 500ms`);
    });

    test('Should handle slow model gracefully', async () => {
        const slowModel = new MockModel(200, 10); // Slow model
        const prompt = 'function slow() {';

        const { duration, result } = await measureTime(async () => {
            const tokens: string[] = [];
            for await (const token of slowModel.generateStream(prompt, 5)) {
                tokens.push(token);
            }
            return tokens;
        });

        assert.ok(result.length > 0, 'Should still generate tokens even with slow model');
        assert.ok(duration >= 200, 'Should respect slow model latency');

        console.log(`✓ Handled slow model: ${duration}ms`);
    });

    test('Should maintain consistent token generation rate', async () => {
        const model = new MockModel(50, 20);
        const prompt = 'function test() {';

        const tokenTimestamps: number[] = [];
        const startTime = Date.now();

        for await (const token of model.generateStream(prompt, 10)) {
            tokenTimestamps.push(Date.now() - startTime);
        }

        // Check that tokens are generated at relatively consistent intervals
        if (tokenTimestamps.length > 2) {
            const intervals: number[] = [];
            for (let i = 1; i < tokenTimestamps.length; i++) {
                intervals.push(tokenTimestamps[i] - tokenTimestamps[i - 1]);
            }

            const avgInterval = intervals.reduce((a, b) => a + b, 0) / intervals.length;
            const expectedInterval = 1000 / 20; // 20 tokens/sec = 50ms per token

            // Allow 50% variance
            const variance = Math.abs(avgInterval - expectedInterval) / expectedInterval;
            assert.ok(variance < 0.5, `Token generation should be consistent, variance: ${(variance * 100).toFixed(1)}%`);

            console.log(`✓ Consistent token generation: ${avgInterval.toFixed(1)}ms avg interval`);
        }
    });
});
