'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/authStore';
import { whatsappAPI, telegramAPI, notificationPreferencesAPI } from '@/lib/api';
import {
  ArrowLeft,
  Bell,
  Check,
  Clock,
  FileText,
  Loader2,
  Mail,
  MessageCircle,
  Moon,
  Radio,
  RotateCcw,
  Save,
  Send,
  Settings,
  Sliders,
  Star,
  AlertTriangle,
  Volume2,
  Eye,
  Lightbulb,
  BarChart3,
  Ban,
  CheckCircle,
  Trash2,
  X,
  Palmtree,
  FileEdit,
  Gauge
} from 'lucide-react';

interface NotificationSettings {
  // Channels
  whatsappEnabled: boolean;
  telegramEnabled: boolean;
  emailEnabled: boolean;
  
  // Quiet Hours
  quietHoursEnabled: boolean;
  quietHoursStart: string;
  quietHoursEnd: string;
  
  // Urgency Levels
  highUrgencyEnabled: boolean;
  mediumUrgencyEnabled: boolean;
  lowUrgencyEnabled: boolean;
  
  // Frequency
  frequency: 'immediate' | 'hourly' | 'daily';
  
  // Sound
  soundEnabled: boolean;
  soundVolume: number;
  
  // Keywords
  alwaysNotifyKeywords: string[];
  neverNotifyKeywords: string[];
  
  // Importance
  minImportanceScore: number;
  
  // Content Options
  includeDraftResponse: boolean;
  includeAttachmentsInfo: boolean;
  
  // Draft & Auto-Reply Settings
  saveDraftToEmail: boolean;
  autoReplyEnabled: boolean;
  autoReplyDelayMinutes: number;
  
  // Limits
  maxNotificationsPerDay: number;
  
  // Weekend Mode
  weekendModeEnabled: boolean;
  
  // VIP Senders
  vipSenders: string[];
  
  // Template
  notificationTemplate: string;
}

const defaultSettings: NotificationSettings = {
  whatsappEnabled: true,
  telegramEnabled: true,
  emailEnabled: false,
  quietHoursEnabled: false,
  quietHoursStart: '22:00',
  quietHoursEnd: '08:00',
  highUrgencyEnabled: true,
  mediumUrgencyEnabled: true,
  lowUrgencyEnabled: false,
  frequency: 'immediate',
  soundEnabled: true,
  soundVolume: 70,
  alwaysNotifyKeywords: ['urgent', 'critical', 'important'],
  neverNotifyKeywords: ['newsletter', 'unsubscribe', 'promotional'],
  minImportanceScore: 50,
  includeDraftResponse: true,
  includeAttachmentsInfo: true,
  saveDraftToEmail: true,
  autoReplyEnabled: false,
  autoReplyDelayMinutes: 0,
  maxNotificationsPerDay: 100,
  weekendModeEnabled: false,
  vipSenders: [],
  notificationTemplate: '📧 New Email from {{sender}}\n\nSubject: {{subject}}\n\nSummary: {{summary}}\n\nUrgency: {{urgency}}',
};

const templateVariables = [
  { name: '{{sender}}', description: 'Email sender name or address' },
  { name: '{{subject}}', description: 'Email subject line' },
  { name: '{{summary}}', description: 'AI-generated summary' },
  { name: '{{urgency}}', description: 'Urgency level (High/Medium/Low)' },
  { name: '{{date}}', description: 'Date received' },
  { name: '{{time}}', description: 'Time received' },
  { name: '{{attachments}}', description: 'Number of attachments' },
  { name: '{{importance}}', description: 'Importance score (0-100)' },
  { name: '{{draft}}', description: 'Suggested draft response' },
];

