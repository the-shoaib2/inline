/**
 * Context package exports
 */

// Export main context engine
export { ContextEngine } from './context-engine';
export type { CodeContext, CursorIntent, FunctionInfo, ImportInfo, TypeInfo, InterfaceInfo, SymbolInfo, ProjectPatterns, FIMTemplate } from './context-engine';
export { FIM_TEMPLATES } from './context-engine';

// Export context analysis
export { ContextAnalyzer } from './context-analyzer';
export { ContextOptimizer } from './context-optimizer';
export { ContextSelector } from './context-selector';
export { AdaptiveContextManager, ModelSize } from './adaptive-context-manager';

// Export .inline context system
export { ContextFileManager } from './context-file-manager';
export type { ProjectContext, ContextFileConfig } from './context-file-manager';
export { WorkspaceScanner } from './workspace-scanner';
export { ContextTemplates } from './context-templates';
export type { ContextTemplate, TemplateSection } from './context-templates';

// Export builders
export { ContextWindowBuilder } from './builders/context-window-builder';
export { RepoMapBuilder } from './builders/repo-map-builder';
export { ContextEnricher } from './builders/context-enricher';
export { SmartContextBuilder } from './builders/smart-context-builder';
export type { SmartContext, FileContext, ClassContext, FunctionContext, InterfaceContext, PrioritizedSmartContext } from './builders/smart-context-builder';

// Export analysis
export { FileTypeDetector } from './analysis/file-type-detector';
export type { FileType, CodeType, FileTypeResult } from './analysis/file-type-detector';
export { FileRelationshipMapper } from './analysis/file-relationship-mapper';
export type { FileRelationship, RelationshipType } from './analysis/file-relationship-mapper';
export { FeedbackLoop } from './analysis/feedback-loop';
export { CrossFileContextAnalyzer } from './analysis/cross-file-context-analyzer';
export type { CrossFileContext } from './analysis/cross-file-context-analyzer';
