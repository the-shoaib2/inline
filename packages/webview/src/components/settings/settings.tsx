import React, { useState, useEffect } from 'react';
import { vscode } from '../../vscode-utils';
import type { Settings as SettingsType } from '../../types';

interface SettingsProps {
    settings: SettingsType;
}

export const Settings: React.FC<SettingsProps> = ({ settings: initialSettings }) => {
    const [settings, setSettings] = useState<SettingsType>(initialSettings);
    const [testStatus, setTestStatus] = useState<'idle' | 'testing' | 'success' | 'error'>('idle');
    const [testResult, setTestResult] = useState<string>('');
    const [streamingText, setStreamingText] = useState<string>(''); // For real-time streaming

    useEffect(() => {
        setSettings(initialSettings);
    }, [initialSettings]);

    useEffect(() => {
        // Listen for test results and streaming updates
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        vscode.onMessage((message: any) => {
            if (message.command === 'testModelResult') {
                if (message.success) {
                    setTestStatus('success');
                    setTestResult(message.result);
                    setStreamingText(''); // Clear streaming on completion
                } else {
                    setTestStatus('error');
                    setTestResult(message.error || 'Test failed');
                    setStreamingText('');
                }
                // Reset after 5 seconds
                setTimeout(() => {
                    setTestStatus('idle');
                    setTestResult('');
                }, 5000);
            } else if (message.command === 'testModelStreaming') {
                // Real-time streaming update
                setStreamingText(prev => prev + message.token);
            }
        });
        return () => { }; // Cleanup if needed
    }, []);

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const handleChange = (key: keyof SettingsType, value: any) => {
        const newSettings = { ...settings, [key]: value };
        setSettings(newSettings);
        vscode.postMessage('updateSetting', { setting: key, value });
    };

    const handleTestModel = () => {
        setTestStatus('testing');
        setTestResult('');
        setStreamingText(''); // Clear previous streaming
        vscode.postMessage('testModel');
    };

    return (
        <div className="settings-container">
            <h3>Settings</h3>

            <div className="setting-item">
                <label htmlFor="temperature">
                    Temperature
                    <span className="setting-description">Controls randomness (0 = deterministic, 1 = creative)</span>
                </label>
                <div className="setting-control">
                    <input
                        type="range"
                        id="temperature"
                        min="0"
                        max="1"
                        step="0.1"
                        value={settings.temperature || 0.7}
                        onChange={(e) => handleChange('temperature', parseFloat(e.target.value))}
                    />
                    <span className="setting-value">{(settings.temperature || 0.7).toFixed(1)}</span>
                </div>
            </div>

            <div className="setting-item">
                <label htmlFor="maxTokens">
                    Max Tokens
                    <span className="setting-description">Maximum length of generated code</span>
                </label>
                <input
                    type="number"
                    id="maxTokens"
                    min="50"
                    max="2000"
                    value={settings.maxTokens || 500}
                    onChange={(e) => handleChange('maxTokens', parseInt(e.target.value))}
                />
            </div>

            <div className="setting-item">
                <label htmlFor="cacheSize">
                    Cache Size
                    <span className="setting-description">Number of completions to cache</span>
                </label>
                <input
                    type="number"
                    id="cacheSize"
                    min="10"
                    max="1000"
                    value={settings.cacheSize || 100}
                    onChange={(e) => handleChange('cacheSize', parseInt(e.target.value))}
                />
            </div>

            <div className="setting-item">
                <label className="checkbox-label">
                    <input
                        type="checkbox"
                        checked={settings.autoOffline || false}
                        onChange={(e) => handleChange('autoOffline', e.target.checked)}
                    />
                    <span>Auto Offline Mode</span>
                    <span className="setting-description">Automatically start in offline mode</span>
                </label>
            </div>

            <div className="setting-item">
                <label className="checkbox-label">
                    <input
                        type="checkbox"
                        checked={settings.resourceMonitoring !== false}
                        onChange={(e) => handleChange('resourceMonitoring', e.target.checked)}
                    />
                    <span>Resource Monitoring</span>
                    <span className="setting-description">Monitor CPU/memory usage</span>
                </label>
            </div>

            <div className="setting-item">
                <label className="checkbox-label">
                    <input
                        type="checkbox"
                        checked={settings.modelWarmup !== false}
                        onChange={(e) => handleChange('modelWarmup', e.target.checked)}
                    />
                    <span>Model Warmup</span>
                    <span className="setting-description">Preload model on startup for faster first completion</span>
                </label>
            </div>

            {/* Test Model Section - Moved to Bottom */}
            <div className="setting-item" style={{ borderTop: '2px solid var(--vscode-settings-headerBorder)', paddingTop: '16px', marginTop: '24px' }}>
                <label>
                    <strong>🧪 Test Model</strong>
                    <span className="setting-description">Send a sample prompt to verify your model is working correctly</span>
                </label>
                <div style={{ marginTop: '12px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    <button
                        onClick={handleTestModel}
                        disabled={testStatus === 'testing'}
                        style={{
                            padding: '10px 20px',
                            backgroundColor: testStatus === 'success' ? 'var(--vscode-testing-iconPassed)' :
                                testStatus === 'error' ? 'var(--vscode-testing-iconFailed)' :
                                    'var(--vscode-button-background)',
                            color: 'var(--vscode-button-foreground)',
                            border: 'none',
                            borderRadius: '4px',
                            cursor: testStatus === 'testing' ? 'wait' : 'pointer',
                            opacity: testStatus === 'testing' ? 0.7 : 1,
                            fontSize: '14px',
                            fontWeight: 'bold',
                            transition: 'all 0.2s'
                        }}
                    >
                        {testStatus === 'idle' && '🧪 Test Model'}
                        {testStatus === 'testing' && '⏳ Testing...'}
                        {testStatus === 'success' && '✅ Test Passed!'}
                        {testStatus === 'error' && '❌ Test Failed'}
                    </button>

                    {/* Real-time Streaming Display */}
                    {testStatus === 'testing' && streamingText && (
                        <div style={{
                            padding: '12px',
                            backgroundColor: 'rgba(100, 100, 255, 0.1)',
                            border: '1px solid var(--vscode-focusBorder)',
                            borderRadius: '4px',
                            fontSize: '13px',
                            fontFamily: 'var(--vscode-editor-font-family)',
                            whiteSpace: 'pre-wrap',
                            minHeight: '60px',
                            maxHeight: '200px',
                            overflow: 'auto',
                            animation: 'pulse 1.5s ease-in-out infinite'
                        }}>
                            <div style={{ color: 'var(--vscode-descriptionForeground)', marginBottom: '4px', fontSize: '11px' }}>
                                ⚡ Streaming response...
                            </div>
                            {streamingText}
                            <span style={{ animation: 'blink 1s step-end infinite' }}>▊</span>
                        </div>
                    )}

                    {/* Final Result Display */}
                    {testResult && (
                        <div style={{
                            padding: '12px',
                            backgroundColor: testStatus === 'success' ? 'rgba(0, 255, 0, 0.1)' : 'rgba(255, 0, 0, 0.1)',
                            border: `2px solid ${testStatus === 'success' ? 'var(--vscode-testing-iconPassed)' : 'var(--vscode-testing-iconFailed)'}`,
                            borderRadius: '4px',
                            fontSize: '12px',
                            fontFamily: 'var(--vscode-editor-font-family)',
                            whiteSpace: 'pre-wrap',
                            maxHeight: '250px',
                            overflow: 'auto'
                        }}>
                            {testResult}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};