export default function NotificationsPage() {
  const router = useRouter();
  const { token, isAuthenticated, hasHydrated } = useAuthStore();
  const [settings, setSettings] = useState<NotificationSettings>(defaultSettings);
  const [loading, setLoading] = useState(true);
  const [newAlwaysKeyword, setNewAlwaysKeyword] = useState('');
  const [newNeverKeyword, setNewNeverKeyword] = useState('');
  const [newVipSender, setNewVipSender] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [saveMessage, setSaveMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [activeTab, setActiveTab] = useState<'channels' | 'rules' | 'template' | 'advanced'>('channels');

  // Load notification preferences on mount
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
      const response = await notificationPreferencesAPI.get();
      if (response.data) {
        // Map backend data to frontend settings
        setSettings(prev => ({
          ...prev,
          notificationTemplate: response.data.notificationTemplate || prev.notificationTemplate,
          minImportanceScore: response.data.minImportanceScore ?? prev.minImportanceScore,
          includeDraftResponse: response.data.includeDraftResponse ?? prev.includeDraftResponse,
          alwaysNotifyKeywords: response.data.notifyOnKeywords || prev.alwaysNotifyKeywords,
          neverNotifyKeywords: response.data.excludeKeywords || prev.neverNotifyKeywords,
          saveDraftToEmail: response.data.saveDraftToEmail ?? prev.saveDraftToEmail,
          autoReplyEnabled: response.data.autoReplyEnabled ?? prev.autoReplyEnabled,
          autoReplyDelayMinutes: response.data.autoReplyDelayMinutes ?? prev.autoReplyDelayMinutes,
        }));
      }
    } catch (error) {
      console.error('Failed to load settings:', error);
    } finally {
      setLoading(false);
    }
  };

  const updateSetting = <K extends keyof NotificationSettings>(key: K, value: NotificationSettings[K]) => {
    setSettings(prev => ({ ...prev, [key]: value }));
  };

  const addAlwaysKeyword = () => {
    if (newAlwaysKeyword.trim() && !settings.alwaysNotifyKeywords.includes(newAlwaysKeyword.trim())) {
      updateSetting('alwaysNotifyKeywords', [...settings.alwaysNotifyKeywords, newAlwaysKeyword.trim()]);
      setNewAlwaysKeyword('');
    }
  };

  const removeAlwaysKeyword = (keyword: string) => {
    updateSetting('alwaysNotifyKeywords', settings.alwaysNotifyKeywords.filter(k => k !== keyword));
  };

  const addNeverKeyword = () => {
    if (newNeverKeyword.trim() && !settings.neverNotifyKeywords.includes(newNeverKeyword.trim())) {
      updateSetting('neverNotifyKeywords', [...settings.neverNotifyKeywords, newNeverKeyword.trim()]);
      setNewNeverKeyword('');
    }
  };

  const removeNeverKeyword = (keyword: string) => {
    updateSetting('neverNotifyKeywords', settings.neverNotifyKeywords.filter(k => k !== keyword));
  };

  const addVipSender = () => {
    if (newVipSender.trim() && !settings.vipSenders.includes(newVipSender.trim())) {
      updateSetting('vipSenders', [...settings.vipSenders, newVipSender.trim()]);
      setNewVipSender('');
    }
  };

  const removeVipSender = (sender: string) => {
    updateSetting('vipSenders', settings.vipSenders.filter(s => s !== sender));
  };

  const handleSave = async () => {
    setIsSaving(true);
    setSaveMessage(null);
    try {
      // Save notification preferences to the API
      await notificationPreferencesAPI.update({
        notificationTemplate: settings.notificationTemplate,
        minImportanceScore: settings.minImportanceScore,
        includeDraftResponse: settings.includeDraftResponse,
        notifyOnKeywords: settings.alwaysNotifyKeywords,
        excludeKeywords: settings.neverNotifyKeywords,
        notifyOnPriorityOnly: settings.highUrgencyEnabled && !settings.lowUrgencyEnabled,
        saveDraftToEmail: settings.saveDraftToEmail,
        autoReplyEnabled: settings.autoReplyEnabled,
        autoReplyDelayMinutes: settings.autoReplyDelayMinutes,
        customFields: {
          quietHoursEnabled: settings.quietHoursEnabled,
          quietHoursStart: settings.quietHoursStart,
          quietHoursEnd: settings.quietHoursEnd,
          frequency: settings.frequency,
          weekendModeEnabled: settings.weekendModeEnabled,
          maxNotificationsPerDay: settings.maxNotificationsPerDay,
          vipSenders: settings.vipSenders,
          urgencyLevels: {
            high: settings.highUrgencyEnabled,
            medium: settings.mediumUrgencyEnabled,
            low: settings.lowUrgencyEnabled,
          },
        },
      });
      setSaveMessage({ type: 'success', text: 'Notification settings saved successfully!' });
    } catch (error: any) {
      console.error('Failed to save settings:', error);
      setSaveMessage({ type: 'error', text: error.response?.data?.error || 'Failed to save settings. Please try again.' });
    } finally {
      setIsSaving(false);
    }
  };

  const handleTestNotification = async () => {
    setIsTesting(true);
    setSaveMessage(null);
    try {
      const results: string[] = [];
      const errors: string[] = [];

      if (settings.whatsappEnabled) {
        try {
          await whatsappAPI.sendTest('Test notification from EmailFlow');
          results.push('WhatsApp');
        } catch (err) {
          errors.push('WhatsApp');
        }
      }

      if (settings.telegramEnabled) {
        try {
          await telegramAPI.test();
          results.push('Telegram');
        } catch (err) {
          errors.push('Telegram');
        }
      }

      if (results.length === 0 && errors.length === 0) {
        setSaveMessage({ type: 'error', text: 'No notification channels are enabled.' });
      } else if (errors.length === 0) {
        setSaveMessage({ type: 'success', text: `Test notification sent successfully via ${results.join(' and ')}!` });
      } else if (results.length === 0) {
        setSaveMessage({ type: 'error', text: `Failed to send test notification via ${errors.join(' and ')}.` });
      } else {
        setSaveMessage({ type: 'success', text: `Sent via ${results.join(', ')}. Failed: ${errors.join(', ')}.` });
      }
    } catch (error) {
      setSaveMessage({ type: 'error', text: 'Failed to send test notification.' });
    } finally {
      setIsTesting(false);
    }
  };

  const getPreviewNotification = () => {
    return settings.notificationTemplate
      .replace('{{sender}}', 'John Doe')
      .replace('{{subject}}', 'Q4 Report Review Required')
      .replace('{{summary}}', 'Quarterly financial report needs your approval by Friday.')
      .replace('{{urgency}}', 'High')
      .replace('{{date}}', new Date().toLocaleDateString())
      .replace('{{time}}', new Date().toLocaleTimeString())
      .replace('{{attachments}}', '2')
      .replace('{{importance}}', '85')
      .replace('{{draft}}', 'Thank you for sending the Q4 report. I will review it and provide feedback by Thursday.');
  };

  if (loading || !hasHydrated) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <Loader2 className="w-10 h-10 animate-spin text-cyan-500" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 p-6">
      <div className="max-w-6xl mx-auto">
        {/* Back Button */}
        <button
          onClick={() => router.push('/dashboard')}
          className="flex items-center space-x-2 text-gray-400 hover:text-white transition-colors group mb-6"
        >
          <ArrowLeft className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
          <span>Back</span>
        </button>

        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-white mb-2">Notification Settings</h1>
            <p className="text-gray-400">Configure how and when you receive notifications about your emails</p>
          </div>
          <div className="flex gap-3">
            <button
              onClick={handleTestNotification}
              disabled={isTesting}
              className="glass-button flex items-center gap-2"
            >
              {isTesting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Sending...
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  Send Test Notification
                </>
              )}
            </button>
            <button
              onClick={handleSave}
              disabled={isSaving}
              className="glass-button-primary flex items-center gap-2"
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  Save Settings
                </>
              )}
            </button>
          </div>
        </div>

        {/* Save Message */}
        {saveMessage && (
          <div className={`mb-6 p-4 rounded-lg ${saveMessage.type === 'success' ? 'bg-green-500/20 border border-green-500/50 text-green-400' : 'bg-red-500/20 border border-red-500/50 text-red-400'}`}>
            {saveMessage.text}
          </div>
        )}

        {/* Tabs */}
        <div className="flex gap-2 mb-6">
          {[
            { id: 'channels', label: 'Channels & Timing', icon: Radio },
            { id: 'rules', label: 'Rules & Filters', icon: Settings },
            { id: 'template', label: 'Template', icon: FileEdit },
            { id: 'advanced', label: 'Advanced', icon: Sliders },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              className={`px-4 py-2 rounded-lg font-medium transition-all flex items-center gap-2 ${
                activeTab === tab.id
                  ? 'bg-purple-600 text-white'
                  : 'glass-button text-gray-400 hover:text-white'
              }`}
            >
              <tab.icon className="w-4 h-4" />
              {tab.label}
            </button>
          ))}
        </div>

        {/* Channels & Timing Tab */}
        {activeTab === 'channels' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Notification Channels */}
            <div className="glass-panel p-6">
              <h2 className="text-xl font-semibold text-white mb-4 flex items-center gap-2">
                <Bell className="w-6 h-6 text-purple-400" />
                Notification Channels
              </h2>
              <div className="space-y-4">
                <label className="flex items-center justify-between p-3 rounded-lg bg-white/5 hover:bg-white/10 transition-colors cursor-pointer">
                  <div className="flex items-center gap-3">
                    <MessageCircle className="w-6 h-6 text-green-400" />
                    <div>
                      <p className="text-white font-medium">WhatsApp</p>
                      <p className="text-gray-400 text-sm">Receive notifications via WhatsApp</p>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.whatsappEnabled}
                    onChange={e => updateSetting('whatsappEnabled', e.target.checked)}
                    className="glass-checkbox"
                  />
                </label>
                <label className="flex items-center justify-between p-3 rounded-lg bg-white/5 hover:bg-white/10 transition-colors cursor-pointer">
                  <div className="flex items-center gap-3">
                    <Send className="w-6 h-6 text-blue-400" />
                    <div>
                      <p className="text-white font-medium">Telegram</p>
                      <p className="text-gray-400 text-sm">Receive notifications via Telegram</p>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.telegramEnabled}
                    onChange={e => updateSetting('telegramEnabled', e.target.checked)}
                    className="glass-checkbox"
                  />
                </label>
                <label className="flex items-center justify-between p-3 rounded-lg bg-white/5 hover:bg-white/10 transition-colors cursor-pointer">
                  <div className="flex items-center gap-3">
                    <Mail className="w-6 h-6 text-purple-400" />
                    <div>
                      <p className="text-white font-medium">Email</p>
                      <p className="text-gray-400 text-sm">Receive notifications via Email</p>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.emailEnabled}
                    onChange={e => updateSetting('emailEnabled', e.target.checked)}
                    className="glass-checkbox"
                  />
                </label>
              </div>
            </div>

            {/* Notification Frequency */}
            <div className="glass-panel p-6">
              <h2 className="text-xl font-semibold text-white mb-4 flex items-center gap-2">
                <Clock className="w-6 h-6 text-purple-400" />
                Notification Frequency
              </h2>
              <div className="space-y-3">
                {[
                  { value: 'immediate', label: 'Immediate', desc: 'Get notified as soon as emails arrive' },
                  { value: 'hourly', label: 'Batched Hourly', desc: 'Receive a summary every hour' },
                  { value: 'daily', label: 'Daily Digest', desc: 'Get a daily summary of all emails' },
                ].map(option => (
                  <label
                    key={option.value}
                    className={`flex items-center p-3 rounded-lg cursor-pointer transition-all ${
                      settings.frequency === option.value
                        ? 'bg-purple-600/30 border border-purple-500/50'
                        : 'bg-white/5 hover:bg-white/10'
                    }`}
                  >
                    <input
                      type="radio"
                      name="frequency"
                      value={option.value}
                      checked={settings.frequency === option.value}
                      onChange={e => updateSetting('frequency', e.target.value as NotificationSettings['frequency'])}
                      className="sr-only"
                    />
                    <div className={`w-4 h-4 rounded-full border-2 mr-3 flex items-center justify-center ${
                      settings.frequency === option.value ? 'border-purple-500' : 'border-gray-500'
                    }`}>
                      {settings.frequency === option.value && (
                        <div className="w-2 h-2 rounded-full bg-purple-500" />
                      )}
                    </div>
                    <div>
                      <p className="text-white font-medium">{option.label}</p>
                      <p className="text-gray-400 text-sm">{option.desc}</p>
                    </div>
                  </label>
                ))}
              </div>
            </div>

            {/* Quiet Hours */}
            <div className="glass-panel p-6">
              <h2 className="text-xl font-semibold text-white mb-4 flex items-center gap-2">
                <Moon className="w-6 h-6 text-purple-400" />
                Quiet Hours
              </h2>
              <label className="flex items-center justify-between mb-4 p-3 rounded-lg bg-white/5 cursor-pointer">
                <div>
                  <p className="text-white font-medium">Enable Quiet Hours</p>
                  <p className="text-gray-400 text-sm">Pause notifications during specific hours</p>
                </div>
                <input
                  type="checkbox"
                  checked={settings.quietHoursEnabled}
                  onChange={e => updateSetting('quietHoursEnabled', e.target.checked)}
                  className="glass-checkbox"
                />
              </label>
              {settings.quietHoursEnabled && (
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-gray-400 text-sm mb-2">Start Time</label>
                    <input
                      type="time"
                      value={settings.quietHoursStart}
                      onChange={e => updateSetting('quietHoursStart', e.target.value)}
                      className="glass-input w-full"
                    />
                  </div>
                  <div>
                    <label className="block text-gray-400 text-sm mb-2">End Time</label>
                    <input
                      type="time"
                      value={settings.quietHoursEnd}
                      onChange={e => updateSetting('quietHoursEnd', e.target.value)}
                      className="glass-input w-full"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Sound Settings */}
            <div className="glass-panel p-6">
              <h2 className="text-xl font-semibold text-white mb-4 flex items-center gap-2">
                <Volume2 className="w-6 h-6 text-purple-400" />
                Sound Settings
              </h2>
              <label className="flex items-center justify-between mb-4 p-3 rounded-lg bg-white/5 cursor-pointer">
                <div>
                  <p className="text-white font-medium">Enable Sound</p>
                  <p className="text-gray-400 text-sm">Play a sound when notifications arrive</p>
                </div>
                <input
                  type="checkbox"
                  checked={settings.soundEnabled}
                  onChange={e => updateSetting('soundEnabled', e.target.checked)}
                  className="glass-checkbox"
                />
              </label>
              {settings.soundEnabled && (
                <div>
                  <label className="block text-gray-400 text-sm mb-2">Volume: {settings.soundVolume}%</label>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={settings.soundVolume}
                    onChange={e => updateSetting('soundVolume', parseInt(e.target.value))}
                    className="w-full accent-purple-500"
                  />
                </div>
              )}
            </div>

            {/* Urgency Levels */}
            <div className="glass-panel p-6 lg:col-span-2">
              <h2 className="text-xl font-semibold text-white mb-4 flex items-center gap-2">
                <AlertTriangle className="w-6 h-6 text-purple-400" />
                Urgency Levels
              </h2>
              <p className="text-gray-400 mb-4">Choose which urgency levels should trigger notifications</p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <label className={`flex items-center justify-between p-4 rounded-lg cursor-pointer transition-all ${
                  settings.highUrgencyEnabled ? 'bg-red-500/20 border border-red-500/50' : 'bg-white/5'
                }`}>
                  <div className="flex items-center gap-3">
                    <span className="w-3 h-3 rounded-full bg-red-500" />
                    <div>
                      <p className="text-white font-medium">High Urgency</p>
                      <p className="text-gray-400 text-sm">Critical emails</p>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.highUrgencyEnabled}
                    onChange={e => updateSetting('highUrgencyEnabled', e.target.checked)}
                    className="glass-checkbox"
                  />
                </label>
                <label className={`flex items-center justify-between p-4 rounded-lg cursor-pointer transition-all ${
                  settings.mediumUrgencyEnabled ? 'bg-yellow-500/20 border border-yellow-500/50' : 'bg-white/5'
                }`}>
                  <div className="flex items-center gap-3">
                    <span className="w-3 h-3 rounded-full bg-yellow-500" />
                    <div>
                      <p className="text-white font-medium">Medium Urgency</p>
                      <p className="text-gray-400 text-sm">Important emails</p>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.mediumUrgencyEnabled}
                    onChange={e => updateSetting('mediumUrgencyEnabled', e.target.checked)}
                    className="glass-checkbox"
                  />
                </label>
                <label className={`flex items-center justify-between p-4 rounded-lg cursor-pointer transition-all ${
                  settings.lowUrgencyEnabled ? 'bg-green-500/20 border border-green-500/50' : 'bg-white/5'
                }`}>
                  <div className="flex items-center gap-3">
                    <span className="w-3 h-3 rounded-full bg-green-500" />
                    <div>
                      <p className="text-white font-medium">Low Urgency</p>
                      <p className="text-gray-400 text-sm">Regular emails</p>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.lowUrgencyEnabled}
                    onChange={e => updateSetting('lowUrgencyEnabled', e.target.checked)}
                    className="glass-checkbox"
                  />
                </label>
              </div>
            </div>
          </div>
        )}

        {/* Rules & Filters Tab */}
        {activeTab === 'rules' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Always Notify Keywords */}
            <div className="glass-panel p-6">
              <h2 className="text-xl font-semibold text-white mb-4 flex items-center gap-2">
                <CheckCircle className="w-6 h-6 text-green-400" />
                Always Notify Keywords
              </h2>
              <p className="text-gray-400 mb-4">Emails containing these keywords will always trigger a notification</p>
              <div className="flex gap-2 mb-4">
                <input
                  type="text"
                  value={newAlwaysKeyword}
                  onChange={e => setNewAlwaysKeyword(e.target.value)}
                  onKeyPress={e => e.key === 'Enter' && addAlwaysKeyword()}
                  placeholder="Add keyword..."
                  className="glass-input flex-1"
                />
                <button onClick={addAlwaysKeyword} className="glass-button-primary px-4">
                  Add
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {settings.alwaysNotifyKeywords.map(keyword => (
                  <span
                    key={keyword}
                    className="inline-flex items-center gap-1 px-3 py-1 bg-green-500/20 border border-green-500/50 rounded-full text-green-400"
                  >
                    {keyword}
                    <button onClick={() => removeAlwaysKeyword(keyword)} className="hover:text-white">
                      <X className="w-4 h-4" />
                    </button>
                  </span>
                ))}
              </div>
            </div>

            {/* Never Notify Keywords */}
            <div className="glass-panel p-6">
              <h2 className="text-xl font-semibold text-white mb-4 flex items-center gap-2">
                <Ban className="w-6 h-6 text-red-400" />
                Never Notify Keywords
              </h2>
              <p className="text-gray-400 mb-4">Emails containing these keywords will never trigger a notification</p>
              <div className="flex gap-2 mb-4">
                <input
                  type="text"
                  value={newNeverKeyword}
                  onChange={e => setNewNeverKeyword(e.target.value)}
                  onKeyPress={e => e.key === 'Enter' && addNeverKeyword()}
                  placeholder="Add keyword..."
                  className="glass-input flex-1"
                />
                <button onClick={addNeverKeyword} className="glass-button-primary px-4">
                  Add
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {settings.neverNotifyKeywords.map(keyword => (
                  <span
                    key={keyword}
                    className="inline-flex items-center gap-1 px-3 py-1 bg-red-500/20 border border-red-500/50 rounded-full text-red-400"
                  >
                    {keyword}
                    <button onClick={() => removeNeverKeyword(keyword)} className="hover:text-white">
                      <X className="w-4 h-4" />
                    </button>
                  </span>
                ))}
              </div>
            </div>

            {/* VIP Senders */}
            <div className="glass-panel p-6 lg:col-span-2">
              <h2 className="text-xl font-semibold text-white mb-4 flex items-center gap-2">
                <Star className="w-6 h-6 text-yellow-400" />
                VIP Senders
              </h2>
              <p className="text-gray-400 mb-4">Emails from these senders will always trigger immediate notifications regardless of other settings</p>
              <div className="flex gap-2 mb-4">
                <input
                  type="email"
                  value={newVipSender}
                  onChange={e => setNewVipSender(e.target.value)}
                  onKeyPress={e => e.key === 'Enter' && addVipSender()}
                  placeholder="Add email address..."
                  className="glass-input flex-1"
                />
                <button onClick={addVipSender} className="glass-button-primary px-4">
                  Add VIP
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {settings.vipSenders.length === 0 ? (
                  <p className="text-gray-500 italic">No VIP senders added yet</p>
                ) : (
                  settings.vipSenders.map(sender => (
                    <span
                      key={sender}
                      className="inline-flex items-center gap-1 px-3 py-1 bg-yellow-500/20 border border-yellow-500/50 rounded-full text-yellow-400"
                    >
                      <Star className="w-3 h-3" /> {sender}
                      <button onClick={() => removeVipSender(sender)} className="hover:text-white">
                        <X className="w-4 h-4" />
                      </button>
                    </span>
                  ))
                )}
              </div>
            </div>

            {/* Importance Score */}
            <div className="glass-panel p-6 lg:col-span-2">
              <h2 className="text-xl font-semibold text-white mb-4 flex items-center gap-2">
                <BarChart3 className="w-6 h-6 text-purple-400" />
                Minimum Importance Score
              </h2>
              <p className="text-gray-400 mb-4">Only notify for emails with an importance score at or above this threshold</p>
              <div className="flex items-center gap-4">
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={settings.minImportanceScore}
                  onChange={e => updateSetting('minImportanceScore', parseInt(e.target.value))}
                  className="flex-1 accent-purple-500"
                />
                <span className="text-2xl font-bold text-purple-400 w-16 text-center">
                  {settings.minImportanceScore}
                </span>
              </div>
              <div className="flex justify-between text-sm text-gray-500 mt-2">
                <span>All emails</span>
                <span>Only critical</span>
              </div>
            </div>
          </div>
        )}

        {/* Template Tab */}
        {activeTab === 'template' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Template Editor */}
            <div className="glass-panel p-6">
              <h2 className="text-xl font-semibold text-white mb-4 flex items-center gap-2">
                <FileEdit className="w-6 h-6 text-purple-400" />
                Notification Template
              </h2>
              <p className="text-gray-400 mb-4">Customize the format of your notifications</p>
              <textarea
                value={settings.notificationTemplate}
                onChange={e => updateSetting('notificationTemplate', e.target.value)}
                rows={8}
                className="glass-textarea w-full font-mono text-sm"
                placeholder="Enter your notification template..."
              />
              <div className="mt-4">
                <h3 className="text-white font-medium mb-2">Available Variables</h3>
                <div className="grid grid-cols-1 gap-2">
                  {templateVariables.map(variable => (
                    <div
                      key={variable.name}
                      className="flex items-center justify-between p-2 bg-white/5 rounded-lg"
                    >
                      <code className="text-purple-400">{variable.name}</code>
                      <span className="text-gray-400 text-sm">{variable.description}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Preview */}
            <div className="glass-panel p-6">
              <h2 className="text-xl font-semibold text-white mb-4 flex items-center gap-2">
                <Eye className="w-6 h-6 text-purple-400" />
                Notification Preview
              </h2>
              <p className="text-gray-400 mb-4">This is how your notification will look</p>
              <div className="bg-slate-800 rounded-lg p-4 border border-slate-700">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 bg-purple-600 rounded-full flex items-center justify-center text-white">
                    <Mail className="w-5 h-5" />
                  </div>
                  <div className="flex-1">
                    <p className="text-white font-medium mb-1">Email Assistant</p>
                    <pre className="text-gray-300 text-sm whitespace-pre-wrap font-sans">
                      {getPreviewNotification()}
                    </pre>
                    <p className="text-gray-500 text-xs mt-2">Just now</p>
                  </div>
                </div>
              </div>
              <div className="mt-4 p-3 bg-blue-500/10 border border-blue-500/30 rounded-lg">
                <p className="text-blue-400 text-sm flex items-center gap-2">
                  <Lightbulb className="w-4 h-4" /> Tip: Use emojis and line breaks to make your notifications more readable
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Advanced Tab */}
        {activeTab === 'advanced' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Content Options */}
            <div className="glass-panel p-6">
              <h2 className="text-xl font-semibold text-white mb-4 flex items-center gap-2">
                <FileText className="w-6 h-6 text-purple-400" />
                Content Options
              </h2>
              <div className="space-y-4">
                <label className="flex items-center justify-between p-3 rounded-lg bg-white/5 cursor-pointer">
                  <div>
                    <p className="text-white font-medium">Include Draft Response</p>
                    <p className="text-gray-400 text-sm">Include AI-generated draft response in notifications</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.includeDraftResponse}
                    onChange={e => updateSetting('includeDraftResponse', e.target.checked)}
                    className="glass-checkbox"
                  />
                </label>
                <label className="flex items-center justify-between p-3 rounded-lg bg-white/5 cursor-pointer">
                  <div>
                    <p className="text-white font-medium">Include Attachments Info</p>
                    <p className="text-gray-400 text-sm">Show information about email attachments</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.includeAttachmentsInfo}
                    onChange={e => updateSetting('includeAttachmentsInfo', e.target.checked)}
                    className="glass-checkbox"
                  />
                </label>
              </div>
            </div>

            {/* Rate Limiting */}
            <div className="glass-panel p-6">
              <h2 className="text-xl font-semibold text-white mb-4 flex items-center gap-2">
                <Gauge className="w-6 h-6 text-purple-400" />
                Rate Limiting
              </h2>
              <div>
                <label className="block text-gray-400 text-sm mb-2">
                  Maximum Notifications Per Day: <span className="text-purple-400 font-bold">{settings.maxNotificationsPerDay}</span>
                </label>
                <input
                  type="range"
                  min="10"
                  max="500"
                  step="10"
                  value={settings.maxNotificationsPerDay}
                  onChange={e => updateSetting('maxNotificationsPerDay', parseInt(e.target.value))}
                  className="w-full accent-purple-500"
                />
                <div className="flex justify-between text-sm text-gray-500 mt-2">
                  <span>10</span>
                  <span>250</span>
                  <span>500</span>
                </div>
              </div>
              <p className="text-gray-400 text-sm mt-4">
                After reaching the limit, only high-urgency and VIP sender notifications will be sent.
              </p>
            </div>

            {/* Gmail Draft & Auto-Reply */}
            <div className="glass-panel p-6 lg:col-span-2">
              <h2 className="text-xl font-semibold text-white mb-4 flex items-center gap-2">
                <Mail className="w-6 h-6 text-cyan-400" />
                Gmail Draft & Auto-Reply
              </h2>
              <div className="space-y-4">
                <label className="flex items-center justify-between p-4 rounded-lg bg-white/5 cursor-pointer">
                  <div>
                    <p className="text-white font-medium">Save Draft to Gmail</p>
                    <p className="text-gray-400 text-sm">
                      Automatically save AI-generated draft responses to your Gmail Drafts folder in the same email thread.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.saveDraftToEmail}
                    onChange={e => updateSetting('saveDraftToEmail', e.target.checked)}
                    className="glass-checkbox"
                  />
                </label>
                
                <label className="flex items-center justify-between p-4 rounded-lg bg-white/5 cursor-pointer">
                  <div>
                    <p className="text-white font-medium">Enable Auto-Reply</p>
                    <p className="text-gray-400 text-sm">
                      Automatically send AI-generated responses in the same email thread. Use with caution!
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.autoReplyEnabled}
                    onChange={e => updateSetting('autoReplyEnabled', e.target.checked)}
                    className="glass-checkbox"
                  />
                </label>

                {settings.autoReplyEnabled && (
                  <div className="p-4 rounded-lg bg-yellow-500/10 border border-yellow-500/30">
                    <div className="flex items-start gap-3 mb-4">
                      <AlertTriangle className="w-5 h-5 text-yellow-400 mt-0.5 flex-shrink-0" />
                      <div>
                        <p className="text-yellow-400 font-medium">Auto-Reply Delay</p>
                        <p className="text-gray-400 text-sm">
                          Set a delay before auto-replies are sent. This gives you time to review drafts in Gmail before they're sent.
                        </p>
                      </div>
                    </div>
                    <div>
                      <label className="block text-gray-400 text-sm mb-2">
                        Delay (minutes): <span className="text-cyan-400 font-bold">{settings.autoReplyDelayMinutes}</span>
                      </label>
                      <input
                        type="range"
                        min="0"
                        max="60"
                        step="5"
                        value={settings.autoReplyDelayMinutes}
                        onChange={e => updateSetting('autoReplyDelayMinutes', parseInt(e.target.value))}
                        className="w-full accent-cyan-500"
                      />
                      <div className="flex justify-between text-sm text-gray-500 mt-2">
                        <span>Immediate</span>
                        <span>30 min</span>
                        <span>60 min</span>
                      </div>
                    </div>
                    {settings.autoReplyDelayMinutes === 0 && (
                      <p className="text-red-400 text-sm mt-3 flex items-center gap-2">
                        <AlertTriangle className="w-4 h-4" />
                        Replies will be sent immediately! Consider adding a delay for review.
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Weekend Mode */}
            <div className="glass-panel p-6 lg:col-span-2">
              <h2 className="text-xl font-semibold text-white mb-4 flex items-center gap-2">
                <Palmtree className="w-6 h-6 text-purple-400" />
                Weekend Mode
              </h2>
              <label className="flex items-center justify-between p-4 rounded-lg bg-white/5 cursor-pointer">
                <div>
                  <p className="text-white font-medium">Enable Weekend Mode</p>
                  <p className="text-gray-400 text-sm">
                    Reduce notifications on weekends. Only high-urgency emails and VIP senders will trigger notifications.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={settings.weekendModeEnabled}
                  onChange={e => updateSetting('weekendModeEnabled', e.target.checked)}
                  className="glass-checkbox"
                />
              </label>
            </div>

            {/* Reset Settings */}
            <div className="glass-panel p-6 lg:col-span-2 border border-red-500/20">
              <h2 className="text-xl font-semibold text-white mb-4 flex items-center gap-2">
                <AlertTriangle className="w-6 h-6 text-red-400" />
                Reset Settings
              </h2>
              <p className="text-gray-400 mb-4">Reset all notification settings to their default values. This action cannot be undone.</p>
              <button
                onClick={() => setSettings(defaultSettings)}
                className="px-4 py-2 bg-red-500/20 border border-red-500/50 text-red-400 rounded-lg hover:bg-red-500/30 transition-colors flex items-center gap-2"
              >
                <RotateCcw className="w-4 h-4" />
                Reset to Defaults
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
