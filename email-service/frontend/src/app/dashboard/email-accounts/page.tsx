'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/authStore';
import { emailAccountAPI } from '@/lib/api';
import { 
  ArrowLeft, 
  Mail, 
  Cloud, 
  Server, 
  Plus, 
  X, 
  RefreshCw, 
  Settings, 
  Trash2,
  AlertCircle,
  Inbox,
  Clock,
  Save,
  Check
} from 'lucide-react';
import ProcessingStatusCard from '@/components/ProcessingStatusCard';

interface EmailAccount {
  id: string;
  email: string;
  provider: 'gmail' | 'outlook' | 'yahoo' | 'icloud' | 'other';
  displayName?: string;
  isActive: boolean;
  lastSyncAt?: string;  // Matches backend field name
  syncIntervalMinutes: number;  // Matches backend field name
  settings: AccountSettings;
}

interface AccountSettings {
  markAsRead: boolean;
  priorityOnly: boolean;
  includeAttachments: boolean;
  composeReply: boolean;
  replyAction: 'none' | 'draft' | 'auto';
  autoReplyDelay: number;
  summaryFormat: 'brief' | 'detailed' | 'bullets';
}

interface NewAccountForm {
  provider: 'gmail' | 'outlook' | 'yahoo' | 'icloud' | 'other';
  email: string;
  password: string;
  imapHost: string;
  imapPort: number;
  smtpHost: string;
  smtpPort: number;
  displayName: string;
}

const defaultSettings: AccountSettings = {
  markAsRead: false,
  priorityOnly: false,
  includeAttachments: true,
  composeReply: false,
  replyAction: 'none',
  autoReplyDelay: 5,
  summaryFormat: 'brief',
};

const syncIntervalOptions = [
  { value: 1, label: '1 minute' },
  { value: 2, label: '2 minutes' },
  { value: 5, label: '5 minutes' },
  { value: 15, label: '15 minutes' },
  { value: 30, label: '30 minutes' },
  { value: 60, label: '1 hour' },
  { value: 120, label: '2 hours' },
  { value: 360, label: '6 hours' },
  { value: 720, label: '12 hours' },
  { value: 1440, label: '24 hours' },
];

// Provider icon components with gradients
const ProviderIcon = ({ provider, size = 'md' }: { provider: string; size?: 'sm' | 'md' | 'lg' }) => {
  const sizeClasses = {
    sm: 'w-6 h-6',
    md: 'w-8 h-8',
    lg: 'w-10 h-10'
  };
  const iconSize = size === 'sm' ? 16 : size === 'md' ? 20 : 24;

  const iconWrapperClass = `${sizeClasses[size]} rounded-lg flex items-center justify-center`;

  switch (provider) {
    case 'gmail':
      return (
        <div className={`${iconWrapperClass} bg-gradient-to-br from-red-500 to-orange-500`}>
          <Mail size={iconSize} className="text-white" />
        </div>
      );
    case 'outlook':
      return (
        <div className={`${iconWrapperClass} bg-gradient-to-br from-blue-500 to-cyan-500`}>
          <Mail size={iconSize} className="text-white" />
        </div>
      );
    case 'yahoo':
      return (
        <div className={`${iconWrapperClass} bg-gradient-to-br from-purple-500 to-violet-500`}>
          <Mail size={iconSize} className="text-white" />
        </div>
      );
    case 'icloud':
      return (
        <div className={`${iconWrapperClass} bg-gradient-to-br from-sky-400 to-blue-500`}>
          <Cloud size={iconSize} className="text-white" />
        </div>
      );
    default:
      return (
        <div className={`${iconWrapperClass} bg-gradient-to-br from-gray-500 to-slate-600`}>
          <Server size={iconSize} className="text-white" />
        </div>
      );
  }
};

const providerColors: Record<string, string> = {
  gmail: 'from-red-500/20 to-orange-500/20 border-red-500/30',
  outlook: 'from-blue-500/20 to-cyan-500/20 border-blue-500/30',
  yahoo: 'from-purple-500/20 to-violet-500/20 border-purple-500/30',
  icloud: 'from-sky-500/20 to-blue-500/20 border-sky-500/30',
  other: 'from-gray-500/20 to-slate-500/20 border-gray-500/30',
};

