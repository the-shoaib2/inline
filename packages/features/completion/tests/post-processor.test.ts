import { describe, it, expect } from '@jest/globals';
import { PostProcessor } from '../src/processing/post-processor';
import { CodeContext } from '@inline/shared';

describe('PostProcessor', () => {
    let processor: PostProcessor;

    beforeEach(() => {
        processor = new PostProcessor();
    });

    describe('cleanOutput', () => {
        it('should remove markdown code blocks', () => {
            const input = '```typescript\nconst x = 1;\n```';
            const output = processor.cleanOutput(input);
            expect(output).toBe('const x = 1;');
        });

        it('should remove inline code markers', () => {
            const input = 'Use `const` instead of `var`';
            const output = processor.cleanOutput(input);
            expect(output).toBe('Use const instead of var');
        });

        it('should remove LLM artifacts', () => {
            const input = "Here's the code:\nconst x = 1;";
            const output = processor.cleanOutput(input);
            expect(output).toBe('const x = 1;');
        });

        it('should trim excessive blank lines', () => {
            const input = 'const x = 1;\n\n\n\nconst y = 2;';
            const output = processor.cleanOutput(input);
            expect(output).toBe('const x = 1;\n\nconst y = 2;');
        });
    });

    describe('extractCodeOnly', () => {
        it('should remove explanation lines', () => {
            const input = 'This is a variable.\nconst x = 1;\nNow we use it.';
            const output = processor.extractCodeOnly(input);
            expect(output).toBe('const x = 1;');
        });

        it('should preserve code comments', () => {
            const input = '// Important comment\nconst x = 1;';
            const output = processor.extractCodeOnly(input);
            expect(output).toContain('// Important comment');
        });
    });

    describe('validateSyntax', () => {
        it('should validate balanced braces in JavaScript', () => {
            const valid = 'function foo() { return 1; }';
            const invalid = 'function foo() { return 1;';

            expect(processor.validateSyntax(valid, 'javascript')).toBe(true);
            expect(processor.validateSyntax(invalid, 'javascript')).toBe(false);
        });

        it('should validate balanced parentheses', () => {
            const valid = 'const x = (1 + 2) * 3;';
            const invalid = 'const x = (1 + 2 * 3;';

            expect(processor.validateSyntax(valid, 'typescript')).toBe(true);
            expect(processor.validateSyntax(invalid, 'typescript')).toBe(false);
        });
    });

    describe('removeHallucinations', () => {
        it('should remove non-existent imports', () => {
            const code = "import { fake } from 'nonexistent';\nconst x = 1;";
            const context: CodeContext = {
                language: 'typescript',
                imports: [],
                prefix: '',
                suffix: ''
            } as CodeContext;

            const output = processor.removeHallucinations(code, context);
            expect(output).not.toContain('nonexistent');
            expect(output).toContain('const x = 1');
        });

        it('should keep standard library imports', () => {
            const code = "import { readFile } from 'fs';\nconst x = 1;";
            const context: CodeContext = {
                language: 'typescript',
                imports: [],
                prefix: '',
                suffix: ''
            } as CodeContext;

            const output = processor.removeHallucinations(code, context);
            expect(output).toContain('fs');
        });
    });

    describe('process (full pipeline)', () => {
        it('should process raw LLM output end-to-end', () => {
            const raw = "```typescript\nHere's the code:\nconst x = 1;\n```";
            const context: CodeContext = {
                language: 'typescript',
                imports: [],
                prefix: '',
                suffix: ''
            } as CodeContext;

            const output = processor.process(raw, context);
            expect(output).toBe('const x = 1;');
        });
    });
});
