/**
 * Context Templates
 * Provides templates for generating context.md based on project type
 */

import { ProjectContext } from './context-file-manager';

export interface ContextTemplate {
    name: string;
    description: string;
    sections: TemplateSection[];
}

export interface TemplateSection {
    title: string;
    content: (context: ProjectContext) => string;
    condition?: (context: ProjectContext) => boolean;
}

export class ContextTemplates {
    /**
     * Get template for project type
     */
    static getTemplate(projectType: string, framework?: string): ContextTemplate {
        // Match by framework first, then project type
        if (framework) {
            const frameworkTemplate = this.getFrameworkTemplate(framework);
            if (frameworkTemplate) return frameworkTemplate;
        }

        const typeTemplate = this.getProjectTypeTemplate(projectType);
        return typeTemplate || this.getGenericTemplate();
    }

    /**
     * Get framework-specific template
     */
    private static getFrameworkTemplate(framework: string): ContextTemplate | null {
        const templates: Record<string, ContextTemplate> = {
            'React': this.getReactTemplate(),
            'Vue': this.getVueTemplate(),
            'Angular': this.getAngularTemplate(),
            'Next.js': this.getNextJsTemplate(),
            'Express': this.getExpressTemplate(),
            'Django': this.getDjangoTemplate(),
            'Flask': this.getFlaskTemplate(),
            'FastAPI': this.getFastAPITemplate(),
        };

        return templates[framework] || null;
    }

    /**
     * Get project type template
     */
    private static getProjectTypeTemplate(projectType: string): ContextTemplate | null {
        const templates: Record<string, ContextTemplate> = {
            'JavaScript/TypeScript': this.getJavaScriptTemplate(),
            'Python': this.getPythonTemplate(),
            'Java': this.getJavaTemplate(),
            'Go': this.getGoTemplate(),
            'Rust': this.getRustTemplate(),
        };

        return templates[projectType] || null;
    }

    /**
     * React template
     */
    private static getReactTemplate(): ContextTemplate {
        return {
            name: 'React',
            description: 'Template for React projects',
            sections: [
                {
                    title: 'Component Patterns',
                    content: (ctx) => `
### Component Structure
- Use functional components with hooks
- Props interface defined above component
- Export component as default

### Common Hooks
- \`useState\` - Component state
- \`useEffect\` - Side effects
- \`useContext\` - Context consumption
- \`useMemo\` / \`useCallback\` - Performance optimization

### File Naming
- Components: PascalCase (e.g., \`UserProfile.tsx\`)
- Hooks: camelCase with 'use' prefix (e.g., \`useAuth.ts\`)
- Utils: camelCase (e.g., \`formatDate.ts\`)
`
                },
                {
                    title: 'State Management',
                    content: (ctx) => {
                        const hasRedux = Object.keys(ctx.dependencies).some(d => d.includes('redux'));
                        const hasZustand = Object.keys(ctx.dependencies).some(d => d.includes('zustand'));

                        if (hasRedux) return '- Using Redux for global state\n- Use Redux Toolkit for reducers and actions';
                        if (hasZustand) return '- Using Zustand for global state\n- Keep stores small and focused';
                        return '- Using React Context for global state\n- Keep context providers focused';
                    }
                }
            ]
        };
    }

    /**
     * Vue template
     */
    private static getVueTemplate(): ContextTemplate {
        return {
            name: 'Vue',
            description: 'Template for Vue projects',
            sections: [
                {
                    title: 'Component Patterns',
                    content: () => `
### Component Structure
- Use Composition API with \`<script setup>\`
- Define props with \`defineProps\`
- Emit events with \`defineEmits\`

### Common Composables
- \`ref\` / \`reactive\` - Reactive state
- \`computed\` - Computed properties
- \`watch\` / \`watchEffect\` - Watchers
- \`onMounted\` / \`onUnmounted\` - Lifecycle hooks
`
                }
            ]
        };
    }

    /**
     * Angular template
     */
    private static getAngularTemplate(): ContextTemplate {
        return {
            name: 'Angular',
            description: 'Template for Angular projects',
            sections: [
                {
                    title: 'Component Patterns',
                    content: () => `
### Component Structure
- Use standalone components
- Implement lifecycle hooks as needed
- Use signals for reactive state

### Common Patterns
- Services for business logic
- RxJS for async operations
- Dependency injection for dependencies
`
                }
            ]
        };
    }

    /**
     * Next.js template
     */
    private static getNextJsTemplate(): ContextTemplate {
        return {
            name: 'Next.js',
            description: 'Template for Next.js projects',
            sections: [
                {
                    title: 'Routing & Data Fetching',
                    content: () => `
### App Router
- Use \`app/\` directory for routes
- Server Components by default
- Client Components with 'use client'

### Data Fetching
- Server Components: Direct async/await
- Client Components: SWR or React Query
- API Routes: \`app/api/\` directory
`
                }
            ]
        };
    }

    /**
     * Express template
     */
    private static getExpressTemplate(): ContextTemplate {
        return {
            name: 'Express',
            description: 'Template for Express.js projects',
            sections: [
                {
                    title: 'API Patterns',
                    content: () => `
### Route Structure
- Group routes by resource
- Use middleware for auth/validation
- Error handling middleware at end

### Common Patterns
- RESTful API design
- Async/await for route handlers
- Centralized error handling
`
                }
            ]
        };
    }

