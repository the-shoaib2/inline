/**
 * Language Definitions
 * Defines identifying files, extensions, and regex patterns for symbol extraction.
 * This file allows adding new languages without modifying the core scanner logic.
 */

export interface LanguageDefinition {
    projectType: string;
    identifyingFiles: string[]; // e.g. ['package.json', '**/*.ts']
    extensions: string[];       // e.g. ['.ts', '.tsx']
    classPattern?: RegExp;
    functionPattern?: RegExp;
}

export const LANGUAGE_DEFINITIONS: Record<string, LanguageDefinition> = {
    'javascript': {
        projectType: 'JavaScript',
        identifyingFiles: ['package.json', '**/*.js', '**/*.jsx'],
        extensions: ['.js', '.jsx', '.mjs', '.cjs'],
        classPattern: /class\s+(\w+)/g,
        functionPattern: /(?:function\s+|export\s+const\s+|public\s+|private\s+)(\w+)\s*=/g
    },
    'typescript': {
        projectType: 'TypeScript',
        identifyingFiles: ['tsconfig.json', '**/*.ts', '**/*.tsx'],
        extensions: ['.ts', '.tsx'],
        classPattern: /class\s+(\w+)/g,
        functionPattern: /(?:function\s+|export\s+const\s+|public\s+|private\s+)(\w+)\s*=/g
    },
    'python': {
        projectType: 'Python',
        identifyingFiles: ['requirements.txt', 'pyproject.toml', '**/*.py'],
        extensions: ['.py'],
        classPattern: /class\s+(\w+)/g,
        functionPattern: /def\s+(\w+)/g
    },
    'java': {
        projectType: 'Java',
        identifyingFiles: ['pom.xml', 'build.gradle', '**/*.java'],
        extensions: ['.java'],
        classPattern: /class\s+(\w+)/g,
        functionPattern: /(?:public|protected|private)\s+(?:static\s+)?[\w<>]+\s+(\w+)\s*\(/g
    },
    'c': {
        projectType: 'C',
        identifyingFiles: ['**/*.c', '**/*.h'],
        extensions: ['.c', '.h'],
        functionPattern: /(\w+)\s*\([^)]*\)\s*\{/g
    },
    'cpp': {
        projectType: 'C++',
        identifyingFiles: ['**/*.cpp', '**/*.hpp', '**/*.cc', '**/*.cxx'],
        extensions: ['.cpp', '.hpp', '.cc', '.cxx'],
        classPattern: /class\s+(\w+)/g,
        functionPattern: /(\w+)\s*\([^)]*\)\s*\{/g
    },
    'rust': {
        projectType: 'Rust',
        identifyingFiles: ['Cargo.toml', '**/*.rs'],
        extensions: ['.rs'],
        classPattern: /(?:struct|enum|trait)\s+(\w+)/g,
        functionPattern: /fn\s+(\w+)/g
    },
    'go': {
        projectType: 'Go',
        identifyingFiles: ['go.mod', '**/*.go'],
        extensions: ['.go'],
        classPattern: /type\s+(\w+)\s+(?:struct|interface)/g,
        functionPattern: /func\s+(\w+)/g
    },
    'ruby': {
        projectType: 'Ruby',
        identifyingFiles: ['Gemfile', '**/*.rb'],
        extensions: ['.rb'],
        classPattern: /class\s+(\w+)/g,
        functionPattern: /def\s+(\w+)/g
    },
    'php': {
        projectType: 'PHP',
        identifyingFiles: ['composer.json', '**/*.php'],
        extensions: ['.php'],
        classPattern: /class\s+(\w+)/g,
        functionPattern: /function\s+(\w+)/g
    },
    'swift': {
        projectType: 'Swift',
        identifyingFiles: ['Package.swift', '**/*.swift'],
        extensions: ['.swift'],
        classPattern: /class\s+(\w+)/g,
        functionPattern: /func\s+(\w+)/g
    },
    'kotlin': {
        projectType: 'Kotlin',
        identifyingFiles: ['**/*.kt'],
        extensions: ['.kt'],
        classPattern: /class\s+(\w+)/g,
        functionPattern: /fun\s+(\w+)/g
    }
};
