'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/authStore';
import { userAPI, emailAccountAPI } from '@/lib/api';
import { 
  ArrowLeft, Settings, User, Bell, Shield, Clock, 
  Globe, Save, Loader2, Trash2, AlertTriangle, Moon, Sun
} from 'lucide-react';
import toast from 'react-hot-toast';
import ProcessingStatusCard from '@/components/ProcessingStatusCard';

export default function SettingsPage() {
  const router = useRouter();
  const { isAuthenticated, hasHydrated, user, logout } = useAuthStore();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [primaryEmailAccountId, setPrimaryEmailAccountId] = useState<string | null>(null);
  
  const [settings, setSettings] = useState({
    name: '',
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    emailCheckInterval: 60,
    summaryLength: 'medium' as 'short' | 'medium' | 'long',
    language: 'en',
    notificationsEnabled: true,
    darkMode: true,
  });

  useEffect(() => {
    if (!hasHydrated) return;
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }
    loadSettings();
  }, [isAuthenticated, hasHydrated, router]);

  const loadSettings = async () => {
    try {
      // Load user profile
      const response = await userAPI.getProfile();
      const profile = response.data?.user;
      
      // Load email accounts to get sync interval
      let emailCheckInterval = 60;
      try {
        const accountsResponse = await emailAccountAPI.getAll();
        if (accountsResponse.data?.accounts && accountsResponse.data.accounts.length > 0) {
          const primaryAccount = accountsResponse.data.accounts[0];
          setPrimaryEmailAccountId(primaryAccount.id);
          emailCheckInterval = primaryAccount.syncIntervalMinutes || 60;
        }
      } catch (err) {
        console.error('Failed to load email accounts:', err);
      }
      
      if (profile) {
        setSettings({
          name: profile.name || '',
          timezone: profile.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone,
          emailCheckInterval: emailCheckInterval,
          summaryLength: profile.preferences?.summaryLength || 'medium',
          language: profile.preferences?.language || 'en',
          notificationsEnabled: profile.notificationsEnabled ?? true,
          darkMode: true,
        });
      }
    } catch (error) {
      console.error('Failed to load settings:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      // Update user profile
      await userAPI.updateProfile({
        name: settings.name,
        timezone: settings.timezone,
        notificationsEnabled: settings.notificationsEnabled,
        preferences: {
          summaryLength: settings.summaryLength,
          language: settings.language,
        },
      });
      
      // Update email account sync interval if we have one
      if (primaryEmailAccountId) {
        try {
          await emailAccountAPI.update(primaryEmailAccountId, {
            syncIntervalMinutes: settings.emailCheckInterval,
          });
        } catch (err) {
          console.error('Failed to update email account sync interval:', err);
        }
      }
      
      toast.success('Settings saved successfully!');
    } catch (error) {
      console.error('Failed to save settings:', error);
      toast.error('Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAccount = async () => {
    setDeleting(true);
    try {
      await userAPI.deleteAccount();
      toast.success('Account deleted successfully');
      logout();
      router.push('/');
    } catch (error) {
      console.error('Failed to delete account:', error);
      toast.error('Failed to delete account');
    } finally {
      setDeleting(false);
      setShowDeleteConfirm(false);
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
              <div className="p-2 bg-gradient-to-r from-gray-500 to-slate-500 rounded-lg">
                <Settings className="w-5 h-5 text-white" />
              </div>
              <h1 className="text-xl font-bold">Settings</h1>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-28 pb-12">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Left Column: Settings */}
          <div className="lg:col-span-2 space-y-8">
            {/* Profile Settings */}
            <div className="p-8 bg-white/5 backdrop-blur-sm rounded-3xl border border-white/10">
              <div className="flex items-center space-x-3 mb-6">
                <User className="w-6 h-6 text-cyan-500" />
                <h2 className="text-xl font-bold">Profile</h2>
              </div>
              
              <div className="space-y-6">
                <div>
                  <label className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-2 block">
                    Display Name
                  </label>
                  <input
                    type="text"
                    className="glass-input"
                    placeholder="Your name"
                    value={settings.name}
                    onChange={(e) => setSettings({ ...settings, name: e.target.value })}
                  />
                </div>

                <div>
                  <label className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-2 block">
                    Email Address
                  </label>
                  <input
                    type="email"
                    className="glass-input opacity-60 cursor-not-allowed"
                    value={user?.email || ''}
                    disabled
                  />
                  <p className="text-xs text-gray-500 mt-2">Email cannot be changed</p>
                </div>
              </div>
            </div>

            {/* Preferences */}
            <div className="p-8 bg-white/5 backdrop-blur-sm rounded-3xl border border-white/10">
              <div className="flex items-center space-x-3 mb-6">
                <Clock className="w-6 h-6 text-purple-500" />
                <h2 className="text-xl font-bold">Preferences</h2>
              </div>
              
              <div className="space-y-6">
                <div>
                  <label className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-2 block">
                    Timezone
                  </label>
                  <select
                    className="glass-select"
                    value={settings.timezone}
                    onChange={(e) => setSettings({ ...settings, timezone: e.target.value })}
                  >
                    <option value="UTC">UTC</option>
                    <option value="America/New_York">Eastern Time (ET)</option>
                    <option value="America/Chicago">Central Time (CT)</option>
                    <option value="America/Denver">Mountain Time (MT)</option>
                    <option value="America/Los_Angeles">Pacific Time (PT)</option>
                    <option value="Europe/London">London (GMT)</option>
                    <option value="Europe/Paris">Paris (CET)</option>
                    <option value="Asia/Tokyo">Tokyo (JST)</option>
                    <option value="Asia/Kolkata">India (IST)</option>
                    <option value="Australia/Sydney">Sydney (AEST)</option>
                  </select>
                </div>

                <div>
                  <label className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-2 block">
                    Email Check Interval
                  </label>
                  <select
                    className="glass-select"
                    value={settings.emailCheckInterval}
                    onChange={(e) => setSettings({ ...settings, emailCheckInterval: parseInt(e.target.value) })}
                  >
                    <option value={5}>Every 5 minutes</option>
                    <option value={15}>Every 15 minutes</option>
                    <option value={30}>Every 30 minutes</option>
                    <option value={60}>Every hour</option>
                    <option value={120}>Every 2 hours</option>
                  </select>
                </div>

                <div>
                  <label className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-2 block">
                    Summary Length
                  </label>
                  <div className="grid grid-cols-3 gap-3">
                    {(['short', 'medium', 'long'] as const).map((length) => (
                      <button
                        key={length}
                        onClick={() => setSettings({ ...settings, summaryLength: length })}
                        className={`p-3 rounded-xl border transition-all capitalize ${
                          settings.summaryLength === length
                            ? 'bg-gradient-to-r from-purple-500/20 to-pink-500/20 border-purple-500/50 text-white'
                            : 'bg-slate-900/50 border-white/5 text-gray-400 hover:text-white hover:border-white/20'
                        }`}
                      >
                        {length}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Notifications */}
            <div className="p-8 bg-white/5 backdrop-blur-sm rounded-3xl border border-white/10">
              <div className="flex items-center space-x-3 mb-6">
                <Bell className="w-6 h-6 text-yellow-500" />
                <h2 className="text-xl font-bold">Notifications</h2>
              </div>
              
              <div className="space-y-4">
                <label className="flex items-center justify-between p-4 bg-slate-900/50 rounded-xl border border-white/5 cursor-pointer hover:bg-slate-900 transition-colors">
                  <div className="flex items-center space-x-3">
                    <Bell className="w-5 h-5 text-cyan-400" />
                    <div>
                      <span className="text-white font-medium block">Enable Notifications</span>
                      <span className="text-xs text-gray-500">Receive email summaries on WhatsApp</span>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.notificationsEnabled}
                    onChange={(e) => setSettings({ ...settings, notificationsEnabled: e.target.checked })}
                    className="w-5 h-5 rounded border-gray-600 text-cyan-600 focus:ring-cyan-500 bg-slate-800"
                  />
                </label>
              </div>
            </div>
          </div>

          {/* Right Column: Actions */}
          <div className="space-y-8">
            {/* Email Processing Status */}
            <ProcessingStatusCard compact />

            {/* Save Button */}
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
              <span>{saving ? 'Saving...' : 'Save Settings'}</span>
            </button>

            {/* Danger Zone */}
            <div className="p-8 bg-red-500/5 backdrop-blur-sm rounded-3xl border border-red-500/20">
              <div className="flex items-center space-x-3 mb-6">
                <AlertTriangle className="w-6 h-6 text-red-500" />
                <h2 className="text-xl font-bold text-red-400">Danger Zone</h2>
              </div>
              
              <p className="text-gray-400 text-sm mb-6">
                Once you delete your account, there is no going back. Please be certain.
              </p>

              {!showDeleteConfirm ? (
                <button
                  onClick={() => setShowDeleteConfirm(true)}
                  className="w-full py-3 bg-red-500/10 hover:bg-red-500/20 text-red-400 font-medium rounded-xl transition-colors border border-red-500/20 hover:border-red-500/40 flex items-center justify-center space-x-2"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Delete Account</span>
                </button>
              ) : (
                <div className="space-y-3">
                  <p className="text-red-400 text-sm font-medium">Are you sure? This cannot be undone!</p>
                  <div className="flex space-x-3">
                    <button
                      onClick={() => setShowDeleteConfirm(false)}
                      className="flex-1 py-3 bg-white/5 hover:bg-white/10 text-white font-medium rounded-xl transition-colors border border-white/10"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleDeleteAccount}
                      disabled={deleting}
                      className="flex-1 py-3 bg-red-500 hover:bg-red-600 text-white font-medium rounded-xl transition-colors flex items-center justify-center space-x-2 disabled:opacity-50"
                    >
                      {deleting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                      <span>{deleting ? 'Deleting...' : 'Confirm'}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