// IMAP default settings for providers that don't support OAuth
const imapDefaults: Record<string, { imapHost: string; imapPort: number; smtpHost: string; smtpPort: number }> = {
  yahoo: { imapHost: 'imap.mail.yahoo.com', imapPort: 993, smtpHost: 'smtp.mail.yahoo.com', smtpPort: 587 },
  icloud: { imapHost: 'imap.mail.me.com', imapPort: 993, smtpHost: 'smtp.mail.me.com', smtpPort: 587 },
  outlook: { imapHost: 'outlook.office365.com', imapPort: 993, smtpHost: 'smtp.office365.com', smtpPort: 587 },
};

export default function EmailAccountsPage() {
  const router = useRouter();
  const { isAuthenticated, hasHydrated } = useAuthStore();
  const [accounts, setAccounts] = useState<EmailAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [showImapModal, setShowImapModal] = useState(false);
  const [expandedAccount, setExpandedAccount] = useState<string | null>(null);
  const [syncing, setSyncing] = useState<string | null>(null);
  const [saving, setSaving] = useState<string | null>(null);
  const [pendingSettings, setPendingSettings] = useState<Record<string, Partial<AccountSettings>>>({});
  const [settingsChanged, setSettingsChanged] = useState<Record<string, boolean>>({});

  const [newAccount, setNewAccount] = useState<NewAccountForm>({
    provider: 'gmail',
    email: '',
    password: '',
    imapHost: '',
    imapPort: 993,
    smtpHost: '',
    smtpPort: 587,
    displayName: '',
  });

  useEffect(() => {
    if (!hasHydrated) return;
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }
    fetchAccounts();
  }, [hasHydrated, isAuthenticated, router]);

  const fetchAccounts = async () => {
    try {
      setLoading(true);
      const response = await emailAccountAPI.getAll();
      setAccounts(response.data.accounts || response.data || []);
      setError(null);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load email accounts');
    } finally {
      setLoading(false);
    }
  };

  const handleOAuthConnect = async (provider: string) => {
    // Gmail and Outlook support OAuth
    if (provider === 'gmail' || provider === 'outlook') {
      try {
        const response = await emailAccountAPI.getOAuthUrl(provider);
        if (response.data.url) {
          window.location.href = response.data.url;
        } else {
          throw new Error('OAuth not configured');
        }
      } catch (err: any) {
        const errorMessage = err.response?.data?.message || err.message || `Failed to connect ${provider}`;
        // If OAuth not configured for Outlook, fall back to IMAP
        if (provider === 'outlook' && errorMessage.includes('not configured')) {
          const defaults = imapDefaults[provider] || { imapHost: 'outlook.office365.com', imapPort: 993, smtpHost: 'smtp.office365.com', smtpPort: 587 };
          setNewAccount({
            ...newAccount,
            provider: provider as any,
            ...defaults,
          });
          setShowModal(false);
          setShowImapModal(true);
        } else {
          setError(errorMessage);
        }
      }
    } else {
      // For non-OAuth providers, show IMAP configuration
      const defaults = imapDefaults[provider] || { imapHost: '', imapPort: 993, smtpHost: '', smtpPort: 587 };
      setNewAccount({
        ...newAccount,
        provider: provider as any,
        ...defaults,
      });
      setShowModal(false);
      setShowImapModal(true);
    }
  };

  const handleManualConnect = async () => {
    try {
      setSaving('new');
      await emailAccountAPI.create({
        provider: newAccount.provider,
        email: newAccount.email,
        password: newAccount.password,
        imapHost: newAccount.imapHost,
        imapPort: newAccount.imapPort,
        smtpHost: newAccount.smtpHost,
        smtpPort: newAccount.smtpPort,
        displayName: newAccount.displayName,
        settings: defaultSettings,
      });
      setShowModal(false);
      setShowImapModal(false);
      setNewAccount({
        provider: 'gmail',
        email: '',
        password: '',
        imapHost: '',
        imapPort: 993,
        smtpHost: '',
        smtpPort: 587,
        displayName: '',
      });
      await fetchAccounts();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to connect account');
    } finally {
      setSaving(null);
    }
  };

  const handleSync = async (id: string) => {
    try {
      setSyncing(id);
      await emailAccountAPI.sync(id);
      await fetchAccounts();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Sync failed');
    } finally {
      setSyncing(null);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to remove this email account?')) return;
    try {
      await emailAccountAPI.delete(id);
      await fetchAccounts();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to delete account');
    }
  };

  const handleUpdateSyncInterval = async (id: string, interval: number) => {
    try {
      setSaving(id);
      await emailAccountAPI.update(id, { syncIntervalMinutes: interval });
      setAccounts(accounts.map(acc => 
        acc.id === id ? { ...acc, syncIntervalMinutes: interval } : acc
      ));
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to update sync interval');
    } finally {
      setSaving(null);
    }
  };

  // Buffer settings changes locally without saving immediately
  const handleSettingsChange = (id: string, settings: Partial<AccountSettings>) => {
    const account = accounts.find(a => a.id === id);
    if (!account) return;
    
    // Merge with existing pending changes
    const currentPending = pendingSettings[id] || {};
    const newPending = { ...currentPending, ...settings };
    
    setPendingSettings(prev => ({ ...prev, [id]: newPending }));
    setSettingsChanged(prev => ({ ...prev, [id]: true }));
    
    // Update local state for immediate UI feedback
    setAccounts(accounts.map(acc => 
      acc.id === id ? { ...acc, settings: { ...acc.settings, ...settings } } : acc
    ));
  };

  // Save all pending settings for an account
  const handleSaveSettings = async (id: string) => {
    try {
      setSaving(id);
      const account = accounts.find(a => a.id === id);
      if (!account) return;
      
      const settingsToSave = { ...account.settings, ...(pendingSettings[id] || {}) };
      await emailAccountAPI.updateSettings(id, settingsToSave);
      
      // Clear pending changes after successful save
      setPendingSettings(prev => {
        const newPending = { ...prev };
        delete newPending[id];
        return newPending;
      });
      setSettingsChanged(prev => ({ ...prev, [id]: false }));
      
      // Show success feedback
      setError(null);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to save settings');
    } finally {
      setSaving(null);
    }
  };

  // Legacy function for backward compatibility - now just buffers
  const handleUpdateSettings = (id: string, settings: Partial<AccountSettings>) => {
    handleSettingsChange(id, settings);
  };

  const handleToggleActive = async (id: string, isActive: boolean) => {
    try {
      setSaving(id);
      await emailAccountAPI.update(id, { isActive });
      setAccounts(accounts.map(acc => 
        acc.id === id ? { ...acc, isActive } : acc
      ));
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to update account');
    } finally {
      setSaving(null);
    }
  };

  const formatLastSync = (date?: string) => {
    if (!date) return 'Never';
    const d = new Date(date);
    const now = new Date();
    const diff = now.getTime() - d.getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    return d.toLocaleDateString();
  };

  // IMAP Configuration Modal
  const renderImapModal = () => (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="glass-panel w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          {/* Modal Header */}
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <ProviderIcon provider={newAccount.provider} size="md" />
              <h2 className="text-xl font-bold text-white">
                Configure {newAccount.provider.charAt(0).toUpperCase() + newAccount.provider.slice(1)}
              </h2>
            </div>
            <button
              onClick={() => {
                setShowImapModal(false);
                setShowModal(true);
              }}
              className="text-gray-400 hover:text-white p-1"
            >
              <X size={24} />
            </button>
          </div>

          <p className="text-gray-400 text-sm mb-6">
            {`${newAccount.provider.charAt(0).toUpperCase() + newAccount.provider.slice(1)} requires IMAP configuration. You'll need to generate an app-specific password.`}
          </p>

          {/* IMAP Form */}
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">
                Display Name
              </label>
              <input
                type="text"
                value={newAccount.displayName}
                onChange={(e) => setNewAccount({ ...newAccount, displayName: e.target.value })}
                placeholder="Personal Email"
                className="glass-input"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">
                Email Address
              </label>
              <input
                type="email"
                value={newAccount.email}
                onChange={(e) => setNewAccount({ ...newAccount, email: e.target.value })}
                placeholder="you@example.com"
                className="glass-input"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">
                App Password
              </label>
              <input
                type="password"
                value={newAccount.password}
                onChange={(e) => setNewAccount({ ...newAccount, password: e.target.value })}
                placeholder="••••••••••••••••"
                className="glass-input"
              />
              <p className="text-xs text-gray-500 mt-1">
                Generate an app-specific password from your email provider's security settings
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">
                  IMAP Host
                </label>
                <input
                  type="text"
                  value={newAccount.imapHost}
                  onChange={(e) => setNewAccount({ ...newAccount, imapHost: e.target.value })}
                  placeholder="imap.example.com"
                  className="glass-input"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">
                  IMAP Port
                </label>
                <input
                  type="number"
                  value={newAccount.imapPort}
                  onChange={(e) => setNewAccount({ ...newAccount, imapPort: Number(e.target.value) })}
                  className="glass-input"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">
                  SMTP Host
                </label>
                <input
                  type="text"
                  value={newAccount.smtpHost}
                  onChange={(e) => setNewAccount({ ...newAccount, smtpHost: e.target.value })}
                  placeholder="smtp.example.com"
                  className="glass-input"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">
                  SMTP Port
                </label>
                <input
                  type="number"
                  value={newAccount.smtpPort}
                  onChange={(e) => setNewAccount({ ...newAccount, smtpPort: Number(e.target.value) })}
                  className="glass-input"
                />
              </div>
            </div>

            <button
              onClick={handleManualConnect}
              disabled={saving === 'new' || !newAccount.email || !newAccount.password}
              className="glass-button-primary w-full py-3 mt-4 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {saving === 'new' ? (
                <>
                  <RefreshCw size={18} className="animate-spin" />
                  Connecting...
                </>
              ) : (
                <>
                  <Mail size={18} />
                  Connect Account
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  // Show loading while hydrating or loading data
  if (!hasHydrated || loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-center">
          <RefreshCw className="w-10 h-10 animate-spin text-cyan-400 mx-auto mb-4" />
          <p className="text-gray-400">Loading email accounts...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      <div className="p-6 max-w-6xl mx-auto">
        {/* Back Button */}
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2 text-gray-400 hover:text-white transition-colors mb-6"
        >
          <ArrowLeft size={20} />
          Back
        </Link>

        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-white mb-2">Email Accounts</h1>
            <p className="text-gray-400">Connect and manage your email accounts</p>
          </div>
          <button
            onClick={() => setShowModal(true)}
            className="glass-button-primary flex items-center gap-2"
          >
            <Plus size={20} />
            Connect Account
          </button>
        </div>

        {/* Error Banner */}
        {error && (
          <div className="glass-panel border-red-500/50 bg-red-500/10 p-4 mb-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <AlertCircle size={20} className="text-red-400" />
                <p className="text-red-400">{error}</p>
              </div>
              <button onClick={() => setError(null)} className="text-red-400 hover:text-red-300">
                <X size={20} />
              </button>
            </div>
          </div>
        )}

        {/* Loading State */}
        {loading ? (
          <div className="glass-panel p-12 text-center">
            <div className="animate-spin w-12 h-12 border-4 border-purple-500/30 border-t-purple-500 rounded-full mx-auto mb-4"></div>
            <p className="text-gray-400">Loading email accounts...</p>
          </div>
        ) : accounts.length === 0 ? (
          /* Empty State */
          <div className="glass-panel p-12 text-center">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center mx-auto mb-4">
              <Inbox size={32} className="text-white" />
            </div>
            <h2 className="text-xl font-semibold text-white mb-2">No Email Accounts Connected</h2>
            <p className="text-gray-400 mb-6">Connect your email accounts to start receiving AI-powered summaries</p>
            <button
              onClick={() => setShowModal(true)}
              className="glass-button-primary"
            >
              Connect Your First Account
            </button>
          </div>
        ) : (
          /* Accounts List */
          <div className="space-y-4">
            {accounts.map((account) => (
              <div
                key={account.id}
                className={`glass-panel bg-gradient-to-r ${providerColors[account.provider]} transition-all duration-300`}
              >
                {/* Account Header */}
                <div className="p-5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <ProviderIcon provider={account.provider} size="lg" />
                      <div>
                        <h3 className="text-lg font-semibold text-white">
                          {account.displayName || account.email}
                        </h3>
                        <p className="text-sm text-gray-400">
                          {account.provider.charAt(0).toUpperCase() + account.provider.slice(1)} • 
                          <Clock size={12} className="inline ml-1" /> {formatLastSync(account.lastSyncAt)}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      {/* Active Toggle */}
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          checked={account.isActive}
                          onChange={(e) => handleToggleActive(account.id, e.target.checked)}
                          className="sr-only peer"
                        />
                        <div className="w-11 h-6 bg-gray-700 rounded-full peer peer-checked:bg-purple-600 transition-colors after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-full"></div>
                      </label>
                      
                      {/* Sync Button */}
                      <button
                        onClick={() => handleSync(account.id)}
                        disabled={syncing === account.id}
                        className="glass-button p-2"
                        title="Sync now"
                      >
                        <RefreshCw size={18} className={`text-gray-300 ${syncing === account.id ? 'animate-spin' : ''}`} />
                      </button>
                      
                      {/* Expand Button */}
                      <button
                        onClick={() => setExpandedAccount(expandedAccount === account.id ? null : account.id)}
                        className="glass-button p-2"
                        title="Settings"
                      >
                        <Settings size={18} className="text-gray-300" />
                      </button>
                      
                      {/* Delete Button */}
                      <button
                        onClick={() => handleDelete(account.id)}
                        className="glass-button p-2 hover:bg-red-500/20"
                        title="Remove account"
                      >
                        <Trash2 size={18} className="text-gray-300" />
                      </button>
                    </div>
                  </div>

                  {/* Sync Interval Selector */}
                  <div className="mt-4 flex items-center gap-3">
                    <label className="text-sm text-gray-400">Sync every:</label>
                    <select
                      value={account.syncIntervalMinutes}
                      onChange={(e) => handleUpdateSyncInterval(account.id, Number(e.target.value))}
                      className="glass-select text-sm py-1 px-3 w-auto"
                      disabled={saving === account.id}
                    >
                      {syncIntervalOptions.map(opt => (
                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                      ))}
                    </select>
                    {saving === account.id && (
                      <span className="text-purple-400 text-sm animate-pulse">Saving...</span>
                    )}
                  </div>
                </div>

                {/* Expanded Settings */}
                {expandedAccount === account.id && (
                  <div className="border-t border-white/10 p-5 bg-black/20">
                    <h4 className="text-sm font-semibold text-white mb-4 uppercase tracking-wide">
                      Account Settings
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {/* Mark as Read */}
                      <div className="flex items-center justify-between">
                        <label className="text-sm text-gray-300">Mark as Read</label>
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input
                            type="checkbox"
                            checked={account.settings?.markAsRead ?? false}
                            onChange={(e) => handleUpdateSettings(account.id, { markAsRead: e.target.checked })}
                            className="sr-only peer"
                          />
                          <div className="w-11 h-6 bg-gray-700 rounded-full peer peer-checked:bg-purple-600 transition-colors after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-full"></div>
                        </label>
                      </div>

                      {/* Priority Only */}
                      <div className="flex items-center justify-between">
                        <label className="text-sm text-gray-300">Priority Only</label>
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input
                            type="checkbox"
                            checked={account.settings?.priorityOnly ?? false}
                            onChange={(e) => handleUpdateSettings(account.id, { priorityOnly: e.target.checked })}
                            className="sr-only peer"
                          />
                          <div className="w-11 h-6 bg-gray-700 rounded-full peer peer-checked:bg-purple-600 transition-colors after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-full"></div>
                        </label>
                      </div>

                      {/* Include Attachments */}
                      <div className="flex items-center justify-between">
                        <label className="text-sm text-gray-300">Include Attachments</label>
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input
                            type="checkbox"
                            checked={account.settings?.includeAttachments ?? true}
                            onChange={(e) => handleUpdateSettings(account.id, { includeAttachments: e.target.checked })}
                            className="sr-only peer"
                          />
                          <div className="w-11 h-6 bg-gray-700 rounded-full peer peer-checked:bg-purple-600 transition-colors after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-full"></div>
                        </label>
                      </div>

                      {/* Compose Reply */}
                      <div className="flex items-center justify-between">
                        <label className="text-sm text-gray-300">Compose Reply</label>
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input
                            type="checkbox"
                            checked={account.settings?.composeReply ?? false}
                            onChange={(e) => handleUpdateSettings(account.id, { composeReply: e.target.checked })}
                            className="sr-only peer"
                          />
                          <div className="w-11 h-6 bg-gray-700 rounded-full peer peer-checked:bg-purple-600 transition-colors after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-full"></div>
                        </label>
                      </div>

                      {/* Reply Action */}
                      <div className="flex items-center justify-between">
                        <label className="text-sm text-gray-300">Reply Action</label>
                        <select
                          value={account.settings?.replyAction ?? 'none'}
                          onChange={(e) => handleUpdateSettings(account.id, { replyAction: e.target.value as any })}
                          className="glass-select text-sm py-1 px-3"
                        >
                          <option value="none">None</option>
                          <option value="draft">Save as Draft</option>
                          <option value="auto">Auto Reply</option>
                        </select>
                      </div>

                      {/* Auto Reply Delay */}
                      {account.settings?.replyAction === 'auto' && (
                        <div className="flex items-center justify-between">
                          <label className="text-sm text-gray-300">Auto Reply Delay (min)</label>
                          <input
                            type="number"
                            min="0"
                            max="60"
                            value={account.settings?.autoReplyDelay ?? 5}
                            onChange={(e) => handleUpdateSettings(account.id, { autoReplyDelay: Number(e.target.value) })}
                            className="glass-input-sm w-20 text-center"
                          />
                        </div>
                      )}

                      {/* Summary Format */}
                      <div className="flex items-center justify-between">
                        <label className="text-sm text-gray-300">Summary Format</label>
                        <select
                          value={account.settings?.summaryFormat ?? 'brief'}
                          onChange={(e) => handleUpdateSettings(account.id, { summaryFormat: e.target.value as any })}
                          className="glass-select text-sm py-1 px-3"
                        >
                          <option value="brief">Brief</option>
                          <option value="detailed">Detailed</option>
                          <option value="bullets">Bullet Points</option>
                        </select>
                      </div>
                    </div>

                    {/* Save Settings Button */}
                    <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-4">
                      <div className="text-sm text-gray-400">
                        {settingsChanged[account.id] ? (
                          <span className="text-yellow-400">⚠️ You have unsaved changes</span>
                        ) : (
                          <span className="text-green-400">✓ Settings saved</span>
                        )}
                      </div>
                      <button
                        onClick={() => handleSaveSettings(account.id)}
                        disabled={saving === account.id || !settingsChanged[account.id]}
                        className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-all ${
                          settingsChanged[account.id]
                            ? 'bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white'
                            : 'bg-gray-700 text-gray-400 cursor-not-allowed'
                        }`}
                      >
                        {saving === account.id ? (
                          <>
                            <RefreshCw size={16} className="animate-spin" />
                            Saving...
                          </>
                        ) : settingsChanged[account.id] ? (
                          <>
                            <Save size={16} />
                            Save Settings
                          </>
                        ) : (
                          <>
                            <Check size={16} />
                            Saved
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Email Processing Status */}
        <div className="mt-8">
          <ProcessingStatusCard />
        </div>

        {/* Connect Account Modal */}
        {showModal && (
          <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="glass-panel w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              {/* Modal Header */}
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold text-white">Connect Email Account</h2>
                <button
                  onClick={() => setShowModal(false)}
                  className="text-gray-400 hover:text-white p-1"
                >
                  <X size={24} />
                </button>
              </div>

              {/* Provider Selection */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-300 mb-3">
                  Select Provider
                </label>
                <div className="grid grid-cols-5 gap-2">
                  {(['gmail', 'outlook', 'yahoo', 'icloud', 'other'] as const).map((provider) => (
                    <button
                      key={provider}
                      onClick={() => setNewAccount({ ...newAccount, provider })}
                      className={`glass-button p-4 flex flex-col items-center gap-2 transition-all ${
                        newAccount.provider === provider
                          ? 'ring-2 ring-purple-500 bg-purple-500/20'
                          : ''
                      }`}
                    >
                      <ProviderIcon provider={provider} size="md" />
                      <span className="text-xs text-gray-300 capitalize">{provider}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Gmail - OAuth */}
              {newAccount.provider === 'gmail' && (
                <div className="text-center py-6">
                  <p className="text-gray-400 mb-6">
                    Click below to securely connect your Gmail account via OAuth
                  </p>
                  <button
                    onClick={() => handleOAuthConnect('gmail')}
                    className="glass-button-primary w-full py-3 text-lg flex items-center justify-center gap-2"
                  >
                    <Mail size={20} />
                    Connect with Gmail
                  </button>
                </div>
              )}

              {/* Outlook - OAuth or IMAP Configuration */}
              {newAccount.provider === 'outlook' && (
                <div className="text-center py-6">
                  <div className="bg-cyan-500/10 border border-cyan-500/30 rounded-xl p-4 mb-6">
                    <p className="text-cyan-300 text-sm">
                      Connect with Microsoft OAuth for secure access, or use IMAP if OAuth is not configured.
                    </p>
                  </div>
                  <button
                    onClick={() => handleOAuthConnect(newAccount.provider)}
                    className="glass-button-primary w-full py-3 text-lg flex items-center justify-center gap-2"
                  >
                    <Mail size={20} />
                    Connect with Microsoft
                  </button>
                </div>
              )}

              {/* Yahoo, iCloud - IMAP Configuration */}
              {['yahoo', 'icloud'].includes(newAccount.provider) && (
                <div className="text-center py-6">
                  <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-4 mb-6">
                    <p className="text-amber-300 text-sm">
                      {`${newAccount.provider.charAt(0).toUpperCase() + newAccount.provider.slice(1)} doesn't support OAuth. Please configure via IMAP.`}
                    </p>
                  </div>
                  <button
                    onClick={() => handleOAuthConnect(newAccount.provider)}
                    className="glass-button-primary w-full py-3 text-lg flex items-center justify-center gap-2"
                  >
                    <Settings size={20} />
                    Configure {newAccount.provider.charAt(0).toUpperCase() + newAccount.provider.slice(1)} via IMAP
                  </button>
                </div>
              )}

              {/* Other - Manual IMAP Setup */}
              {newAccount.provider === 'other' && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1">
                      Display Name
                    </label>
                    <input
                      type="text"
                      value={newAccount.displayName}
                      onChange={(e) => setNewAccount({ ...newAccount, displayName: e.target.value })}
                      placeholder="Work Email"
                      className="glass-input"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1">
                      Email Address
                    </label>
                    <input
                      type="email"
                      value={newAccount.email}
                      onChange={(e) => setNewAccount({ ...newAccount, email: e.target.value })}
                      placeholder="you@example.com"
                      className="glass-input"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1">
                      Password / App Password
                    </label>
                    <input
                      type="password"
                      value={newAccount.password}
                      onChange={(e) => setNewAccount({ ...newAccount, password: e.target.value })}
                      placeholder="••••••••"
                      className="glass-input"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-1">
                        IMAP Host
                      </label>
                      <input
                        type="text"
                        value={newAccount.imapHost}
                        onChange={(e) => setNewAccount({ ...newAccount, imapHost: e.target.value })}
                        placeholder="imap.example.com"
                        className="glass-input"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-1">
                        IMAP Port
                      </label>
                      <input
                        type="number"
                        value={newAccount.imapPort}
                        onChange={(e) => setNewAccount({ ...newAccount, imapPort: Number(e.target.value) })}
                        className="glass-input"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-1">
                        SMTP Host
                      </label>
                      <input
                        type="text"
                        value={newAccount.smtpHost}
                        onChange={(e) => setNewAccount({ ...newAccount, smtpHost: e.target.value })}
                        placeholder="smtp.example.com"
                        className="glass-input"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-1">
                        SMTP Port
                      </label>
                      <input
                        type="number"
                        value={newAccount.smtpPort}
                        onChange={(e) => setNewAccount({ ...newAccount, smtpPort: Number(e.target.value) })}
                        className="glass-input"
                      />
                    </div>
                  </div>

                  <button
                    onClick={handleManualConnect}
                    disabled={saving === 'new' || !newAccount.email || !newAccount.password}
                    className="glass-button-primary w-full py-3 mt-4 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                  >
                    {saving === 'new' ? (
                      <>
                        <RefreshCw size={18} className="animate-spin" />
                        Connecting...
                      </>
                    ) : (
                      <>
                        <Server size={18} />
                        Connect Account
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* IMAP Configuration Modal */}
      {showImapModal && renderImapModal()}
      </div>
    </div>
  );
}
