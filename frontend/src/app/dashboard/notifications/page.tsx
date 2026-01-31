'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/authStore';
import { apiClient } from '@/lib/api';

export default function NotificationPreferencesPage() {
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [previewMode, setPreviewMode] = useState(false);
  const [preview, setPreview] = useState('');
  const [preferences, setPreferences] = useState({
    notifyOnPriorityOnly: false,
    notifyOnWhitelistOnly: false,
    notifyOnKeywords: [] as string[],
    excludeKeywords: [] as string[],
    minImportanceScore: 0,
    notificationTemplate: '',
    includeDraftResponse: true,
  });

  const [keywordInput, setKeywordInput] = useState('');
  const [excludeKeywordInput, setExcludeKeywordInput] = useState('');

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }

    loadPreferences();
  }, [isAuthenticated, router]);

  const loadPreferences = async () => {
    try {
      const response = await apiClient.get('/api/notification-preferences');
      if (response.data) {
        setPreferences(response.data);
      }
    } catch (error) {
      console.error('Failed to load preferences:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await apiClient.put('/api/notification-preferences', preferences);
      alert('Notification preferences saved successfully!');
    } catch (error) {
      console.error('Failed to save preferences:', error);
      alert('Failed to save preferences');
    } finally {
      setSaving(false);
    }
  };

  const handlePreview = async () => {
    try {
      const response = await apiClient.post('/api/notification-preferences/preview', {
        template: preferences.notificationTemplate,
      });
      setPreview(response.data.preview);
      setPreviewMode(true);
    } catch (error) {
      console.error('Failed to generate preview:', error);
    }
  };

  const addKeyword = () => {
    if (keywordInput.trim() && !preferences.notifyOnKeywords.includes(keywordInput.trim())) {
      setPreferences({
        ...preferences,
        notifyOnKeywords: [...preferences.notifyOnKeywords, keywordInput.trim()],
      });
      setKeywordInput('');
    }
  };

  const removeKeyword = (keyword: string) => {
    setPreferences({
      ...preferences,
      notifyOnKeywords: preferences.notifyOnKeywords.filter((k) => k !== keyword),
    });
  };

  const addExcludeKeyword = () => {
    if (excludeKeywordInput.trim() && !preferences.excludeKeywords.includes(excludeKeywordInput.trim())) {
      setPreferences({
        ...preferences,
        excludeKeywords: [...preferences.excludeKeywords, excludeKeywordInput.trim()],
      });
      setExcludeKeywordInput('');
    }
  };

  const removeExcludeKeyword = (keyword: string) => {
    setPreferences({
      ...preferences,
      excludeKeywords: preferences.excludeKeywords.filter((k) => k !== keyword),
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      <header className="bg-white/80 backdrop-blur-lg border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <button
              onClick={() => router.push('/dashboard')}
              className="flex items-center space-x-2 text-gray-600 hover:text-gray-900"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              <span>Back to Dashboard</span>
            </button>
            <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              🔔 Notification Preferences
            </h1>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Notification Triggers */}
        <div className="card animate-slide-in">
          <div className="card-header">
            <h2 className="card-title">Notification Triggers</h2>
            <p className="card-description">Control when you receive notifications</p>
          </div>
          <div className="card-content space-y-6">
            <label className="flex items-center space-x-3 p-4 rounded-lg hover:bg-gray-50 cursor-pointer">
              <input
                type="checkbox"
                checked={preferences.notifyOnPriorityOnly}
                onChange={(e) => setPreferences({ ...preferences, notifyOnPriorityOnly: e.target.checked })}
                className="rounded"
              />
              <div>
                <div className="font-medium">Priority emails only</div>
                <div className="text-sm text-gray-600">Only send notifications for high-priority emails</div>
              </div>
            </label>

            <label className="flex items-center space-x-3 p-4 rounded-lg hover:bg-gray-50 cursor-pointer">
              <input
                type="checkbox"
                checked={preferences.notifyOnWhitelistOnly}
                onChange={(e) => setPreferences({ ...preferences, notifyOnWhitelistOnly: e.target.checked })}
                className="rounded"
              />
              <div>
                <div className="font-medium">Whitelisted emails only</div>
                <div className="text-sm text-gray-600">Only notify for emails from whitelisted senders</div>
              </div>
            </label>

            <label className="flex items-center space-x-3 p-4 rounded-lg hover:bg-gray-50 cursor-pointer">
              <input
                type="checkbox"
                checked={preferences.includeDraftResponse}
                onChange={(e) => setPreferences({ ...preferences, includeDraftResponse: e.target.checked })}
                className="rounded"
              />
              <div>
                <div className="font-medium">Include draft response</div>
                <div className="text-sm text-gray-600">AI will generate a draft response for each email</div>
              </div>
            </label>
          </div>
        </div>

        {/* Keywords */}
        <div className="card mt-6 animate-slide-in" style={{ animationDelay: '0.1s' }}>
          <div className="card-header">
            <h2 className="card-title">Keyword Filtering</h2>
            <p className="card-description">Filter notifications by keywords</p>
          </div>
          <div className="card-content space-y-6">
            {/* Include Keywords */}
            <div>
              <label className="label">Include Keywords</label>
              <p className="text-sm text-gray-600 mb-2">Notify only when these keywords are present</p>
              <div className="flex space-x-2">
                <input
                  type="text"
                  className="input flex-1"
                  placeholder="Add keyword..."
                  value={keywordInput}
                  onChange={(e) => setKeywordInput(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && addKeyword()}
                />
                <button onClick={addKeyword} className="btn btn-primary btn-md">Add</button>
              </div>
              <div className="flex flex-wrap gap-2 mt-3">
                {preferences.notifyOnKeywords.map((keyword) => (
                  <span
                    key={keyword}
                    className="inline-flex items-center px-3 py-1 rounded-full text-sm bg-blue-100 text-blue-800"
                  >
                    {keyword}
                    <button
                      onClick={() => removeKeyword(keyword)}
                      className="ml-2 hover:text-blue-600"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </div>

            {/* Exclude Keywords */}
            <div>
              <label className="label">Exclude Keywords</label>
              <p className="text-sm text-gray-600 mb-2">Don't notify when these keywords are present</p>
              <div className="flex space-x-2">
                <input
                  type="text"
                  className="input flex-1"
                  placeholder="Add keyword..."
                  value={excludeKeywordInput}
                  onChange={(e) => setExcludeKeywordInput(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && addExcludeKeyword()}
                />
                <button onClick={addExcludeKeyword} className="btn btn-primary btn-md">Add</button>
              </div>
              <div className="flex flex-wrap gap-2 mt-3">
                {preferences.excludeKeywords.map((keyword) => (
                  <span
                    key={keyword}
                    className="inline-flex items-center px-3 py-1 rounded-full text-sm bg-red-100 text-red-800"
                  >
                    {keyword}
                    <button
                      onClick={() => removeExcludeKeyword(keyword)}
                      className="ml-2 hover:text-red-600"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Notification Template */}
        <div className="card mt-6 animate-slide-in" style={{ animationDelay: '0.2s' }}>
          <div className="card-header">
            <h2 className="card-title">Notification Template</h2>
            <p className="card-description">Customize how notifications look</p>
          </div>
          <div className="card-content space-y-4">
            <textarea
              className="textarea w-full"
              rows={8}
              value={preferences.notificationTemplate}
              onChange={(e) => setPreferences({ ...preferences, notificationTemplate: e.target.value })}
              placeholder="📧 *New Email*&#10;&#10;From: {sender}&#10;Subject: {subject}&#10;&#10;Summary:&#10;{summary}"
            />
            <div className="flex items-center justify-between">
              <div className="text-sm text-gray-600">
                Variables: {'{sender}'}, {'{subject}'}, {'{summary}'}, {'{priority}'}, {'{draft}'}
              </div>
              <button onClick={handlePreview} className="btn btn-outline btn-sm">
                Preview Template
              </button>
            </div>

            {/* Preview Modal */}
            {previewMode && (
              <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={() => setPreviewMode(false)}>
                <div className="bg-white rounded-xl p-6 max-w-md w-full mx-4" onClick={(e) => e.stopPropagation()}>
                  <h3 className="text-lg font-semibold mb-4">Preview</h3>
                  <div className="bg-gray-50 p-4 rounded-lg whitespace-pre-wrap text-sm">
                    {preview}
                  </div>
                  <button
                    onClick={() => setPreviewMode(false)}
                    className="btn btn-primary btn-md w-full mt-4"
                  >
                    Close
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Save Button */}
        <div className="mt-8 flex justify-end space-x-4">
          <button onClick={() => router.push('/dashboard')} className="btn btn-outline btn-lg">
            Cancel
          </button>
          <button onClick={handleSave} disabled={saving} className="btn btn-primary btn-lg">
            {saving ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                Saving...
              </>
            ) : (
              'Save Preferences'
            )}
          </button>
        </div>
      </main>
    </div>
  );
}