    /**
     * Django template
     */
    private static getDjangoTemplate(): ContextTemplate {
        return {
            name: 'Django',
            description: 'Template for Django projects',
            sections: [
                {
                    title: 'Django Patterns',
                    content: () => `
### Project Structure
- Apps for logical grouping
- Models in \`models.py\`
- Views in \`views.py\`
- URLs in \`urls.py\`

### Common Patterns
- Class-based views for CRUD
- Django ORM for database
- Django REST Framework for APIs
`
                }
            ]
        };
    }

    /**
     * Flask template
     */
    private static getFlaskTemplate(): ContextTemplate {
        return {
            name: 'Flask',
            description: 'Template for Flask projects',
            sections: [
                {
                    title: 'Flask Patterns',
                    content: () => `
### Application Structure
- Blueprint for route organization
- Application factory pattern
- Extensions for features

### Common Patterns
- Route decorators for endpoints
- SQLAlchemy for database
- Flask-RESTful for APIs
`
                }
            ]
        };
    }

    /**
     * FastAPI template
     */
    private static getFastAPITemplate(): ContextTemplate {
        return {
            name: 'FastAPI',
            description: 'Template for FastAPI projects',
            sections: [
                {
                    title: 'FastAPI Patterns',
                    content: () => `
### API Structure
- Pydantic models for validation
- Async route handlers
- Dependency injection

### Common Patterns
- Type hints everywhere
- Automatic OpenAPI docs
- Background tasks for async work
`
                }
            ]
        };
    }

    /**
     * JavaScript/TypeScript template
     */
    private static getJavaScriptTemplate(): ContextTemplate {
        return {
            name: 'JavaScript/TypeScript',
            description: 'Generic JavaScript/TypeScript template',
            sections: [
                {
                    title: 'Code Patterns',
                    content: (ctx) => `
### Common Patterns
- Use async/await for promises
- Destructuring for cleaner code
- Arrow functions for callbacks
- Template literals for strings
${ctx.projectType.includes('TypeScript') ? '\n### TypeScript\n- Define interfaces for objects\n- Use type inference when possible\n- Avoid \`any\` type' : ''}
`
                }
            ]
        };
    }

    /**
     * Python template
     */
    private static getPythonTemplate(): ContextTemplate {
        return {
            name: 'Python',
            description: 'Generic Python template',
            sections: [
                {
                    title: 'Code Patterns',
                    content: () => `
### Common Patterns
- Use type hints for function signatures
- List comprehensions for transformations
- Context managers for resources
- Dataclasses for data structures

### Style
- Follow PEP 8 style guide
- Use descriptive variable names
- Docstrings for functions/classes
`
                }
            ]
        };
    }

    /**
     * Java template
     */
    private static getJavaTemplate(): ContextTemplate {
        return {
            name: 'Java',
            description: 'Generic Java template',
            sections: [
                {
                    title: 'Code Patterns',
                    content: () => `
### Common Patterns
- Use interfaces for abstraction
- Builder pattern for complex objects
- Streams for collections
- Optional for nullable values

### Style
- CamelCase for classes
- camelCase for methods/variables
- UPPER_CASE for constants
`
                }
            ]
        };
    }

    /**
     * Go template
     */
    private static getGoTemplate(): ContextTemplate {
        return {
            name: 'Go',
            description: 'Generic Go template',
            sections: [
                {
                    title: 'Code Patterns',
                    content: () => `
### Common Patterns
- Error handling with multiple returns
- Interfaces for abstraction
- Goroutines for concurrency
- Defer for cleanup

### Style
- MixedCaps for exported names
- Short variable names
- Early returns for errors
`
                }
            ]
        };
    }

    /**
     * Rust template
     */
    private static getRustTemplate(): ContextTemplate {
        return {
            name: 'Rust',
            description: 'Generic Rust template',
            sections: [
                {
                    title: 'Code Patterns',
                    content: () => `
### Common Patterns
- Result/Option for error handling
- Traits for shared behavior
- Match for pattern matching
- Ownership for memory safety

### Style
- snake_case for functions/variables
- CamelCase for types
- Use clippy for linting
`
                }
            ]
        };
    }

    /**
     * Generic template (fallback)
     */
    private static getGenericTemplate(): ContextTemplate {
        return {
            name: 'Generic',
            description: 'Generic project template',
            sections: [
                {
                    title: 'Code Patterns',
                    content: () => `
### Best Practices
- Write clear, readable code
- Use meaningful variable names
- Add comments for complex logic
- Follow project conventions
`
                }
            ]
        };
    }

    /**
     * Build context content from template
     */
    static buildFromTemplate(context: ProjectContext): string {
        const template = this.getTemplate(context.projectType, context.framework);

        let content = '';

        for (const section of template.sections) {
            // Check condition if exists
            if (section.condition && !section.condition(context)) {
                continue;
            }

            content += `## ${section.title}\n`;
            content += section.content(context);
            content += '\n\n';
        }

        return content;
    }
}
