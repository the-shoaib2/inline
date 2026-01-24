import * as vscode from 'vscode';

// New modular package imports
import { InlineCompletionProvider, InlineCodeActionProvider, InlineHoverProvider, AICommandsProvider } from '@inline/completion';
import { ModelManager, PerformanceTuner } from '@inline/intelligence';
import { CacheManager } from '@inline/storage';
import { StatusBarManager, WebviewProvider } from '@inline/ui';
import { NetworkDetector, NetworkConfig } from '@inline/shared';
import { ResourceManager, Logger, ConfigManager, ErrorHandler, TelemetryManager } from '@inline/shared';
import { LanguageConfigService, CompilationManager, BuildStateTracker, TriggerEngine, CompilationSuggestionProvider, DependencyChecker } from '@inline/language';
import { EventTrackingManager, createEventTrackingManager } from '@inline/events';
import { FEATURE_REGISTRY } from '@inline/core';

import { registerCommands } from '../commands/register';
import {
    DELAY_MODEL_WARMUP,
    DELAY_PERFORMANCE_TUNING,
    DELAY_NETWORK_MONITOR_START,
    INTERVAL_CACHE_UPDATE,
    TIMEOUT_CONTEXT_GENERATION
} from '../constants';

/**
 * VSCode extension entry point and lifecycle management.
 *
 * Coordinates all extension components:
 * - AI model management and inference
 * - Multi-tier caching system
 * - Context analysis and optimization
 * - UI components and status tracking
 * - Event tracking and telemetry
 */

// Global component instances for lifecycle management
let completionProvider: InlineCompletionProvider;
let modelManager: ModelManager;
let cacheManager: CacheManager;
let statusBarManager: StatusBarManager;
let networkDetector: NetworkDetector;
let resourceManager: ResourceManager;
let webviewProvider: WebviewProvider;
let logger: Logger;
let configManager: ConfigManager;
let errorHandler: ErrorHandler;
let telemetryManager: TelemetryManager;
let aiCommandsProvider: AICommandsProvider;
let eventTrackingManager: EventTrackingManager;
let compilationManager: CompilationManager;
let buildStateTracker: BuildStateTracker;
let triggerEngine: TriggerEngine;
let compilationSuggestionProvider: CompilationSuggestionProvider;
let dependencyChecker: DependencyChecker;

/**
 * Extension activation - initializes all components and services.
 *
 * Activation sequence:
 * 1. Network configuration
 * 2. Service initialization (logger, config, telemetry)
 * 3. Core components (cache, model, UI)
 * 4. Provider registration (completion, hover, actions)
 * 5. Event system integration
 * 6. Feature initialization
 */
