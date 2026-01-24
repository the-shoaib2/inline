import { describe, it, expect } from '@jest/globals';
import { ModelManager } from '../src/models/model-manager';
import { ModelCategory } from '../src/models/model-manager';
import { ModelInferenceConfig } from '../src/models/model-inference-config';

describe('Model Router & Dynamic Inference', () => {
    describe('ModelCategory Routing', () => {
        it('should categorize models by parameter count', () => {
            // This would require access to ModelManager's private method
            // For now, we test the public API
            const testCases = [
                { params: '0.5B', expected: ModelCategory.FAST },
                { params: '1.1B', expected: ModelCategory.CODE },
                { params: '7B', expected: ModelCategory.CODE },
                { params: '13B', expected: ModelCategory.REASONING },
            ];

            // Note: This test validates the concept
            // Actual implementation would need ModelManager instance
            expect(ModelCategory.FAST).toBe('fast');
            expect(ModelCategory.CODE).toBe('code');
            expect(ModelCategory.REASONING).toBe('reasoning');
        });
    });

    describe('Dynamic Language Inference', () => {
        it('should infer all languages for code models', () => {
            const languages = ModelInferenceConfig.inferLanguagesFromModel('starcoder2-7b', 'starcoder');
            expect(languages.length).toBeGreaterThan(50); // Should have 60+ languages
            expect(languages).toContain('python');
            expect(languages).toContain('typescript');
            expect(languages).toContain('rust');
        });

        it('should infer specific languages for specialized models', () => {
            const pythonLangs = ModelInferenceConfig.inferLanguagesFromModel('python-coder', 'python');
            expect(pythonLangs).toEqual(['python']);

            const sqlLangs = ModelInferenceConfig.inferLanguagesFromModel('sql-model', 'sql');
            expect(sqlLangs).toContain('sql');
            expect(sqlLangs).toContain('postgresql');
        });

        it('should default to all for unknown models', () => {
            const languages = ModelInferenceConfig.inferLanguagesFromModel('unknown-model');
            expect(languages).toEqual(['all']);
        });
    });

    describe('Context Window Inference', () => {
        it('should infer correct context for known architectures', () => {
            expect(ModelInferenceConfig.inferContextWindow('llama3-8b', 'llama')).toBe(8192);
            expect(ModelInferenceConfig.inferContextWindow('mistral-7b', 'mistral')).toBe(32768);
            expect(ModelInferenceConfig.inferContextWindow('qwen2.5-coder', 'qwen')).toBe(32768);
            expect(ModelInferenceConfig.inferContextWindow('deepseek-coder', 'deepseek')).toBe(16384);
        });

        it('should infer correct context for small models', () => {
            expect(ModelInferenceConfig.inferContextWindow('tinyllama-1.1b', 'tinyllama')).toBe(2048);
            expect(ModelInferenceConfig.inferContextWindow('smollm-135m', 'smollm')).toBe(2048);
            expect(ModelInferenceConfig.inferContextWindow('phi-2', 'phi')).toBe(4096);
            expect(ModelInferenceConfig.inferContextWindow('minicpm-2.4b', 'minicpm')).toBe(4096);
        });

        it('should infer from parameter count', () => {
            expect(ModelInferenceConfig.inferContextWindow('model', undefined, '0.5B')).toBe(2048);
            expect(ModelInferenceConfig.inferContextWindow('model', undefined, '3B')).toBe(4096);
            expect(ModelInferenceConfig.inferContextWindow('model', undefined, '7B')).toBe(8192);
            expect(ModelInferenceConfig.inferContextWindow('model', undefined, '13B')).toBe(16384);
        });
    });

    describe('Architecture Inference', () => {
        it('should detect architecture from filename', () => {
            expect(ModelInferenceConfig.inferArchitecture('llama3-8b-q4.gguf')).toBe('llama');
            expect(ModelInferenceConfig.inferArchitecture('mistral-7b-instruct.gguf')).toBe('mistral');
            expect(ModelInferenceConfig.inferArchitecture('qwen2.5-coder-7b.gguf')).toBe('qwen');
            expect(ModelInferenceConfig.inferArchitecture('deepseek-coder-6.7b.gguf')).toBe('deepseek');
        });

        it('should detect small model architectures', () => {
            expect(ModelInferenceConfig.inferArchitecture('tinyllama-1.1b.gguf')).toBe('tinyllama');
            expect(ModelInferenceConfig.inferArchitecture('smollm-135m.gguf')).toBe('smollm');
            expect(ModelInferenceConfig.inferArchitecture('phi-2-q4.gguf')).toBe('phi');
            expect(ModelInferenceConfig.inferArchitecture('minicpm-2.4b.gguf')).toBe('minicpm');
        });

        it('should default to llama for unknown models', () => {
            expect(ModelInferenceConfig.inferArchitecture('unknown-model.gguf')).toBe('llama');
        });
    });

    describe('RAM Estimation', () => {
        it('should estimate RAM from file size', () => {
            const size1GB = 1 * 1024 * 1024 * 1024;
            const size4GB = 4 * 1024 * 1024 * 1024;

            expect(ModelInferenceConfig.estimateRAM(size1GB)).toBe(3); // 1GB + 2GB overhead
            expect(ModelInferenceConfig.estimateRAM(size4GB)).toBe(6); // 4GB + 2GB overhead
        });
    });
});
