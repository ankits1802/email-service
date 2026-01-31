'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/authStore';
import { aiConfigAPI } from '@/lib/api';
import { 
  ArrowLeft, Bot, Zap, MessageSquare, Settings, Save, 
  Loader2, Eye, EyeOff, FileText, Reply, Bell, Sliders, Info, X, Play, CheckCircle, XCircle
} from 'lucide-react';
import toast from 'react-hot-toast';
import MarkdownRenderer from '@/components/MarkdownRenderer';

export default function AIConfigPage() {
  const router = useRouter();
  const { isAuthenticated, hasHydrated, user } = useAuthStore();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [showApiKey, setShowApiKey] = useState(false);
  const [testContent, setTestContent] = useState('Hi team,\n\nJust wanted to remind everyone about the quarterly review meeting tomorrow at 2 PM.\nPlease bring your project updates.\n\nBest,\nJohn');
  const [testResult, setTestResult] = useState<{ success: boolean; summary?: string; error?: string } | null>(null);
  const [previewTemplate, setPreviewTemplate] = useState<string | null>(null);
  const [previewContent, setPreviewContent] = useState('');
  const [showTemplateVariables, setShowTemplateVariables] = useState(false);
  
  const [models, setModels] = useState<any>({ 
    openai: [
      { id: 'gpt-4o', name: 'GPT-4o (Latest)' },
      { id: 'gpt-4o-mini', name: 'GPT-4o Mini' },
      { id: 'gpt-4-turbo-preview', name: 'GPT-4 Turbo' },
      { id: 'gpt-4', name: 'GPT-4' },
      { id: 'gpt-3.5-turbo', name: 'GPT-3.5 Turbo' },
      { id: 'o1-preview', name: 'o1 Preview (Reasoning)' },
      { id: 'o1-mini', name: 'o1 Mini (Reasoning)' }
    ], 
    anthropic: [
      { id: 'claude-sonnet-4-20250514', name: 'Claude Sonnet 4' },
      { id: 'claude-3-5-sonnet-20241022', name: 'Claude 3.5 Sonnet' },
      { id: 'claude-3-opus-20240229', name: 'Claude 3 Opus' },
      { id: 'claude-3-sonnet-20240229', name: 'Claude 3 Sonnet' },
      { id: 'claude-3-5-haiku-20241022', name: 'Claude 3.5 Haiku' },
      { id: 'claude-3-haiku-20240307', name: 'Claude 3 Haiku' }
    ], 
    gemini: [
      { id: 'gemini-2.5-pro-preview-06-05', name: 'Gemini 2.5 Pro Preview' },
      { id: 'gemini-2.5-flash-preview-05-20', name: 'Gemini 2.5 Flash Preview' },
      { id: 'gemini-2.0-flash', name: 'Gemini 2.0 Flash' },
      { id: 'gemini-1.5-pro', name: 'Gemini 1.5 Pro' },
      { id: 'gemini-1.5-flash', name: 'Gemini 1.5 Flash' },
      { id: 'gemini-pro', name: 'Gemini Pro' }
    ],
    xai: [
      { id: 'grok-3', name: 'Grok 3' },
      { id: 'grok-3-mini', name: 'Grok 3 Mini' },
      { id: 'grok-2', name: 'Grok 2' },
      { id: 'grok-beta', name: 'Grok Beta' }
    ],
    deepseek: [
      { id: 'deepseek-chat', name: 'DeepSeek Chat' },
      { id: 'deepseek-coder', name: 'DeepSeek Coder' },
      { id: 'deepseek-reasoner', name: 'DeepSeek Reasoner (R1)' }
    ],
    zai: [
      { id: 'z-3', name: 'Z.ai Model 3' },
      { id: 'z-2', name: 'Z.ai Model 2' },
      { id: 'z-1', name: 'Z.ai Model 1' }
    ]
  });
  
  const [config, setConfig] = useState({
    provider: 'openai',
    model: 'gpt-4-turbo-preview',
    openaiApiKey: '',
    anthropicApiKey: '',
    geminiApiKey: '',
    xaiApiKey: '',
    deepseekApiKey: '',
    zaiApiKey: '',
    useDefaultKey: true,
    systemPrompt: 'You are a helpful email assistant that creates concise, professional summaries and draft responses.',
    userMessageTemplate: 'Summarize this email concisely:\n\nFrom: {sender}\nSubject: {subject}\n\nContent:\n{email_content}',
    temperature: 0.7,
    maxTokens: 500,
    topP: 1.0,
    frequencyPenalty: 0.0,
    presencePenalty: 0.0,
    stopSequences: '',
    summaryTemplate: 'Subject: {subject}\nFrom: {sender}\n\nSummary:\n{ai_summary}\n\nKey Points:\n{key_points}',
    replyTemplate: 'Hi {sender_name},\n\nThank you for your email regarding "{subject}".\n\n{ai_response}\n\nBest regards,\n{user_name}',
    notificationTemplate: '📧 New Email from {sender}\n\nSubject: {subject}\n\n{ai_summary}',
    summaryLength: 'medium' as 'short' | 'medium' | 'long',
  });

  useEffect(() => {
    if (!hasHydrated) return;
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }
    loadConfig();
  }, [isAuthenticated, hasHydrated, router]);

  const loadConfig = async () => {
    try {
      const response = await aiConfigAPI.get();
      if (response.data) {
        setConfig(prev => ({
          ...prev,
          provider: response.data.provider || prev.provider,
          model: response.data.model || prev.model,
          useDefaultKey: response.data.useDefaultKey ?? prev.useDefaultKey,
          systemPrompt: response.data.systemPrompt || prev.systemPrompt,
          userMessageTemplate: response.data.userMessageTemplate || prev.userMessageTemplate,
          // Ensure numeric values are properly parsed
          temperature: typeof response.data.temperature === 'number' ? response.data.temperature : parseFloat(response.data.temperature) || prev.temperature,
          maxTokens: typeof response.data.maxTokens === 'number' ? response.data.maxTokens : parseInt(response.data.maxTokens) || prev.maxTokens,
          topP: typeof response.data.topP === 'number' ? response.data.topP : parseFloat(response.data.topP) || prev.topP,
          frequencyPenalty: typeof response.data.frequencyPenalty === 'number' ? response.data.frequencyPenalty : parseFloat(response.data.frequencyPenalty) || prev.frequencyPenalty,
          presencePenalty: typeof response.data.presencePenalty === 'number' ? response.data.presencePenalty : parseFloat(response.data.presencePenalty) || prev.presencePenalty,
          stopSequences: response.data.stopSequences || prev.stopSequences,
          summaryTemplate: response.data.summaryTemplate || prev.summaryTemplate,
          replyTemplate: response.data.replyTemplate || prev.replyTemplate,
          notificationTemplate: response.data.notificationTemplate || prev.notificationTemplate,
          summaryLength: response.data.summaryLength || prev.summaryLength,
          // Keep local API key values if masked (user hasn't changed them)
          openaiApiKey: response.data.openaiApiKey === '***hidden***' ? '***hidden***' : (response.data.openaiApiKey || ''),
          anthropicApiKey: response.data.anthropicApiKey === '***hidden***' ? '***hidden***' : (response.data.anthropicApiKey || ''),
          geminiApiKey: response.data.geminiApiKey === '***hidden***' ? '***hidden***' : (response.data.geminiApiKey || ''),
          xaiApiKey: response.data.xaiApiKey === '***hidden***' ? '***hidden***' : (response.data.xaiApiKey || ''),
          deepseekApiKey: response.data.deepseekApiKey === '***hidden***' ? '***hidden***' : (response.data.deepseekApiKey || ''),
          zaiApiKey: response.data.zaiApiKey === '***hidden***' ? '***hidden***' : (response.data.zaiApiKey || ''),
        }));
      }
    } catch (error) {
      console.error('Failed to load config:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      // Only send API keys if they've been changed (not the hidden placeholder)
      const payload: any = {
        provider: config.provider,
        model: config.model,
        useDefaultKey: config.useDefaultKey,
        systemPrompt: config.systemPrompt,
        userMessageTemplate: config.userMessageTemplate,
        temperature: config.temperature,
        maxTokens: config.maxTokens,
        topP: config.topP,
        frequencyPenalty: config.frequencyPenalty,
        presencePenalty: config.presencePenalty,
        stopSequences: config.stopSequences,
        summaryTemplate: config.summaryTemplate,
        replyTemplate: config.replyTemplate,
        notificationTemplate: config.notificationTemplate,
        summaryLength: config.summaryLength,
      };
      
      // Only include API keys if they've been changed
      if (config.openaiApiKey && config.openaiApiKey !== '***hidden***') {
        payload.openaiApiKey = config.openaiApiKey;
      }
      if (config.anthropicApiKey && config.anthropicApiKey !== '***hidden***') {
        payload.anthropicApiKey = config.anthropicApiKey;
      }
      if (config.geminiApiKey && config.geminiApiKey !== '***hidden***') {
        payload.geminiApiKey = config.geminiApiKey;
      }
      if (config.xaiApiKey && config.xaiApiKey !== '***hidden***') {
        payload.xaiApiKey = config.xaiApiKey;
      }
      if (config.deepseekApiKey && config.deepseekApiKey !== '***hidden***') {
        payload.deepseekApiKey = config.deepseekApiKey;
      }
      if (config.zaiApiKey && config.zaiApiKey !== '***hidden***') {
        payload.zaiApiKey = config.zaiApiKey;
      }
      
      await aiConfigAPI.update(payload);
      toast.success('AI configuration saved successfully!');
    } catch (error: any) {
      console.error('Failed to save config:', error);
      toast.error(error.response?.data?.error || 'Failed to save configuration');
    } finally {
      setSaving(false);
    }
  };

  const handlePreview = (templateType: string) => {
    const userName = user?.name || user?.email?.split('@')[0] || 'User';
    const sampleData = {
      sender: 'john.doe@example.com',
      sender_name: 'John Doe',
      subject: 'Quarterly Report Review',
      email_content: 'Please review the attached quarterly report and provide your feedback by Friday.',
      ai_summary: 'Request to review quarterly report with feedback deadline on Friday.',
      ai_response: 'I have reviewed the quarterly report and will provide my detailed feedback by the requested deadline.',
      key_points: '• Review quarterly report\n• Provide feedback\n• Deadline: Friday',
      user_name: userName,
    };

    let template = '';
    switch (templateType) {
      case 'summary':
        template = config.summaryTemplate;
        break;
      case 'reply':
        template = config.replyTemplate;
        break;
      case 'notification':
        template = config.notificationTemplate;
        break;
    }

    let preview = template;
    Object.entries(sampleData).forEach(([key, value]) => {
      preview = preview.replace(new RegExp(`\\{${key}\\}`, 'g'), value);
    });

    setPreviewTemplate(templateType);
    setPreviewContent(preview);
  };

  const handleTestAI = async () => {
    if (!testContent.trim()) {
      toast.error('Please enter some email content to test');
      return;
    }
    
    setTesting(true);
    setTestResult(null);
    try {
      const response = await aiConfigAPI.test(testContent);
      setTestResult({
        success: true,
        summary: response.data.summary,
      });
      toast.success(`AI test successful with ${response.data.provider}/${response.data.model}`);
    } catch (error: any) {
      console.error('AI test failed:', error);
      const errorMessage = error.response?.data?.error || 'AI test failed. Check your configuration.';
      setTestResult({
        success: false,
        error: errorMessage,
      });
      toast.error(errorMessage);
    } finally {
      setTesting(false);
    }
  };

  if (loading || !hasHydrated) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <Loader2 className="w-10 h-10 animate-spin text-cyan-500" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 text-white selection:bg-purple-500/30">
      <header className="fixed w-full z-40 bg-slate-900/50 backdrop-blur-lg border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <button
              onClick={() => router.push('/dashboard')}
              className="flex items-center space-x-2 text-gray-400 hover:text-white transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
              <span>Back</span>
            </button>
            <div className="flex items-center space-x-3">
               <div className="p-2 bg-gradient-to-r from-cyan-500 to-purple-500 rounded-lg">
                 <Bot className="w-5 h-5 text-white" />
               </div>
               <h1 className="text-xl font-bold">AI Configuration</h1>
            </div>
            <button
              onClick={handleSave}
              disabled={saving}
              className="glass-button-primary flex items-center space-x-2"
            >
              {saving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              <span>{saving ? 'Saving...' : 'Save'}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-28 pb-12">
        {/* Provider & Model Section */}
        <div className="glass-panel mb-8">
          <div className="flex items-center space-x-3 mb-6">
            <Zap className="w-6 h-6 text-yellow-500" />
            <h2 className="text-xl font-bold">Provider & Model</h2>
          </div>
          
          <div className="space-y-6">
            <div>
              <label className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4 block">Select Provider</label>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                {[
                  { id: 'openai', name: 'OpenAI', logo: '/OpenAI_Logo.svg' },
                  { id: 'anthropic', name: 'Anthropic', logo: '/Anthropic_logo.svg' },
                  { id: 'gemini', name: 'Gemini', logo: '/Google_Gemini_logo_2025.svg' },
                  { id: 'xai', name: 'xAI (Grok)', logo: '/XAI_Logo.svg' },
                  { id: 'deepseek', name: 'DeepSeek', logo: '/DeepSeek_logo.svg' },
                  { id: 'zai', name: 'Z.ai', logo: '/Z.ai_(company_logo).svg' }
                ].map((provider) => (
                  <button
                    key={provider.id}
                    onClick={() => setConfig({ ...config, provider: provider.id, model: models[provider.id]?.[0]?.id || '' })}
                    className={`p-5 rounded-xl border transition-all duration-200 flex flex-col items-center justify-center space-y-3 relative overflow-hidden group min-h-[120px] ${
                      config.provider === provider.id
                        ? 'bg-gradient-to-br from-cyan-500/20 to-purple-500/20 border-cyan-500/50 text-white shadow-lg shadow-cyan-500/10'
                        : 'bg-white/5 border-white/10 text-gray-400 hover:bg-white/10 hover:border-white/20 hover:text-white'
                    }`}
                  >
                    <div className={`absolute inset-0 bg-gradient-to-br from-cyan-400/10 to-purple-500/10 opacity-0 group-hover:opacity-100 transition-opacity ${config.provider === provider.id ? 'opacity-100' : ''}`}></div>
                    <div className="w-[52px] h-[52px] flex items-center justify-center relative z-10">
                      {provider.id === 'zai' ? (
                        <div className="w-full h-full rounded-full bg-white flex items-center justify-center p-1">
                          <img 
                            src={provider.logo} 
                            alt={provider.name}
                            className="w-full h-full object-contain"
                          />
                        </div>
                      ) : (
                        <img 
                          src={provider.logo} 
                          alt={provider.name}
                          className={`w-full h-full object-contain ${config.provider !== provider.id ? 'opacity-70 group-hover:opacity-100 filter brightness-0 invert' : 'filter brightness-0 invert'} transition-all`}
                        />
                      )}
                    </div>
                    <span className="font-semibold relative z-10 text-sm">{provider.name}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div>
                <label className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-2 block">Model</label>
                <select
                  className="glass-select"
                  value={config.model}
                  onChange={(e) => setConfig({ ...config, model: e.target.value })}
                >
                  {models[config.provider]?.map((model: any) => (
                    <option key={model.id} value={model.id}>
                      {model.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-2 block">API Configuration</label>
                <div className="space-y-3">
                  <label className="flex items-center space-x-3 p-3 bg-white/5 rounded-xl border border-white/10 cursor-pointer hover:bg-white/10 transition-colors">
                    <input
                      type="checkbox"
                      checked={config.useDefaultKey}
                      onChange={(e) => setConfig({ ...config, useDefaultKey: e.target.checked })}
                      className="glass-checkbox"
                    />
                    <div className="flex-1">
                      <span className="text-gray-300 block">Use system default key</span>
                      <span className="text-xs text-gray-500">Managed by Admin - {config.provider.toUpperCase()}</span>
                    </div>
                  </label>
                  
                  {!config.useDefaultKey && (
                    <div className="relative">
                      {(() => {
                        const keyMap: Record<string, string> = {
                          openai: config.openaiApiKey,
                          anthropic: config.anthropicApiKey,
                          gemini: config.geminiApiKey,
                          xai: config.xaiApiKey,
                          deepseek: config.deepseekApiKey,
                          zai: config.zaiApiKey,
                        };
                        const key = keyMap[config.provider] || '';
                        const isConfigured = key === '***hidden***';
                        
                        if (isConfigured && !showApiKey) {
                          // Key is configured on server - show status with Change button
                          return (
                            <div className="glass-input flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <span className="text-green-400">✓ API Key Configured</span>
                                <span className="text-xs text-gray-500">({config.provider.toUpperCase()})</span>
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  setShowApiKey(true);
                                  // Clear the hidden marker so user can enter new key
                                  const keyNameMap: Record<string, 'openaiApiKey' | 'anthropicApiKey' | 'geminiApiKey' | 'xaiApiKey' | 'deepseekApiKey' | 'zaiApiKey'> = {
                                    openai: 'openaiApiKey',
                                    anthropic: 'anthropicApiKey',
                                    gemini: 'geminiApiKey',
                                    xai: 'xaiApiKey',
                                    deepseek: 'deepseekApiKey',
                                    zai: 'zaiApiKey',
                                  };
                                  const keyName = keyNameMap[config.provider];
                                  if (keyName) {
                                    setConfig({ ...config, [keyName]: '' });
                                  }
                                }}
                                className="text-sm text-purple-400 hover:text-purple-300 font-medium"
                              >
                                Change Key
                              </button>
                            </div>
                          );
                        }
                        
                        // User is entering a new key
                        return (
                          <>
                            <input
                              type={showApiKey ? 'text' : 'password'}
                              className="glass-input pr-28"
                              placeholder={(() => {
                                const placeholders: Record<string, string> = {
                                  openai: 'sk-...',
                                  anthropic: 'sk-ant-...',
                                  gemini: 'AIza...',
                                  xai: 'xai-...',
                                  deepseek: 'sk-...',
                                  zai: 'zai-...'
                                };
                                return `Enter your ${config.provider.toUpperCase()} API Key`;
                              })()}
                              value={key === '***hidden***' ? '' : key}
                              onChange={(e) => {
                                const keyNameMap: Record<string, 'openaiApiKey' | 'anthropicApiKey' | 'geminiApiKey' | 'xaiApiKey' | 'deepseekApiKey' | 'zaiApiKey'> = {
                                  openai: 'openaiApiKey',
                                  anthropic: 'anthropicApiKey',
                                  gemini: 'geminiApiKey',
                                  xai: 'xaiApiKey',
                                  deepseek: 'deepseekApiKey',
                                  zai: 'zaiApiKey',
                                };
                                const keyName = keyNameMap[config.provider];
                                if (keyName) {
                                  setConfig({ ...config, [keyName]: e.target.value });
                                }
                              }}
                            />
                            <div className="absolute right-3 top-2.5 flex items-center space-x-2">
                              {key && key !== '***hidden***' && (
                                <button
                                  type="button"
                                  onClick={() => setShowApiKey(!showApiKey)}
                                  className="text-gray-400 hover:text-white transition-colors p-1"
                                  title={showApiKey ? 'Hide API Key' : 'Show API Key'}
                                >
                                  {showApiKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                </button>
                              )}
                              <span className="text-xs text-green-400 font-medium px-2 py-0.5 bg-green-500/10 rounded-full border border-green-500/20">
                                🔒 AES-256
                              </span>
                            </div>
                          </>
                        );
                      })()}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Custom Prompts Section - Full Width Horizontal */}
        <div className="glass-panel mb-8">
          <div className="flex items-center space-x-3 mb-6">
            <MessageSquare className="w-6 h-6 text-pink-500" />
            <h2 className="text-xl font-bold">Custom Prompts</h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div>
              <label className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-2 block">System Prompt</label>
              <textarea
                className="glass-textarea h-40 font-mono text-sm"
                placeholder="You are a helpful AI assistant..."
                value={config.systemPrompt}
                onChange={(e) => setConfig({ ...config, systemPrompt: e.target.value })}
              />
              <p className="text-xs text-gray-500 mt-2">Defines the AI's personality and behavior.</p>
            </div>
            
            <div>
              <label className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-2 block">User Message Template</label>
              <textarea
                className="glass-textarea h-40 font-mono text-sm"
                placeholder="Summarize this email:\n{content}"
                value={config.userMessageTemplate}
                onChange={(e) => setConfig({ ...config, userMessageTemplate: e.target.value })}
              />
              <p className="text-xs text-gray-500 mt-2">Variables: {'{sender}'}, {'{subject}'}, {'{email_content}'}</p>
            </div>
          </div>
        </div>

        {/* Hyperparameters Section */}
        <div className="glass-panel mb-8">
          <div className="flex items-center space-x-3 mb-6">
            <Sliders className="w-6 h-6 text-cyan-500" />
            <h2 className="text-xl font-bold">Hyperparameters</h2>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {/* Temperature */}
            <div>
              <label className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-2 flex justify-between">
                <span>Temperature</span>
                <span className="text-cyan-400">{config.temperature.toFixed(2)}</span>
              </label>
              <input 
                type="range" 
                min="0" 
                max="2" 
                step="0.01"
                value={config.temperature}
                onChange={(e) => setConfig({...config, temperature: parseFloat(e.target.value)})}
                className="w-full h-2 bg-white/10 rounded-lg appearance-none cursor-pointer accent-cyan-500"
              />
              <div className="flex justify-between text-xs text-gray-500 mt-1">
                <span>Focused</span>
                <span>Creative</span>
              </div>
            </div>

            {/* Max Tokens */}
            <div>
              <label className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-2 block">
                Max Tokens
              </label>
              <input 
                type="number"
                min="1"
                max="128000"
                value={config.maxTokens}
                onChange={(e) => setConfig({...config, maxTokens: parseInt(e.target.value) || 0})}
                className="glass-input"
              />
              <p className="text-xs text-gray-500 mt-1">Maximum response length</p>
            </div>

            {/* Summary Length */}
            <div>
              <label className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-2 block">
                Summary Length
              </label>
              <div className="flex space-x-2">
                {(['short', 'medium', 'long'] as const).map((length) => (
                  <button
                    key={length}
                    type="button"
                    onClick={() => setConfig({...config, summaryLength: length})}
                    className={`flex-1 py-2 px-3 rounded-lg font-medium transition-all capitalize ${
                      config.summaryLength === length
                        ? 'bg-cyan-500 text-white'
                        : 'bg-white/5 text-gray-400 hover:bg-white/10'
                    }`}
                  >
                    {length}
                  </button>
                ))}
              </div>
              <p className="text-xs text-gray-500 mt-1">Controls email summary verbosity</p>
            </div>

            {/* Top P */}
            <div>
              <label className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-2 flex justify-between">
                <span>Top P</span>
                <span className="text-cyan-400">{config.topP.toFixed(2)}</span>
              </label>
              <input 
                type="range" 
                min="0" 
                max="1" 
                step="0.01"
                value={config.topP}
                onChange={(e) => setConfig({...config, topP: parseFloat(e.target.value)})}
                className="w-full h-2 bg-white/10 rounded-lg appearance-none cursor-pointer accent-cyan-500"
              />
              <div className="flex justify-between text-xs text-gray-500 mt-1">
                <span>Narrow</span>
                <span>Diverse</span>
              </div>
            </div>

            {/* Frequency Penalty */}
            <div>
              <label className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-2 flex justify-between">
                <span>Frequency Penalty</span>
                <span className="text-cyan-400">{config.frequencyPenalty.toFixed(2)}</span>
              </label>
              <input 
                type="range" 
                min="0" 
                max="2" 
                step="0.01"
                value={config.frequencyPenalty}
                onChange={(e) => setConfig({...config, frequencyPenalty: parseFloat(e.target.value)})}
                className="w-full h-2 bg-white/10 rounded-lg appearance-none cursor-pointer accent-cyan-500"
              />
              <div className="flex justify-between text-xs text-gray-500 mt-1">
                <span>Allow repetition</span>
                <span>Reduce repetition</span>
              </div>
            </div>

            {/* Presence Penalty */}
            <div>
              <label className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-2 flex justify-between">
                <span>Presence Penalty</span>
                <span className="text-cyan-400">{config.presencePenalty.toFixed(2)}</span>
              </label>
              <input 
                type="range" 
                min="0" 
                max="2" 
                step="0.01"
                value={config.presencePenalty}
                onChange={(e) => setConfig({...config, presencePenalty: parseFloat(e.target.value)})}
                className="w-full h-2 bg-white/10 rounded-lg appearance-none cursor-pointer accent-cyan-500"
              />
              <div className="flex justify-between text-xs text-gray-500 mt-1">
                <span>Stay on topic</span>
                <span>Explore topics</span>
              </div>
            </div>

            {/* Stop Sequences */}
            <div>
              <label className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-2 block">
                Stop Sequences
              </label>
              <input 
                type="text"
                value={config.stopSequences}
                onChange={(e) => setConfig({...config, stopSequences: e.target.value})}
                placeholder="e.g., ###, END, [STOP]"
                className="glass-input"
              />
              <p className="text-xs text-gray-500 mt-1">Comma-separated stop tokens</p>
            </div>
          </div>
        </div>

        {/* Test AI Section */}
        <div className="glass-panel mb-8">
          <div className="flex items-center space-x-3 mb-6">
            <Play className="w-6 h-6 text-green-500" />
            <h2 className="text-xl font-bold">Test AI Configuration</h2>
          </div>
          
          <div className="space-y-4">
            <div>
              <label className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-2 block">
                Sample Email Content
              </label>
              <textarea
                value={testContent}
                onChange={(e) => setTestContent(e.target.value)}
                rows={5}
                className="glass-input resize-none w-full"
                placeholder="Enter email content to test AI summarization..."
              />
              <p className="text-xs text-gray-500 mt-1">
                Enter sample email content to test your AI configuration. The AI will generate a summary using your current settings.
              </p>
            </div>
            
            <button
              onClick={handleTestAI}
              disabled={testing || !testContent.trim()}
              className="flex items-center space-x-2 px-6 py-3 bg-gradient-to-r from-green-500 to-emerald-600 rounded-xl font-medium transition-all hover:from-green-600 hover:to-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {testing ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>Testing AI...</span>
                </>
              ) : (
                <>
                  <Play className="w-5 h-5" />
                  <span>Test AI Configuration</span>
                </>
              )}
            </button>

            {/* Test Result */}
            {testResult && (
              <div className={`p-4 rounded-xl border ${testResult.success ? 'bg-green-500/10 border-green-500/20' : 'bg-red-500/10 border-red-500/20'}`}>
                <div className="flex items-start space-x-3">
                  {testResult.success ? (
                    <CheckCircle className="w-5 h-5 text-green-400 mt-0.5 flex-shrink-0" />
                  ) : (
                    <XCircle className="w-5 h-5 text-red-400 mt-0.5 flex-shrink-0" />
                  )}
                  <div className="flex-1">
                    <p className={`font-medium ${testResult.success ? 'text-green-400' : 'text-red-400'}`}>
                      {testResult.success ? 'AI Test Successful!' : 'AI Test Failed'}
                    </p>
                    {testResult.success && testResult.summary && (
                      <div className="mt-2 p-3 bg-slate-900/50 rounded-lg border border-white/10">
                        <p className="text-xs text-gray-400 mb-2">Generated Summary:</p>
                        <MarkdownRenderer content={testResult.summary} />
                      </div>
                    )}
                    {!testResult.success && testResult.error && (
                      <p className="text-sm text-gray-400 mt-1">{testResult.error}</p>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Message Templates Section */}
        <div className="glass-panel mb-8">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center space-x-3">
              <FileText className="w-6 h-6 text-purple-500" />
              <h2 className="text-xl font-bold">Message Templates</h2>
            </div>
            <button
              onClick={() => setShowTemplateVariables(true)}
              className="glass-button flex items-center space-x-2 text-sm"
              title="View available template variables"
            >
              <Info className="w-4 h-4" />
              <span>Template Variables</span>
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Summary Template */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-sm font-semibold text-gray-400 uppercase tracking-wider flex items-center space-x-2">
                  <FileText className="w-4 h-4" />
                  <span>Summary Template</span>
                </label>
                <button
                  onClick={() => handlePreview('summary')}
                  className="glass-button text-xs py-1 px-2 flex items-center space-x-1"
                >
                  <Eye className="w-3 h-3" />
                  <span>Preview</span>
                </button>
              </div>
              <textarea
                className="glass-textarea h-32 font-mono text-sm"
                placeholder="Subject: {subject}..."
                value={config.summaryTemplate}
                onChange={(e) => setConfig({ ...config, summaryTemplate: e.target.value })}
              />
              <p className="text-xs text-gray-500 mt-2">
                Variables: {'{subject}'}, {'{sender}'}, {'{ai_summary}'}, {'{key_points}'}
              </p>
            </div>

            {/* Reply Template */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-sm font-semibold text-gray-400 uppercase tracking-wider flex items-center space-x-2">
                  <Reply className="w-4 h-4" />
                  <span>Reply Template</span>
                </label>
                <button
                  onClick={() => handlePreview('reply')}
                  className="glass-button text-xs py-1 px-2 flex items-center space-x-1"
                >
                  <Eye className="w-3 h-3" />
                  <span>Preview</span>
                </button>
              </div>
              <textarea
                className="glass-textarea h-32 font-mono text-sm"
                placeholder="Hi {sender_name},..."
                value={config.replyTemplate}
                onChange={(e) => setConfig({ ...config, replyTemplate: e.target.value })}
              />
              <p className="text-xs text-gray-500 mt-2">
                Variables: {'{sender_name}'}, {'{subject}'}, {'{ai_response}'}, {'{user_name}'}
              </p>
            </div>

            {/* Notification Template */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-sm font-semibold text-gray-400 uppercase tracking-wider flex items-center space-x-2">
                  <Bell className="w-4 h-4" />
                  <span>Notification Template</span>
                </label>
                <button
                  onClick={() => handlePreview('notification')}
                  className="glass-button text-xs py-1 px-2 flex items-center space-x-1"
                >
                  <Eye className="w-3 h-3" />
                  <span>Preview</span>
                </button>
              </div>
              <textarea
                className="glass-textarea h-32 font-mono text-sm"
                placeholder="📧 New Email from {sender}..."
                value={config.notificationTemplate}
                onChange={(e) => setConfig({ ...config, notificationTemplate: e.target.value })}
              />
              <p className="text-xs text-gray-500 mt-2">
                Variables: {'{sender}'}, {'{subject}'}, {'{ai_summary}'}
              </p>
            </div>
          </div>
        </div>

        {/* Template Variables Modal */}
        {showTemplateVariables && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="glass-panel max-w-2xl w-full max-h-[80vh] overflow-auto">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold flex items-center space-x-2">
                  <Info className="w-5 h-5 text-cyan-400" />
                  <span>Available Template Variables</span>
                </h3>
                <button
                  onClick={() => setShowTemplateVariables(false)}
                  className="glass-button p-2"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-gray-400 text-sm mb-4">
                Use these variables in your templates. They will be replaced with actual values when processing emails.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {[
                  { variable: '{{sender}}', description: 'Email sender' },
                  { variable: '{{sender_name}}', description: "Sender's name" },
                  { variable: '{{sender_email}}', description: "Sender's email" },
                  { variable: '{{subject}}', description: 'Email subject' },
                  { variable: '{{email_content}}', description: 'Full email body' },
                  { variable: '{{summary}}', description: 'AI-generated summary' },
                  { variable: '{{key_points}}', description: 'Bullet points' },
                  { variable: '{{urgency}}', description: 'Urgency level' },
                  { variable: '{{category}}', description: 'Email category' },
                  { variable: '{{timestamp}}', description: 'When received' },
                  { variable: '{{date}}', description: 'Date formatted' },
                  { variable: '{{time}}', description: 'Time formatted' },
                  { variable: '{{user_name}}', description: "User's name" },
                  { variable: '{{user_email}}', description: "User's email" },
                  { variable: '{{draft_response}}', description: 'AI draft reply' },
                  { variable: '{{attachment_count}}', description: 'Number of attachments' },
                  { variable: '{{attachment_names}}', description: 'List of attachment names' },
                ].map((item) => (
                  <div
                    key={item.variable}
                    className="flex items-center justify-between p-3 bg-white/5 rounded-lg border border-white/10 hover:bg-white/10 transition-colors"
                  >
                    <code className="text-cyan-400 font-mono text-sm">{item.variable}</code>
                    <span className="text-gray-400 text-sm">{item.description}</span>
                  </div>
                ))}
              </div>
              <div className="mt-4 p-3 bg-yellow-500/10 border border-yellow-500/20 rounded-lg">
                <p className="text-yellow-400 text-sm">
                  💡 <strong>Tip:</strong> You can combine multiple variables in your templates to create rich, personalized messages.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Preview Modal */}
        {previewTemplate && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="glass-panel max-w-2xl w-full max-h-[80vh] overflow-auto">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold capitalize">{previewTemplate} Template Preview</h3>
                <button
                  onClick={() => setPreviewTemplate(null)}
                  className="glass-button"
                >
                  Close
                </button>
              </div>
              <div className="bg-slate-900/50 rounded-xl p-4 border border-white/10">
                <pre className="text-sm text-gray-300 whitespace-pre-wrap font-mono">{previewContent}</pre>
              </div>
              <p className="text-xs text-gray-500 mt-4">
                This preview uses sample data. Actual values will be populated from emails.
              </p>
            </div>
          </div>
        )}

        {/* Save Button (Bottom) */}
        <div className="flex justify-end">
          <button
            onClick={handleSave}
            disabled={saving}
            className="glass-button-primary py-3 px-8 flex items-center space-x-2"
          >
            {saving ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <Save className="w-5 h-5" />
            )}
            <span>{saving ? 'Saving Configuration...' : 'Save Configuration'}</span>
          </button>
        </div>
      </main>
    </div>
  );
}