export async function activate(context: vscode.ExtensionContext) {
    try {
        // Suppress known non-critical warnings
        const originalEmitWarning = process.emitWarning;
        process.emitWarning = (warning: string | Error, ...args: any[]) => {
            const warningMessage = typeof warning === 'string' ? warning : warning.message;

            // Suppress SQLite experimental warnings (expected in Node 22)
            if (warningMessage && warningMessage.includes('SQLite is an experimental feature')) {
                return;
            }

            // Call original emitWarning for other warnings
            return originalEmitWarning.call(process, warning, ...args);
        };

        // Initialize error handler first to catch any startup errors
        errorHandler = ErrorHandler.getInstance();

        // Configure network settings first for offline detection
        NetworkConfig.configure();

        // Initialize language service for context analysis
        LanguageConfigService.getInstance().initialize(context);

        // Initialize Tree-sitter for accurate AST parsing
        const { TreeSitterService } = await import('@inline/language');
        const treeSitterService = TreeSitterService.getInstance();
        try {
            await treeSitterService.initialize(context);
        } catch (error) {
            // logger not initialized yet, use console
            console.warn('Tree-sitter initialization failed, falling back to regex', error);
        }

        // Initialize navigation features (Go to Definition, Find References, Rename Symbol)
        const { initializeNavigationFeatures } = await import('../features/navigation-init');

        // Initialize core services
        logger = new Logger('Inline');
        logger.info('Activating Inline extension...');

        try {
            await initializeNavigationFeatures(context, treeSitterService);
            logger.info('Navigation features initialized');
        } catch (error) {
            logger.warn('Navigation features initialization failed', error as Error);
        }

        telemetryManager = new TelemetryManager();
        telemetryManager.trackEvent('extension_activated');

        configManager = new ConfigManager();
        logger.info('Configuration loaded', configManager.getAll());

        // Performance tuning deferred to avoid blocking startup
        setTimeout(() => {
            PerformanceTuner.tune().catch(err => logger?.error('Performance tuning failed', err));
        }, DELAY_PERFORMANCE_TUNING);

        // Initialize core components
        cacheManager = new CacheManager(context);
        modelManager = new ModelManager(context);
        statusBarManager = new StatusBarManager();
        networkDetector = new NetworkDetector();

        // Lazy-initialize resource manager until needed
        resourceManager = new ResourceManager();
        resourceManager.stopMonitoring();

        // Initialize completion provider with all dependencies
        completionProvider = new InlineCompletionProvider(
            modelManager,
            networkDetector,
            resourceManager,
            cacheManager
        );

        // Initialize webview for model management (pass completion provider for statistics)
        webviewProvider = new WebviewProvider(
            context.extensionUri,
            modelManager,
            completionProvider
        );
        context.subscriptions.push(
            vscode.window.registerWebviewViewProvider(
                WebviewProvider.viewType,
                webviewProvider
            )
        );

        // Development mode feature enablement
        if (context.extensionMode === vscode.ExtensionMode.Development) {
            logger.info('Development Mode detected: All features enabled for testing');
        }

        // Register language providers
        const provider = vscode.languages.registerInlineCompletionItemProvider(
            { pattern: '**' },
            completionProvider
        );
        context.subscriptions.push(provider);

        // Register acceptance tracking command
        context.subscriptions.push(
            vscode.commands.registerCommand('inline.suggestionAccepted', (suggestionId: string) => {
                completionProvider.handleSuggestionAccepted(suggestionId);
            })
        );

        // Code action provider for AI suggestions
        await new InlineCodeActionProvider(modelManager);


        // Hover provider for enhanced documentation
        const hoverProvider = new InlineHoverProvider();
        context.subscriptions.push(
            vscode.languages.registerHoverProvider(
                { pattern: '**' },
                hoverProvider
            )
        );

        // AI commands provider for advanced features
        aiCommandsProvider = new AICommandsProvider(modelManager, completionProvider.getContextEngine());
        aiCommandsProvider.registerCommands(context);

        // Initialize event tracking system for context awareness
        eventTrackingManager = createEventTrackingManager(context, completionProvider.getContextEngine());
        eventTrackingManager.start();

        // Wire event system to context engine for real-time updates
        const stateManager = eventTrackingManager.getStateManager();
        const contextWindowBuilder = eventTrackingManager.getContextWindowBuilder();
        completionProvider.getContextEngine().setStateManager(stateManager);
        completionProvider.getContextEngine().setContextWindowBuilder(contextWindowBuilder);

        logger.info('Event tracking system integrated with completion provider');
        completionProvider.setAIContextTracker(eventTrackingManager.getAIContextTracker());

        // Initialize .inline context system for project-specific context
        const { ContextFileManager, WorkspaceScanner } = await import('@inline/context');
        const { ContextCommands } = await import('../commands/context-commands');

        const contextFileManager = new ContextFileManager();
        const workspaceScanner = new WorkspaceScanner();
        const contextCommands = new ContextCommands(contextFileManager, workspaceScanner);

        // Register context commands immediately
        contextCommands.registerCommands(context);
        logger.info('.inline context commands registered');

        // Auto-generate context on activation (if enabled)
        const contextConfig = vscode.workspace.getConfiguration('inline.context');
        const autoGenerate = contextConfig.get<boolean>('autoGenerate', true);

        if (autoGenerate && vscode.workspace.workspaceFolders) {
            // OPTIMIZATION: Create folders immediately (no delay)
            const folderCreationPromises = (vscode.workspace.workspaceFolders || []).map(workspace =>
                contextFileManager.initializeContextFolder(workspace.uri)
            );

            // Create all folders in parallel immediately
            Promise.all(folderCreationPromises).then(() => {
                logger.info('.inline folders created');
            }).catch(err => {
                logger.warn('Failed to create some .inline folders:', err);
            });

            // OPTIMIZATION: Minimal delay for context generation (100ms instead of 500ms)
            setTimeout(() => {
                // Process all workspaces in parallel for maximum speed
                const initPromises = (vscode.workspace.workspaceFolders || []).map(async (workspace) => {
                    try {
                        logger.info(`Generating context for: ${workspace.name}`);

                        // Scan and generate context in parallel
                        const projectContext = await workspaceScanner.scanWorkspace(workspace.uri);
                        await contextFileManager.generateContextFile(workspace.uri, projectContext);

                        // Watch for changes
                        contextFileManager.watchContextFiles(workspace.uri);

                        logger.info(`✓ Context ready for ${workspace.name}`);

                        // Real-time update on file save
                        const watcher = vscode.workspace.onDidSaveTextDocument((doc) => {
                            if (vscode.workspace.getWorkspaceFolder(doc.uri) === workspace) {
                                // Debounce the update
                                if ((workspace as any)._contextUpdateTimeout) {
                                    clearTimeout((workspace as any)._contextUpdateTimeout);
                                }
                                (workspace as any)._contextUpdateTimeout = setTimeout(async () => {
                                    logger.info(`File saved: ${doc.fileName} - Updating context...`);
                                    const updatedContext = await workspaceScanner.scanWorkspace(workspace.uri);
                                    await contextFileManager.generateContextFile(workspace.uri, updatedContext);
                                }, 2000); // 2s debounce
                            }
                        });
                        context.subscriptions.push(watcher);
                    } catch (error) {
                        logger.warn(`Failed to generate context for ${workspace.name}:`, error as Error);
                    }
                });

                // Wait for all workspaces to complete
                Promise.all(initPromises).then(() => {
                    logger.info('✓ All contexts initialized');
                }).catch(err => {
                    logger.warn('Some contexts failed to initialize:', err);
                });
            }, TIMEOUT_CONTEXT_GENERATION);
        }

        // Cleanup context file manager on deactivation
        context.subscriptions.push({
            dispose: () => contextFileManager.dispose()
        });

        // Initialize compilation features for build integration
        compilationManager = new CompilationManager();
        context.subscriptions.push(compilationManager);

        buildStateTracker = new BuildStateTracker();
        context.subscriptions.push(buildStateTracker);

        triggerEngine = new TriggerEngine(
            compilationManager,
            buildStateTracker,
            eventTrackingManager.getEventBus()
        );
        context.subscriptions.push(triggerEngine);

        compilationSuggestionProvider = new CompilationSuggestionProvider(compilationManager, buildStateTracker);
        context.subscriptions.push(compilationSuggestionProvider);

        // Register compilation code actions
        context.subscriptions.push(
            vscode.languages.registerCodeActionsProvider(
                { pattern: '**' },
                compilationSuggestionProvider,
                { providedCodeActionKinds: [vscode.CodeActionKind.QuickFix] }
            )
        );

        // Manual build trigger command
        context.subscriptions.push(
            vscode.commands.registerCommand('inline.triggerBuild', () => {
                compilationManager.compile({ force: true });
            })
        );

        dependencyChecker = new DependencyChecker();
        context.subscriptions.push(dependencyChecker);

        // Initialize feature tracking for analytics
        logger.info('Registered Features:', FEATURE_REGISTRY.map(f => f.name).join(', '));
        logger.info('Feature tracker initialized with registry');

        // Register all extension commands
        registerCommands(
            context,
            modelManager,
            networkDetector,
            statusBarManager,
            completionProvider,
            telemetryManager,
            logger,
            errorHandler,
            eventTrackingManager
        );

        // Initialize UI components
        statusBarManager.initialize();

        // Update status bar with current model information
        const currentModel = modelManager.getCurrentModel();
        if (currentModel) {
            statusBarManager.setModel(currentModel.name);
        }

        // Model warmup for faster first inference
        if (configManager.get('modelWarmup') !== false) {
            setTimeout(async () => {
                const model = modelManager.getCurrentModel();
                if (model && model.path) {
                    try {
                        logger.info(`Warming up model: ${model.name}`);
                        const engine = modelManager.getInferenceEngine();
                        // Load model to memory for faster responses
                        await engine.loadModel(model.path);
                        logger.info('Model warmup complete');
                    } catch (error) {
                        logger.error(`Model warmup failed: ${error}`);
                    }
                }
            }, DELAY_MODEL_WARMUP);
        }

        // Start network monitoring asynchronously
        if (!configManager.autoOffline) {
            setTimeout(() => {
                networkDetector.startMonitoring((isOffline) => {
                    statusBarManager.updateStatus(isOffline);
                    if (isOffline) {
                        vscode.window.showInformationMessage('Inline: Offline mode activated');
                        telemetryManager.trackEvent('offline_mode_activated');
                    }
                });
            }, DELAY_NETWORK_MONITOR_START);
        } else {
            // Start in offline mode immediately if configured
            statusBarManager.updateStatus(true);
            logger.info('Starting in offline mode');
        }

        // Set context for UI visibility
        vscode.commands.executeCommand('setContext', 'inline.enabled', true);

        // Periodic cache size updates for status bar
        const cacheInterval = setInterval(() => {
            const cacheSize = completionProvider.getCacheSize();
            const sizeMB = (cacheSize * 0.001).toFixed(1);
            statusBarManager.setCacheSize(`${sizeMB}MB`);
        }, INTERVAL_CACHE_UPDATE);

        context.subscriptions.push({
            dispose: () => clearInterval(cacheInterval)
        });

        logger.info('Inline extension activated successfully');

        // Suppress successful startup message in development mode
        if (context.extensionMode !== vscode.ExtensionMode.Development) {
            vscode.window.showInformationMessage('Inline is ready!');
        }

        return {
            completionProvider,
            modelManager,
            cacheManager,
            statusBarManager,
            networkDetector,
            resourceManager,
            webviewProvider,
            eventTrackingManager
        };

    } catch (error) {
        const err = error as Error;
        if (errorHandler) {
            errorHandler.handleError(err, 'Extension Activation', true);
        } else {
            console.error('Failed to activate extension (ErrorHandler not initialized):', err);
        }

        if (logger) {
            logger.error('Failed to activate extension', err);
        } else {
            console.error('Failed to activate extension (Logger not initialized):', err);
        }

        // Only track telemetry if initialized
        if (telemetryManager) {
            telemetryManager.trackError(err, 'activation');
        }

        throw error;
    }
}

