'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/authStore';
import { apiClient } from '@/lib/api';
import { 
  ArrowLeft, Bot, Zap, MessageSquare, BrainCircuit, 
  Smartphone, Shield, Settings, Save, Sparkles, Loader2, Code2
} from 'lucide-react';
import toast from 'react-hot-toast';

export default function AIConfigPage() {
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [models, setModels] = useState<any>({ 
    openai: [
      { id: 'gpt-4-turbo-preview', name: 'GPT-4 Turbo' },
      { id: 'gpt-4', name: 'GPT-4' },
      { id: 'gpt-3.5-turbo', name: 'GPT-3.5 Turbo' }
    ], 
    anthropic: [
      { id: 'claude-3-opus-20240229', name: 'Claude 3 Opus' },
      { id: 'claude-3-sonnet-20240229', name: 'Claude 3 Sonnet' },
      { id: 'claude-3-5-haiku-20241022', name: 'Claude Haiku 4.5' },
      { id: 'claude-3-haiku-20240307', name: 'Claude 3 Haiku' }
    ], 
    gemini: [
      { id: 'gemini-3.0-pro-preview', name: 'Gemini 3.0 Pro Preview' },
      { id: 'gemini-3.0-flash-preview', name: 'Gemini 3.0 Flash Preview' },
      { id: 'gemini-2.5-pro', name: 'Gemini 2.5 Pro' },
      { id: 'gemini-2.5-flash', name: 'Gemini 2.5 Flash' }
    ],
    xai: [
      { id: 'grok-3', name: 'Grok 3' },
      { id: 'grok-2', name: 'Grok 2' },
      { id: 'grok-beta', name: 'Grok Beta' }
    ],
    deepseek: [
      { id: 'deepseek-chat', name: 'DeepSeek Chat' },
      { id: 'deepseek-coder', name: 'DeepSeek Coder' },
      { id: 'deepseek-reasoner', name: 'DeepSeek Reasoner' }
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
  });

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }

    loadConfig();
    // In real app, loadModels() would fetch dynamic model lists
    // loadModels(); 
  }, [isAuthenticated, router]);

  const loadConfig = async () => {
    try {
      const response = await apiClient.get('/api/ai-config');
      if (response.data) {
        setConfig(response.data);
      }
    } catch (error) {
      console.error('Failed to load config:', error);
      // Don't show error toast on initial load failure due to 404/empty config
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await apiClient.put('/api/ai-config', config);
      toast.success('AI configuration saved successfully!');
    } catch (error) {
      console.error('Failed to save config:', error);
      toast.error('Failed to save configuration');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <Loader2 className="w-10 h-10 animate-spin text-cyan-500" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 text-white selection:bg-purple-500/30">
      <header className="fixed w-full z-40 bg-slate-900/50 backdrop-blur-lg border-b border-white/10">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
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
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-28 pb-12">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
           
           {/* Left Column: Provider & Model */}
           <div className="lg:col-span-2 space-y-8">
             <div className="p-8 bg-white/5 backdrop-blur-sm rounded-3xl border border-white/10">
                <div className="flex items-center space-x-3 mb-6">
                  <Zap className="w-6 h-6 text-yellow-500" />
                  <h2 className="text-xl font-bold">Provider & Model</h2>
                </div>
                
                <div className="space-y-6">
                  <div>
                    <label className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4 block">Select Provider</label>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                      {[
                        { id: 'openai', name: 'OpenAI', icon: Zap },
                        { id: 'anthropic', name: 'Anthropic', icon: Sparkles },
                        { id: 'gemini', name: 'Gemini', icon: Shield },
                        { id: 'xai', name: 'xAI (Grok)', icon: BrainCircuit },
                        { id: 'deepseek', name: 'DeepSeek', icon: Code2 },
                        { id: 'zai', name: 'Z.ai', icon: Settings }
                      ].map((provider) => (
                        <button
                          key={provider.id}
                          onClick={() => setConfig({ ...config, provider: provider.id, model: models[provider.id]?.[0]?.id || '' })}
                          className={`p-4 rounded-xl border transition-all duration-200 flex flex-col items-center justify-center space-y-2 relative overflow-hidden group ${
                            config.provider === provider.id
                              ? 'bg-gradient-to-br from-cyan-500/20 to-purple-500/20 border-cyan-500/50 text-white shadow-lg shadow-cyan-500/10'
                              : 'bg-slate-800/50 border-white/5 text-gray-400 hover:bg-slate-800 hover:border-white/20 hover:text-white'
                          }`}
                        >
                          <div className={`absolute inset-0 bg-gradient-to-br from-cyan-400/10 to-purple-500/10 opacity-0 group-hover:opacity-100 transition-opacity ${config.provider === provider.id ? 'opacity-100' : ''}`}></div>
                          <provider.icon className={`w-6 h-6 relative z-10 ${config.provider === provider.id ? 'text-cyan-400' : ''}`} />
                          <span className="font-medium relative z-10">{provider.name}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                     <label className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-2 block">Model</label>
                     <select
                        className="w-full bg-slate-900 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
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
                        <label className="flex items-center space-x-3 p-3 bg-slate-900/50 rounded-xl border border-white/5 cursor-pointer hover:bg-slate-900 transition-colors">
                          <div className="relative flex items-center">
                            <input
                              type="checkbox"
                              checked={config.useDefaultKey}
                              onChange={(e) => {
                                setConfig({ ...config, useDefaultKey: e.target.checked });
                              }}
                              className="w-5 h-5 rounded border-gray-600 text-purple-600 focus:ring-purple-500 bg-slate-800 transition-all"
                            />
                          </div>
                          <div className="flex-1">
                            <span className="text-gray-300 block">Use system default key</span>
                            <span className="text-xs text-gray-500">Managed by Admin - {config.provider.toUpperCase()}</span>
                          </div>
                        </label>
                        
                        {!config.useDefaultKey && (
                          <div className="relative animate-fade-in-up">
                            <input
                              type="password"
                              className="w-full bg-slate-900 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all placeholder-gray-600"
                              placeholder={`sk-... (${config.provider.toUpperCase()} API Key)`}
                              value={(() => {
                                const keyMap: Record<string, string> = {
                                  openai: config.openaiApiKey,
                                  anthropic: config.anthropicApiKey,
                                  gemini: config.geminiApiKey,
                                  xai: config.xaiApiKey,
                                  deepseek: config.deepseekApiKey,
                                  zai: config.zaiApiKey,
                                };
                                const key = keyMap[config.provider] || '';
                                return key === '***hidden***' ? '' : key;
                              })()}
                              onChange={(e) => {
                                const keyMap: Record<string, 'openaiApiKey' | 'anthropicApiKey' | 'geminiApiKey' | 'xaiApiKey' | 'deepseekApiKey' | 'zaiApiKey'> = {
                                  openai: 'openaiApiKey',
                                  anthropic: 'anthropicApiKey',
                                  gemini: 'geminiApiKey',
                                  xai: 'xaiApiKey',
                                  deepseek: 'deepseekApiKey',
                                  zai: 'zaiApiKey',
                                };
                                const keyName = keyMap[config.provider as keyof typeof keyMap];
                                if (keyName) {
                                  setConfig({ ...config, [keyName]: e.target.value });
                                }
                              }}
                            />
                            <div className="absolute right-3 top-3 text-xs text-green-400 font-medium px-2 py-0.5 bg-green-500/10 rounded-full border border-green-500/20">
                               🔒 AES-256
                            </div>
                          </div>
                        )}
                     </div>
                  </div>
                </div>
             </div>

             <div className="p-8 bg-white/5 backdrop-blur-sm rounded-3xl border border-white/10">
                <div className="flex items-center space-x-3 mb-6">
                  <Settings className="w-6 h-6 text-cyan-500" />
                  <h2 className="text-xl font-bold">Parameters</h2>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                   <div>
                      <label className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-2 block">
                        Temperature: {config.temperature}
                      </label>
                      <input 
                        type="range" 
                        min="0" 
                        max="1" 
                        step="0.1"
                        value={config.temperature}
                        onChange={(e) => setConfig({...config, temperature: parseFloat(e.target.value)})}
                        className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-purple-500"
                      />
                      <p className="text-xs text-gray-500 mt-2">Higher values = more creative.</p>
                   </div>
                   
                   <div>
                      <label className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-2 block">
                        Max Tokens: {config.maxTokens}
                      </label>
                      <input 
                        type="number"
                        min="100"
                        max="4000"
                        value={config.maxTokens}
                        onChange={(e) => setConfig({...config, maxTokens: parseInt(e.target.value)})}
                         className="w-full bg-slate-900 border border-white/10 rounded-xl px-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all"
                      />
                   </div>
                </div>
             </div>
           </div>

           {/* Right Column: Prompts */}
           <div className="space-y-8">
              <div className="p-8 bg-white/5 backdrop-blur-sm rounded-3xl border border-white/10 h-full flex flex-col">
                <div className="flex items-center space-x-3 mb-6">
                  <MessageSquare className="w-6 h-6 text-pink-500" />
                  <h2 className="text-xl font-bold">Custom Prompts</h2>
                </div>

                <div className="space-y-6 flex-1">
                   <div>
                      <label className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-2 block">System Prompt</label>
                      <textarea
                        className="w-full h-40 bg-slate-900 border border-white/10 rounded-xl p-4 text-white focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all text-sm leading-relaxed placeholder-gray-600 resize-none font-mono"
                        rows={6}
                        placeholder="You are a helpful AI assistant..."
                        value={config.systemPrompt}
                        onChange={(e) => setConfig({ ...config, systemPrompt: e.target.value })}
                      />
                   </div>
                   
                   <div>
                      <label className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-2 block">User Message Template</label>
                      <textarea
                        className="w-full h-40 bg-slate-900 border border-white/10 rounded-xl p-4 text-white focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all text-sm leading-relaxed placeholder-gray-600 resize-none font-mono"
                        rows={6}
                        placeholder="Summarize this email:\n{content}"
                        value={config.userMessageTemplate}
                        onChange={(e) => setConfig({ ...config, userMessageTemplate: e.target.value })}
                      />
                      <p className="text-xs text-gray-500 mt-2">Available variables: {'{sender}'}, {'{subject}'}, {'{email_content}'}</p>
                   </div>
                </div>

                <div className="mt-8 pt-6 border-t border-white/10">
                   <button
                    onClick={handleSave}
                    disabled={saving}
                    className="w-full py-4 bg-gradient-to-r from-cyan-500 to-purple-600 text-white font-bold rounded-xl shadow-lg shadow-purple-900/20 hover:shadow-purple-500/40 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center space-x-2 disabled:opacity-70 disabled:cursor-not-allowed"
                   >
                     {saving ? (
                       <Loader2 className="w-5 h-5 animate-spin" />
                     ) : (
                       <Save className="w-5 h-5" />
                     )}
                     <span>{saving ? 'Saving Choice...' : 'Save Configuration'}</span>
                   </button>
                </div>
              </div>
           </div>
        
        </div>
      </main>
    </div>
  );
}
