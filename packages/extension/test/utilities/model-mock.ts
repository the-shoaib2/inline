import { ModelInfo } from '@inline/intelligence';

/**
 * Mock model for testing with streaming support
 */
export class MockModel {
  private responseDelay: number;
  private tokensPerSecond: number;
  private predefinedResponses: Map<string, string>;
  private tokenCount: number = 0;

  constructor(delay: number = 100, tokensPerSecond: number = 20) {
    this.responseDelay = delay;
    this.tokensPerSecond = tokensPerSecond;
    this.predefinedResponses = new Map();
  }

  /**
   * Set predefined response for a specific prompt
   */
  setPredefinedResponse(prompt: string, response: string): void {
    this.predefinedResponses.set(prompt, response);
  }

  /**
   * Generate completion (non-streaming)
   */
  async generate(prompt: string): Promise<string> {
    // Simulate processing delay
    await new Promise(resolve => setTimeout(resolve, this.responseDelay));

    // Check for predefined response
    if (this.predefinedResponses.has(prompt)) {
      return this.predefinedResponses.get(prompt)!;
    }

    // Generate mock completion based on prompt
    if (prompt.includes('function')) {
      return 'function example() {\n  return true;\n}';
    } else if (prompt.includes('class')) {
      return 'class Example {\n  constructor() {}\n}';
    } else if (prompt.includes('import')) {
      return "import { something } from 'module';";
    } else {
      return 'const result = true;';
    }
  }

  /**
   * Generate completion with streaming tokens
   */
  async *generateStream(prompt: string, maxTokens: number = 50): AsyncGenerator<string> {
    // Initial delay
    await new Promise(resolve => setTimeout(resolve, this.responseDelay));

    // Get response
    const response = this.predefinedResponses.has(prompt)
      ? this.predefinedResponses.get(prompt)!
      : await this.generate(prompt);

    // Tokenize and stream
    const tokens = this.tokenize(response);
    const tokenDelay = 1000 / this.tokensPerSecond;

    for (let i = 0; i < Math.min(tokens.length, maxTokens); i++) {
      yield tokens[i];
      this.tokenCount++;
      await new Promise(resolve => setTimeout(resolve, tokenDelay));
    }
  }

  /**
   * Simple tokenization (split by spaces and newlines)
   */
  private tokenize(text: string): string[] {
    const tokens: string[] = [];
    let current = '';

    for (const char of text) {
      if (char === ' ' || char === '\n' || char === '\t') {
        if (current) {
          tokens.push(current);
          current = '';
        }
        tokens.push(char);
      } else {
        current += char;
      }
    }

    if (current) {
      tokens.push(current);
    }

    return tokens;
  }

  getTokenCount(): number {
    return this.tokenCount;
  }

  resetTokenCount(): void {
    this.tokenCount = 0;
  }
}

/**
 * Create mock model info
 */
export function createMockModelInfo(overrides?: Partial<ModelInfo>): ModelInfo {
  return {
    id: 'mock-model',
    name: 'Mock Model',
    size: 1000000,
    description: 'Mock model for testing',
    languages: ['typescript', 'javascript', 'python'],
    requirements: {
      vram: 2,
      ram: 4,
      cpu: true,
      gpu: false
    },
    isDownloaded: true,
    path: '/mock/path/model.gguf',
    ...overrides
  };
}

/**
 * Create multiple mock models
 */
export function createMockModels(): ModelInfo[] {
  return [
    createMockModelInfo({
      id: 'small-model',
      name: 'Small Model',
      size: 500000,
      requirements: { vram: 1, ram: 2, cpu: true }
    }),
    createMockModelInfo({
      id: 'medium-model',
      name: 'Medium Model',
      size: 2000000,
      requirements: { vram: 4, ram: 6, cpu: true, gpu: true }
    }),
    createMockModelInfo({
      id: 'large-model',
      name: 'Large Model',
      size: 8000000,
      requirements: { vram: 8, ram: 12, gpu: true }
    })
  ];
}
