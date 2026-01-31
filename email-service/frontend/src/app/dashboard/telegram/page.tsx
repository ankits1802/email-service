'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/authStore';
import { telegramAPI } from '@/lib/api';
import { 
  ArrowLeft, Send, Key, Shield, 
  Save, Loader2, CheckCircle, AlertTriangle, 
  MessageCircle, Bot, Settings, Zap, Clock,
  Trash2, XCircle, RefreshCw, Eye, EyeOff
} from 'lucide-react';
import toast from 'react-hot-toast';

export default function TelegramConfigPage() {
  const router = useRouter();
  const { isAuthenticated, hasHydrated } = useAuthStore();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [disconnecting, setDisconnecting] = useState(false);
  const [status, setStatus] = useState<any>(null);
  const [isConfigured, setIsConfigured] = useState(false);
  const [showBotToken, setShowBotToken] = useState(false);
  
  const [config, setConfig] = useState({
    botToken: '',
    chatId: '',
    isEnabled: true,
    isPaused: false,
  });

  useEffect(() => {
    if (!hasHydrated) return;
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }
    loadConfig();
    loadStatus();
  }, [isAuthenticated, hasHydrated, router]);

  const loadConfig = async () => {
    try {
      const response = await telegramAPI.getConfig();
      if (response.data) {
        // If token is hidden from backend, show a masked placeholder
        const tokenValue = response.data.botToken === '***hidden***' ? '********' : (response.data.botToken || '');
        setConfig({
          botToken: tokenValue,
          chatId: response.data.chatId || '',
          isEnabled: response.data.isEnabled ?? true,
          isPaused: response.data.isPaused ?? false,
        });
        // Check if config actually exists (botToken hidden means it's configured)
        setIsConfigured(response.data.botToken === '***hidden***' || !!response.data.chatId);
      }
    } catch (error: any) {
      if (error.response?.status !== 404) {
        console.error('Failed to load config:', error);
      }
    } finally {
      setLoading(false);
    }
  };

  const loadStatus = async () => {
    try {
      const response = await telegramAPI.getStatus();
      setStatus(response.data);
    } catch (error) {
      console.error('Failed to load status:', error);
    }
  };

  const handleSave = async () => {
    // Only require new token if not configured yet
    if (!isConfigured && (!config.botToken || config.botToken === '********' || config.botToken === '***hidden***')) {
      toast.error('Please enter a valid Bot Token');
      return;
    }
    if (!config.chatId) {
      toast.error('Please enter a Chat ID');
      return;
    }

    setSaving(true);
    try {
      const payload: any = {
        chatId: config.chatId,
        isEnabled: config.isEnabled,
      };
      
      // Only include botToken if it's changed (not a placeholder)
      if (config.botToken && config.botToken !== '********' && config.botToken !== '***hidden***') {
        payload.botToken = config.botToken;
      }
      
      if (isConfigured) {
        await telegramAPI.updateConfig(payload);
      } else {
        // For new config, token is required
        if (!config.botToken || config.botToken === '********' || config.botToken === '***hidden***') {
          toast.error('Please enter a valid Bot Token');
          setSaving(false);
          return;
        }
        payload.botToken = config.botToken;
        await telegramAPI.createConfig(payload);
      }
      toast.success('Telegram configuration saved successfully!');
      setIsConfigured(true);
      setShowBotToken(false); // Reset to show "Configured" status
      loadConfig();
      loadStatus();
    } catch (error: any) {
      console.error('Failed to save config:', error);
      
      let errorMessage = 'Failed to save configuration';
      if (error.code === 'ERR_NETWORK' || error.message === 'Network Error') {
        errorMessage = 'Network error - please check if the API server is running';
      } else if (error.response?.data?.error?.message) {
        errorMessage = error.response.data.error.message;
      } else if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      } else if (error.response?.data?.error) {
        errorMessage = typeof error.response.data.error === 'string' 
          ? error.response.data.error 
          : JSON.stringify(error.response.data.error);
      }
      
      toast.error(errorMessage);
    } finally {
      setSaving(false);
    }
  };

  const handleDisconnect = async () => {
    if (!confirm('Are you sure you want to disconnect Telegram? This will remove your bot configuration.')) {
      return;
    }

    setDisconnecting(true);
    try {
      await telegramAPI.deleteConfig();
      toast.success('Telegram disconnected successfully');
      setConfig({
        botToken: '',
        chatId: '',
        isEnabled: true,
        isPaused: false,
      });
      setIsConfigured(false);
      setStatus(null);
    } catch (error: any) {
      console.error('Failed to disconnect:', error);
      toast.error(error.response?.data?.error || 'Failed to disconnect Telegram');
    } finally {
      setDisconnecting(false);
    }
  };

  const handleTestMessage = async () => {
    setTesting(true);
    try {
      await telegramAPI.test();
      toast.success('Test message sent successfully! Check your Telegram.');
    } catch (error: any) {
      console.error('Failed to send test:', error);
      toast.error(error.response?.data?.error || 'Failed to send test message');
    } finally {
      setTesting(false);
    }
  };

  const handlePauseResume = async () => {
    try {
      if (config.isPaused) {
        await telegramAPI.resume();
        toast.success('Telegram notifications resumed');
      } else {
        await telegramAPI.pause();
        toast.success('Telegram notifications paused');
      }
      setConfig(prev => ({ ...prev, isPaused: !prev.isPaused }));
      loadStatus();
    } catch (error: any) {
      toast.error('Failed to update pause state');
    }
  };

  if (loading || !hasHydrated) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <Loader2 className="w-10 h-10 animate-spin text-cyan-500" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 text-white">
      <header className="fixed w-full z-40 bg-black/30 backdrop-blur-xl border-b border-white/10">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <button
              onClick={() => router.push('/dashboard')}
              className="flex items-center space-x-2 text-gray-400 hover:text-white transition-colors group"
            >
              <ArrowLeft className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
              <span>Back</span>
            </button>
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-gradient-to-r from-cyan-500 to-blue-500 rounded-lg">
                <Send className="w-5 h-5 text-white" />
              </div>
              <h1 className="text-xl font-bold">Telegram Configuration</h1>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-28 pb-12">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Left Column: Configuration */}
          <div className="lg:col-span-2 space-y-8">
            {/* Status Card */}
            <div className={`p-6 rounded-2xl border backdrop-blur-sm ${
              status?.connected 
                ? 'bg-cyan-500/10 border-cyan-500/30' 
                : 'bg-yellow-500/10 border-yellow-500/30'
            }`}>
              <div className="flex items-center justify-between flex-wrap gap-4">
                <div className="flex items-center space-x-4">
                  <div className={`p-3 rounded-xl ${status?.connected ? 'bg-cyan-500/20' : 'bg-yellow-500/20'}`}>
                    {status?.connected ? (
                      <CheckCircle className="w-6 h-6 text-cyan-400" />
                    ) : (
                      <AlertTriangle className="w-6 h-6 text-yellow-400" />
                    )}
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-white">
                      {status?.connected ? 'Telegram Connected' : 'Telegram Not Configured'}
                    </h3>
                    <p className="text-sm text-gray-400">
                      {status?.connected 
                        ? config.isPaused ? 'Notifications paused' : 'Receiving notifications' 
                        : 'Configure your Telegram Bot credentials below'}
                    </p>
                  </div>
                </div>
                {status?.connected && (
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={handlePauseResume}
                      className={`flex items-center space-x-2 px-4 py-2 rounded-xl transition-colors ${
                        config.isPaused 
                          ? 'bg-green-500/20 hover:bg-green-500/30 text-green-400' 
                          : 'bg-yellow-500/20 hover:bg-yellow-500/30 text-yellow-400'
                      }`}
                    >
                      {config.isPaused ? <RefreshCw className="w-4 h-4" /> : <Clock className="w-4 h-4" />}
                      <span>{config.isPaused ? 'Resume' : 'Pause'}</span>
                    </button>
                    <button
                      onClick={handleTestMessage}
                      disabled={testing}
                      className="flex items-center space-x-2 px-4 py-2 bg-cyan-500 hover:bg-cyan-600 rounded-xl transition-colors disabled:opacity-50"
                    >
                      {testing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                      <span>{testing ? 'Sending...' : 'Test'}</span>
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Bot Credentials */}
            <div className="p-8 bg-white/5 backdrop-blur-xl rounded-3xl border border-white/10">
              <div className="flex items-center space-x-3 mb-6">
                <Bot className="w-6 h-6 text-cyan-500" />
                <h2 className="text-xl font-bold">Bot Credentials</h2>
              </div>
              
              <div className="space-y-6">
                <div>
                  <label className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-2 block">
                    Bot Token
                  </label>
                  <div className="relative">
                    {config.botToken === '********' && !showBotToken ? (
                      // Token is configured on server - show status with Change button
                      <div className="glass-input w-full flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Key className="w-5 h-5 text-gray-500" />
                          <span className="text-green-400">✓ Bot Token Configured</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setShowBotToken(true);
                            setConfig({ ...config, botToken: '' });
                          }}
                          className="text-sm text-purple-400 hover:text-purple-300 font-medium"
                        >
                          Change Token
                        </button>
                      </div>
                    ) : (
                      // User is entering a new token
                      <>
                        <Key className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500" />
                        <input
                          type={showBotToken ? 'text' : 'password'}
                          className="glass-input w-full pl-12 pr-12"
                          placeholder="1234567890:ABCdefGHIjklMNOpqrsTUVwxyz..."
                          value={config.botToken === '********' ? '' : config.botToken}
                          onChange={(e) => setConfig({ ...config, botToken: e.target.value })}
                        />
                        {config.botToken && config.botToken !== '********' && (
                          <button
                            type="button"
                            onClick={() => setShowBotToken(!showBotToken)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white transition-colors p-1"
                            title={showBotToken ? 'Hide Token' : 'Show Token'}
                          >
                            {showBotToken ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                          </button>
                        )}
                      </>
                    )}
                  </div>
                  <p className="text-xs text-gray-500 mt-2 flex items-center gap-1">
                    <Bot className="w-3 h-3" /> Get this from @BotFather on Telegram
                  </p>
                </div>

                <div>
                  <label className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-2 block">
                    Chat ID
                  </label>
                  <div className="relative">
                    <MessageCircle className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500" />
                    <input
                      type="text"
                      className="glass-input w-full pl-12"
                      placeholder="-1001234567890"
                      value={config.chatId}
                      onChange={(e) => setConfig({ ...config, chatId: e.target.value })}
                    />
                  </div>
                  <p className="text-xs text-gray-500 mt-2 flex items-center gap-1">
                    <MessageCircle className="w-3 h-3" /> Your personal or group chat ID
                  </p>
                </div>
              </div>
            </div>

            {/* Delivery Settings */}
            <div className="p-8 bg-white/5 backdrop-blur-xl rounded-3xl border border-white/10">
              <div className="flex items-center space-x-3 mb-6">
                <Settings className="w-6 h-6 text-purple-500" />
                <h2 className="text-xl font-bold">Delivery Settings</h2>
              </div>
              
              <div className="space-y-4">
                <label className="flex items-center justify-between p-4 bg-white/5 rounded-xl border border-white/10 cursor-pointer hover:bg-white/10 transition-colors">
                  <div className="flex items-center space-x-3">
                    <Zap className="w-5 h-5 text-yellow-400" />
                    <div>
                      <span className="text-white font-medium block">Enable Notifications</span>
                      <span className="text-xs text-gray-500">Receive email summaries on Telegram</span>
                    </div>
                  </div>
                  <div className={`relative w-12 h-6 rounded-full transition-colors ${config.isEnabled ? 'bg-cyan-500' : 'bg-gray-600'}`}>
                    <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-transform ${config.isEnabled ? 'left-7' : 'left-1'}`} />
                    <input
                      type="checkbox"
                      checked={config.isEnabled}
                      onChange={(e) => setConfig({ ...config, isEnabled: e.target.checked })}
                      className="sr-only"
                    />
                  </div>
                </label>
              </div>
            </div>

            {/* Disconnect Section */}
            {isConfigured && (
              <div className="p-6 bg-red-500/10 backdrop-blur-xl rounded-2xl border border-red-500/30">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <XCircle className="w-6 h-6 text-red-400" />
                    <div>
                      <h3 className="font-semibold text-white">Disconnect Telegram</h3>
                      <p className="text-sm text-gray-400">Remove your Telegram bot configuration</p>
                    </div>
                  </div>
                  <button
                    onClick={handleDisconnect}
                    disabled={disconnecting}
                    className="flex items-center space-x-2 px-4 py-2 bg-red-500/20 hover:bg-red-500/30 text-red-400 rounded-xl transition-colors disabled:opacity-50"
                  >
                    {disconnecting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                    <span>{disconnecting ? 'Disconnecting...' : 'Disconnect'}</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Help & Save */}
          <div className="space-y-8">
            <div className="p-8 bg-white/5 backdrop-blur-xl rounded-3xl border border-white/10">
              <div className="flex items-center space-x-3 mb-6">
                <Shield className="w-6 h-6 text-purple-500" />
                <h2 className="text-xl font-bold">Setup Guide</h2>
              </div>
              
              <div className="space-y-4 text-sm text-gray-400">
                <div className="flex items-start space-x-3">
                  <div className="w-6 h-6 bg-cyan-500/20 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                    <span className="text-xs font-bold text-cyan-400">1</span>
                  </div>
                  <p>Open Telegram and search for <span className="text-cyan-400 font-medium">@BotFather</span></p>
                </div>
                <div className="flex items-start space-x-3">
                  <div className="w-6 h-6 bg-cyan-500/20 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                    <span className="text-xs font-bold text-cyan-400">2</span>
                  </div>
                  <p>Send <span className="text-cyan-400 font-mono">/newbot</span> and follow the instructions</p>
                </div>
                <div className="flex items-start space-x-3">
                  <div className="w-6 h-6 bg-cyan-500/20 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                    <span className="text-xs font-bold text-cyan-400">3</span>
                  </div>
                  <p>Copy the Bot Token provided by BotFather</p>
                </div>
                <div className="flex items-start space-x-3">
                  <div className="w-6 h-6 bg-cyan-500/20 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                    <span className="text-xs font-bold text-cyan-400">4</span>
                  </div>
                  <p>Get your Chat ID from <span className="text-cyan-400 font-medium">@userinfobot</span></p>
                </div>
                <div className="flex items-start space-x-3">
                  <div className="w-6 h-6 bg-cyan-500/20 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                    <span className="text-xs font-bold text-cyan-400">5</span>
                  </div>
                  <p>Start a conversation with your bot before testing</p>
                </div>
              </div>

              <a
                href="https://core.telegram.org/bots/tutorial"
                target="_blank"
                rel="noopener noreferrer"
                className="mt-6 flex items-center justify-center space-x-2 w-full py-3 bg-white/5 hover:bg-white/10 text-white rounded-xl transition-all border border-white/10"
              >
                <Send className="w-4 h-4" />
                <span>View Documentation</span>
              </a>
            </div>

            <button
              onClick={handleSave}
              disabled={saving}
              className="w-full py-4 bg-gradient-to-r from-cyan-500 to-blue-600 text-white font-bold rounded-xl shadow-lg shadow-cyan-500/20 hover:shadow-cyan-500/40 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center space-x-2 disabled:opacity-70 disabled:cursor-not-allowed"
            >
              {saving ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <Save className="w-5 h-5" />
              )}
              <span>{saving ? 'Saving...' : isConfigured ? 'Update Configuration' : 'Save Configuration'}</span>
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
