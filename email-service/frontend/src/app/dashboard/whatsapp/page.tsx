'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/authStore';
import { whatsappAPI, whatsappDisconnect } from '@/lib/api';
import { 
  ArrowLeft, MessageSquare, Phone, Key, Shield, 
  Save, Loader2, CheckCircle, XCircle, Send, Clock,
  AlertTriangle, Smartphone, Settings, Zap, Trash2, RefreshCw, ShieldCheck, Eye, EyeOff
} from 'lucide-react';
import toast from 'react-hot-toast';

export default function WhatsAppConfigPage() {
  const router = useRouter();
  const { isAuthenticated, hasHydrated } = useAuthStore();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [disconnecting, setDisconnecting] = useState(false);
  const [status, setStatus] = useState<any>(null);
  const [isConfigured, setIsConfigured] = useState(false);
  const [verificationStatus, setVerificationStatus] = useState<any>(null);
  const [showAccessToken, setShowAccessToken] = useState(false);
  
  const [config, setConfig] = useState({
    accessToken: '',
    phoneNumberId: '',
    businessAccountId: '',
    recipientPhoneNumber: '',
    isActive: true,
    deliveryEnabled: true,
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
      const response = await whatsappAPI.getConfig();
      if (response.data?.configured && response.data?.config) {
        setConfig({
          accessToken: '********', // Token is always hidden from backend
          phoneNumberId: response.data.config.phoneNumberId || '',
          businessAccountId: response.data.config.businessAccountId || '',
          recipientPhoneNumber: response.data.config.recipientPhoneNumber || '',
          isActive: response.data.config.isActive ?? true,
          deliveryEnabled: response.data.config.deliveryEnabled ?? true,
        });
        setIsConfigured(true);
      }
    } catch (error) {
      console.error('Failed to load config:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadStatus = async () => {
    try {
      const response = await whatsappAPI.getStatus();
      setStatus(response.data);
    } catch (error) {
      console.error('Failed to load status:', error);
    }
  };

  const handleSave = async () => {
    // Validate required fields
    if (!config.accessToken || config.accessToken === '********') {
      if (!isConfigured) {
        toast.error('Please enter your Access Token');
        return;
      }
    }
    if (!config.phoneNumberId) {
      toast.error('Please enter your Phone Number ID');
      return;
    }
    if (!config.recipientPhoneNumber) {
      toast.error('Please enter the recipient phone number');
      return;
    }

    setSaving(true);
    try {
      const payload: any = {
        phoneNumberId: config.phoneNumberId,
        businessAccountId: config.businessAccountId,
        recipientPhoneNumber: config.recipientPhoneNumber,
        isActive: config.isActive,
        deliveryEnabled: config.deliveryEnabled,
      };
      
      // Only include accessToken if it's changed (not the placeholder)
      if (config.accessToken && config.accessToken !== '********') {
        payload.accessToken = config.accessToken;
      }
      
      if (isConfigured) {
        await whatsappAPI.updateConfig(payload);
      } else {
        if (!config.accessToken || config.accessToken === '********') {
          toast.error('Please enter your Access Token');
          setSaving(false);
          return;
        }
        payload.accessToken = config.accessToken;
        await whatsappAPI.saveConfig(payload);
      }
      
      toast.success('WhatsApp configuration saved successfully!');
      setIsConfigured(true);
      setShowAccessToken(false); // Reset to show "Configured" status
      // Reload to refresh status
      loadConfig();
      loadStatus();
    } catch (error: any) {
      console.error('Failed to save config:', error);
      
      let errorMessage = 'Failed to save configuration';
      if (error.code === 'ERR_NETWORK' || error.message === 'Network Error') {
        errorMessage = 'Network error - please check if the API server is running on port 3000';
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

  const handleTestMessage = async () => {
    setTesting(true);
    try {
      const response = await whatsappAPI.sendTest('Test message from EmailFlow AI! Your WhatsApp integration is working correctly.');
      if (response.data?.messageId) {
        toast.success(`Test message sent! Message ID: ${response.data.messageId.substring(0, 20)}...`);
      } else {
        toast.success('Test message sent successfully!');
      }
    } catch (error: any) {
      console.error('Failed to send test:', error);
      const errorMessage = error.response?.data?.error || error.response?.data?.message || 'Failed to send test message';
      toast.error(errorMessage);
      
      // Show additional help for common issues
      if (errorMessage.includes('190') || errorMessage.includes('token')) {
        toast.error('💡 Tip: Your access token may have expired. Generate a new one from Meta Developer Console.', { duration: 6000 });
      } else if (errorMessage.includes('131030') || errorMessage.includes('template')) {
        toast.error('💡 Tip: For first-time messages, the recipient must message your WhatsApp number first, or add them as test numbers.', { duration: 6000 });
      }
    } finally {
      setTesting(false);
    }
  };

  const handleVerify = async () => {
    setVerifying(true);
    setVerificationStatus(null);
    try {
      const response = await whatsappAPI.verify();
      setVerificationStatus({
        success: true,
        phoneInfo: response.data.phoneInfo,
      });
      toast.success(`Verified! Phone: ${response.data.phoneInfo?.displayPhoneNumber || 'N/A'}`);
    } catch (error: any) {
      const errorMessage = error.response?.data?.error || error.response?.data?.message || 'Verification failed';
      setVerificationStatus({
        success: false,
        error: errorMessage,
      });
      toast.error(errorMessage);
    } finally {
      setVerifying(false);
    }
  };

  const handleDisconnect = async () => {
    if (!confirm('Are you sure you want to disconnect WhatsApp? This will remove your configuration.')) {
      return;
    }
    setDisconnecting(true);
    try {
      await whatsappDisconnect();
      toast.success('WhatsApp disconnected successfully');
      setConfig({
        accessToken: '',
        phoneNumberId: '',
        businessAccountId: '',
        recipientPhoneNumber: '',
        isActive: true,
        deliveryEnabled: true,
      });
      setIsConfigured(false);
      setStatus(null);
      setVerificationStatus(null);
    } catch (error: any) {
      toast.error('Failed to disconnect WhatsApp');
    } finally {
      setDisconnecting(false);
    }
  };

  if (loading || !hasHydrated) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <Loader2 className="w-10 h-10 animate-spin text-green-500" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 text-white">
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
              <div className="p-2 bg-gradient-to-r from-green-500 to-emerald-500 rounded-lg">
                <MessageSquare className="w-5 h-5 text-white" />
              </div>
              <h1 className="text-xl font-bold">WhatsApp Configuration</h1>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-28 pb-12">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Left Column: Configuration */}
          <div className="lg:col-span-2 space-y-8">
            {/* Status Card */}
            <div className={`p-6 rounded-2xl border ${
              status?.connected 
                ? 'bg-green-500/10 border-green-500/30' 
                : 'bg-yellow-500/10 border-yellow-500/30'
            }`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <div className={`p-3 rounded-xl ${status?.connected ? 'bg-green-500/20' : 'bg-yellow-500/20'}`}>
                    {status?.connected ? (
                      <CheckCircle className="w-6 h-6 text-green-400" />
                    ) : (
                      <AlertTriangle className="w-6 h-6 text-yellow-400" />
                    )}
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-white">
                      {status?.connected ? 'WhatsApp Connected' : 'WhatsApp Not Configured'}
                    </h3>
                    <p className="text-sm text-gray-400">
                      {status?.connected 
                        ? `Sending to: ${config.recipientPhoneNumber}` 
                        : 'Configure your WhatsApp Business API credentials below'}
                    </p>
                  </div>
                </div>
                {status?.connected && (
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={handleVerify}
                      disabled={verifying}
                      className="flex items-center space-x-2 px-4 py-2 bg-blue-500 hover:bg-blue-600 rounded-xl transition-colors disabled:opacity-50"
                    >
                      {verifying ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
                      <span>{verifying ? 'Verifying...' : 'Verify'}</span>
                    </button>
                    <button
                      onClick={handleTestMessage}
                      disabled={testing}
                      className="flex items-center space-x-2 px-4 py-2 bg-green-500 hover:bg-green-600 rounded-xl transition-colors disabled:opacity-50"
                    >
                      {testing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                      <span>{testing ? 'Sending...' : 'Send Test'}</span>
                    </button>
                  </div>
                )}
              </div>
              
              {/* Verification Status */}
              {verificationStatus && (
                <div className={`mt-4 p-4 rounded-xl ${verificationStatus.success ? 'bg-green-500/10 border border-green-500/20' : 'bg-red-500/10 border border-red-500/20'}`}>
                  {verificationStatus.success ? (
                    <div className="flex items-start space-x-3">
                      <CheckCircle className="w-5 h-5 text-green-400 mt-0.5" />
                      <div>
                        <p className="text-green-400 font-medium">Credentials Verified</p>
                        <p className="text-sm text-gray-400 mt-1">
                          Phone: {verificationStatus.phoneInfo?.displayPhoneNumber || 'N/A'}<br/>
                          Business: {verificationStatus.phoneInfo?.verifiedName || 'N/A'}<br/>
                          Quality: {verificationStatus.phoneInfo?.qualityRating || 'N/A'}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-start space-x-3">
                      <XCircle className="w-5 h-5 text-red-400 mt-0.5" />
                      <div>
                        <p className="text-red-400 font-medium">Verification Failed</p>
                        <p className="text-sm text-gray-400 mt-1">{verificationStatus.error}</p>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* API Credentials */}
            <div className="p-8 bg-white/5 backdrop-blur-sm rounded-3xl border border-white/10">
              <div className="flex items-center space-x-3 mb-6">
                <Key className="w-6 h-6 text-yellow-500" />
                <h2 className="text-xl font-bold">API Credentials</h2>
              </div>
              
              <div className="space-y-6">
                <div>
                  <label className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-2 block">
                    Access Token
                  </label>
                  <div className="relative">
                    {config.accessToken === '********' && !showAccessToken ? (
                      // Token is configured on server - show status with Change button
                      <div className="glass-input w-full flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="text-green-400">✓ Access Token Configured</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setShowAccessToken(true);
                            setConfig({ ...config, accessToken: '' });
                          }}
                          className="text-sm text-purple-400 hover:text-purple-300 font-medium"
                        >
                          Change Token
                        </button>
                      </div>
                    ) : (
                      // User is entering a new token
                      <>
                        <input
                          type={showAccessToken ? 'text' : 'password'}
                          className="glass-input w-full pr-12"
                          placeholder="EAAxxxxxxxxx..."
                          value={config.accessToken === '********' ? '' : config.accessToken}
                          onChange={(e) => setConfig({ ...config, accessToken: e.target.value })}
                        />
                        {config.accessToken && config.accessToken !== '********' && (
                          <button
                            type="button"
                            onClick={() => setShowAccessToken(!showAccessToken)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white transition-colors p-1"
                            title={showAccessToken ? 'Hide Token' : 'Show Token'}
                          >
                            {showAccessToken ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                          </button>
                        )}
                      </>
                    )}
                  </div>
                  <p className="text-xs text-gray-500 mt-2">Your WhatsApp Business API permanent access token</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-2 block">
                      Phone Number ID
                    </label>
                    <input
                      type="text"
                      className="glass-input w-full"
                      placeholder="1234567890..."
                      value={config.phoneNumberId}
                      onChange={(e) => setConfig({ ...config, phoneNumberId: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-2 block">
                      Business Account ID
                    </label>
                    <input
                      type="text"
                      className="glass-input w-full"
                      placeholder="1234567890..."
                      value={config.businessAccountId}
                      onChange={(e) => setConfig({ ...config, businessAccountId: e.target.value })}
                    />
                  </div>
                </div>

                <div>
                  <label className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-2 block">
                    Recipient Phone Number
                  </label>
                  <div className="relative">
                    <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500" />
                    <input
                      type="tel"
                      className="glass-input w-full pl-12"
                      placeholder="+1234567890"
                      value={config.recipientPhoneNumber}
                      onChange={(e) => setConfig({ ...config, recipientPhoneNumber: e.target.value })}
                    />
                  </div>
                  <p className="text-xs text-gray-500 mt-2">Include country code (e.g., +1 for USA)</p>
                  <div className="mt-3 p-3 bg-amber-500/10 border border-amber-500/20 rounded-lg">
                    <p className="text-xs text-amber-400">
                      <strong>Important:</strong> For test mode, add this number as a &quot;Test Number&quot; in your Meta Developer Console under WhatsApp {'>'} API Setup {'>'} To field. 
                      Otherwise, the recipient must first message your WhatsApp Business number to receive notifications.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Delivery Settings */}
            <div className="p-8 bg-white/5 backdrop-blur-sm rounded-3xl border border-white/10">
              <div className="flex items-center space-x-3 mb-6">
                <Settings className="w-6 h-6 text-cyan-500" />
                <h2 className="text-xl font-bold">Delivery Settings</h2>
              </div>
              
              <div className="space-y-4">
                <label className="flex items-center justify-between p-4 bg-slate-900/50 rounded-xl border border-white/5 cursor-pointer hover:bg-slate-900 transition-colors">
                  <div className="flex items-center space-x-3">
                    <Zap className="w-5 h-5 text-yellow-400" />
                    <div>
                      <span className="text-white font-medium block">Enable Notifications</span>
                      <span className="text-xs text-gray-500">Receive email summaries on WhatsApp</span>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={config.isActive}
                    onChange={(e) => setConfig({ ...config, isActive: e.target.checked })}
                    className="w-5 h-5 rounded border-gray-600 text-green-600 focus:ring-green-500 bg-slate-800"
                  />
                </label>

                <label className="flex items-center justify-between p-4 bg-slate-900/50 rounded-xl border border-white/5 cursor-pointer hover:bg-slate-900 transition-colors">
                  <div className="flex items-center space-x-3">
                    <Clock className="w-5 h-5 text-blue-400" />
                    <div>
                      <span className="text-white font-medium block">Instant Delivery</span>
                      <span className="text-xs text-gray-500">Send notifications immediately</span>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={config.deliveryEnabled}
                    onChange={(e) => setConfig({ ...config, deliveryEnabled: e.target.checked })}
                    className="w-5 h-5 rounded border-gray-600 text-green-600 focus:ring-green-500 bg-slate-800"
                  />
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
                      <h3 className="font-semibold text-white">Disconnect WhatsApp</h3>
                      <p className="text-sm text-gray-400">Remove your WhatsApp configuration</p>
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
            <div className="p-8 bg-white/5 backdrop-blur-sm rounded-3xl border border-white/10">
              <div className="flex items-center space-x-3 mb-6">
                <Shield className="w-6 h-6 text-purple-500" />
                <h2 className="text-xl font-bold">Setup Guide</h2>
              </div>
              
              <div className="space-y-4 text-sm text-gray-400">
                <div className="flex items-start space-x-3">
                  <div className="w-6 h-6 bg-purple-500/20 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                    <span className="text-xs font-bold text-purple-400">1</span>
                  </div>
                  <p>Create a Meta Business account and WhatsApp Business API app</p>
                </div>
                <div className="flex items-start space-x-3">
                  <div className="w-6 h-6 bg-purple-500/20 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                    <span className="text-xs font-bold text-purple-400">2</span>
                  </div>
                  <p>Generate a permanent access token from the Meta Developer Console</p>
                </div>
                <div className="flex items-start space-x-3">
                  <div className="w-6 h-6 bg-purple-500/20 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                    <span className="text-xs font-bold text-purple-400">3</span>
                  </div>
                  <p>Copy your Phone Number ID and Business Account ID</p>
                </div>
                <div className="flex items-start space-x-3">
                  <div className="w-6 h-6 bg-purple-500/20 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                    <span className="text-xs font-bold text-purple-400">4</span>
                  </div>
                  <p>Enter the phone number where you want to receive notifications</p>
                </div>
              </div>

              <a
                href="https://developers.facebook.com/docs/whatsapp/cloud-api/get-started"
                target="_blank"
                rel="noopener noreferrer"
                className="mt-6 flex items-center justify-center space-x-2 w-full py-3 bg-white/5 hover:bg-white/10 text-white rounded-xl transition-all border border-white/10"
              >
                <Smartphone className="w-4 h-4" />
                <span>View Documentation</span>
              </a>
            </div>

            <button
              onClick={handleSave}
              disabled={saving}
              className="w-full py-4 bg-gradient-to-r from-green-500 to-emerald-600 text-white font-bold rounded-xl shadow-lg shadow-green-900/20 hover:shadow-green-500/40 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center space-x-2 disabled:opacity-70 disabled:cursor-not-allowed"
            >
              {saving ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <Save className="w-5 h-5" />
              )}
              <span>{saving ? 'Saving...' : 'Save Configuration'}</span>
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