/**
 * Extension deactivation - cleanup resources and dispose components.
 *
 * Cleanup sequence:
 * 1. Stop network monitoring
 * 2. Cleanup model manager
 * 3. Dispose UI components
 * 4. Dispose event tracking
 * 5. Dispose logger last
 */
export async function deactivate(): Promise<void> {
    try {
        logger?.info('Deactivating Inline extension...');

        // Stop monitoring first to prevent new events
        if (networkDetector) {
            try {
                networkDetector.stopMonitoring();
            } catch (error) {
                logger?.warn('Error stopping network detector');
            }
        }

        // Cleanup model resources
        if (modelManager) {
            try {
                await modelManager.cleanup();
            } catch (error) {
                logger?.warn('Error cleaning up model manager');
            }
        }

        // Dispose UI components
        if (statusBarManager) {
            try {
                statusBarManager.dispose();
            } catch (error) {
                logger?.warn('Error disposing status bar');
            }
        }

        // Dispose event tracking system
        if (eventTrackingManager) {
            try {
                eventTrackingManager.dispose();
            } catch (error) {
                logger?.warn('Error disposing event tracking manager');
            }
        }

        // Dispose logger last to capture all cleanup logs
        if (logger) {
            try {
                logger.dispose();
            } catch (error) {
                // Silently ignore logger disposal errors
            }
        }

        // Track deactivation event (ignore errors during cleanup)
        try {
            telemetryManager?.trackEvent('extension_deactivated');
        } catch (error) {
            // Ignore telemetry errors during deactivation
        }

        logger?.info('Inline extension deactivated');
    } catch (error) {
        // Silently handle deactivation errors
    }
}
