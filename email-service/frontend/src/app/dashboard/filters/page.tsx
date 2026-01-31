'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/authStore';
import { filterAPI } from '@/lib/api';
import { 
  ArrowLeft, Filter, Plus, Trash2, Loader2, 
  Mail, Ban, CheckCircle, Search, Shield, Zap,
  GripVertical, Settings2, Clock, ToggleLeft, ToggleRight,
  Type, Hash, CaseSensitive
} from 'lucide-react';
import toast from 'react-hot-toast';

interface FilterRule {
  id: string;
  type: string;
  value: string;
  priority: number;
  isActive: boolean;
  matchCount: number;
  isRegex?: boolean;
  caseSensitive?: boolean;
  lastMatchedAt?: string;
  createdAt?: string;
}

interface GroupedFilters {
  whitelistEmails: FilterRule[];
  whitelistPhrases: FilterRule[];
  blacklistEmails: FilterRule[];
  blacklistPhrases: FilterRule[];
}

type PrecedenceItem = {
  id: string;
  label: string;
  key: keyof GroupedFilters;
  icon: React.ReactNode;
  color: string;
};

const defaultPrecedence: PrecedenceItem[] = [
  { id: 'we', label: 'Whitelisted Emails', key: 'whitelistEmails', icon: <Mail className="w-4 h-4" />, color: 'text-green-400' },
  { id: 'wp', label: 'Whitelisted Phrases', key: 'whitelistPhrases', icon: <Zap className="w-4 h-4" />, color: 'text-green-400' },
  { id: 'be', label: 'Blacklisted Emails', key: 'blacklistEmails', icon: <Mail className="w-4 h-4" />, color: 'text-red-400' },
  { id: 'bp', label: 'Blacklisted Phrases', key: 'blacklistPhrases', icon: <Zap className="w-4 h-4" />, color: 'text-red-400' },
];

export default function FiltersPage() {
  const router = useRouter();
  const { isAuthenticated, hasHydrated } = useAuthStore();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [filters, setFilters] = useState<GroupedFilters>({
    whitelistEmails: [],
    whitelistPhrases: [],
    blacklistEmails: [],
    blacklistPhrases: [],
  });
  const [activeTab, setActiveTab] = useState<'whitelist' | 'blacklist'>('whitelist');
  const [showPrecedence, setShowPrecedence] = useState(false);
  const [precedenceOrder, setPrecedenceOrder] = useState<PrecedenceItem[]>(defaultPrecedence);
  const [draggedItem, setDraggedItem] = useState<string | null>(null);
  
  // New filter inputs
  const [newWhitelistEmail, setNewWhitelistEmail] = useState('');
  const [newWhitelistPhrase, setNewWhitelistPhrase] = useState('');
  const [newBlacklistEmail, setNewBlacklistEmail] = useState('');
  const [newBlacklistPhrase, setNewBlacklistPhrase] = useState('');
  
  // Search states
  const [searchWhitelistEmails, setSearchWhitelistEmails] = useState('');
  const [searchWhitelistPhrases, setSearchWhitelistPhrases] = useState('');
  const [searchBlacklistEmails, setSearchBlacklistEmails] = useState('');
  const [searchBlacklistPhrases, setSearchBlacklistPhrases] = useState('');
  
  // Toggles for new phrases
  const [whitelistPhraseIsRegex, setWhitelistPhraseIsRegex] = useState(false);
  const [whitelistPhraseCaseSensitive, setWhitelistPhraseCaseSensitive] = useState(false);
  const [blacklistPhraseIsRegex, setBlacklistPhraseIsRegex] = useState(false);
  const [blacklistPhraseCaseSensitive, setBlacklistPhraseCaseSensitive] = useState(false);

  useEffect(() => {
    if (!hasHydrated) return;
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }
    loadFilters();
  }, [isAuthenticated, hasHydrated, router]);

  const loadFilters = async () => {
    try {
      const response = await filterAPI.getAll();
      const data = response.data?.filters || {};
      setFilters({
        whitelistEmails: data.whitelistEmails || [],
        whitelistPhrases: data.whitelistPhrases || [],
        blacklistEmails: data.blacklistEmails || [],
        blacklistPhrases: data.blacklistPhrases || [],
      });
    } catch (error) {
      console.error('Failed to load filters:', error);
      toast.error('Failed to load filters');
    } finally {
      setLoading(false);
    }
  };

  const addWhitelistEmail = async () => {
    if (!newWhitelistEmail.trim()) return;
    setSaving(true);
    try {
      await filterAPI.addWhitelistEmail(newWhitelistEmail.trim());
      toast.success('Email added to whitelist');
      setNewWhitelistEmail('');
      loadFilters();
    } catch (error: any) {
      toast.error(error.response?.data?.error?.message || 'Failed to add email');
    } finally {
      setSaving(false);
    }
  };

  const addWhitelistPhrase = async () => {
    if (!newWhitelistPhrase.trim()) return;
    setSaving(true);
    try {
      await filterAPI.addWhitelistPhrase(newWhitelistPhrase.trim());
      toast.success('Phrase added to whitelist');
      setNewWhitelistPhrase('');
      setWhitelistPhraseIsRegex(false);
      setWhitelistPhraseCaseSensitive(false);
      loadFilters();
    } catch (error: any) {
      toast.error(error.response?.data?.error?.message || 'Failed to add phrase');
    } finally {
      setSaving(false);
    }
  };

  const addBlacklistEmail = async () => {
    if (!newBlacklistEmail.trim()) return;
    setSaving(true);
    try {
      await filterAPI.addBlacklistEmail(newBlacklistEmail.trim());
      toast.success('Email added to blacklist');
      setNewBlacklistEmail('');
      loadFilters();
    } catch (error: any) {
      toast.error(error.response?.data?.error?.message || 'Failed to add email');
    } finally {
      setSaving(false);
    }
  };

  const addBlacklistPhrase = async () => {
    if (!newBlacklistPhrase.trim()) return;
    setSaving(true);
    try {
      await filterAPI.addBlacklistPhrase(newBlacklistPhrase.trim());
      toast.success('Phrase added to blacklist');
      setNewBlacklistPhrase('');
      setBlacklistPhraseIsRegex(false);
      setBlacklistPhraseCaseSensitive(false);
      loadFilters();
    } catch (error: any) {
      toast.error(error.response?.data?.error?.message || 'Failed to add phrase');
    } finally {
      setSaving(false);
    }
  };

  const deleteFilter = async (id: string) => {
    try {
      await filterAPI.delete(id);
      toast.success('Filter removed');
      loadFilters();
    } catch (error: any) {
      toast.error(error.response?.data?.error?.message || 'Failed to delete filter');
    }
  };

  const toggleFilterActive = async (filter: FilterRule) => {
    try {
      await filterAPI.update(filter.id, { isActive: !filter.isActive });
      toast.success(`Filter ${filter.isActive ? 'disabled' : 'enabled'}`);
      loadFilters();
    } catch (error: any) {
      toast.error(error.response?.data?.error?.message || 'Failed to update filter');
    }
  };

  // Drag and drop handlers for precedence
  const handleDragStart = (id: string) => {
    setDraggedItem(id);
  };

  const handleDragOver = (e: React.DragEvent, targetId: string) => {
    e.preventDefault();
    if (!draggedItem || draggedItem === targetId) return;
    
    const newOrder = [...precedenceOrder];
    const draggedIndex = newOrder.findIndex(item => item.id === draggedItem);
    const targetIndex = newOrder.findIndex(item => item.id === targetId);
    
    const [removed] = newOrder.splice(draggedIndex, 1);
    newOrder.splice(targetIndex, 0, removed);
    
    setPrecedenceOrder(newOrder);
  };

  const handleDragEnd = () => {
    setDraggedItem(null);
    toast.success('Precedence order updated');
  };

  const formatLastMatched = (dateStr?: string) => {
    if (!dateStr) return 'Never';
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);
    
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  const filterList = (items: FilterRule[], search: string) => {
    if (!search.trim()) return items;
    const lowerSearch = search.toLowerCase();
    return items.filter(item => item.value.toLowerCase().includes(lowerSearch));
  };

  const whitelistCount = filters.whitelistEmails.length + filters.whitelistPhrases.length;
  const blacklistCount = filters.blacklistEmails.length + filters.blacklistPhrases.length;

  if (loading || !hasHydrated) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <Loader2 className="w-10 h-10 animate-spin text-cyan-500" />
      </div>
    );
  }

  const renderFilterItem = (filter: FilterRule, type: 'email' | 'phrase', color: 'green' | 'red') => (
    <div 
      key={filter.id} 
      className={`glass-panel !p-3 flex items-center justify-between group hover:border-${color === 'green' ? 'green' : 'red'}-500/30 transition-all`}
    >
      <div className="flex items-center space-x-3 flex-1 min-w-0">
        <button
          onClick={() => toggleFilterActive(filter)}
          className="flex-shrink-0"
        >
          {filter.isActive ? (
            <ToggleRight className={`w-5 h-5 ${color === 'green' ? 'text-green-400' : 'text-red-400'}`} />
          ) : (
            <ToggleLeft className="w-5 h-5 text-gray-500" />
          )}
        </button>
        
        {type === 'email' ? (
          <Mail className={`w-4 h-4 flex-shrink-0 ${filter.isActive ? 'text-gray-400' : 'text-gray-600'}`} />
        ) : (
          <Zap className={`w-4 h-4 flex-shrink-0 ${filter.isActive ? 'text-gray-400' : 'text-gray-600'}`} />
        )}
        
        <div className="flex flex-col min-w-0 flex-1">
          <div className="flex items-center space-x-2">
            <span className={`text-sm truncate ${filter.isActive ? 'text-white' : 'text-gray-500'}`}>
              {filter.value}
            </span>
            {filter.isRegex && (
              <span className="px-1.5 py-0.5 text-xs bg-purple-500/20 text-purple-400 rounded">
                Regex
              </span>
            )}
            {filter.caseSensitive && (
              <span className="px-1.5 py-0.5 text-xs bg-blue-500/20 text-blue-400 rounded">
                Aa
              </span>
            )}
          </div>
          <div className="flex items-center space-x-3 text-xs text-gray-500">
            <span className={color === 'green' ? 'text-green-400/70' : 'text-red-400/70'}>
              {filter.matchCount || 0} {color === 'green' ? 'matches' : 'blocked'}
            </span>
            <span className="flex items-center space-x-1">
              <Clock className="w-3 h-3" />
              <span>{formatLastMatched(filter.lastMatchedAt)}</span>
            </span>
          </div>
        </div>
      </div>
      
      <button
        onClick={() => deleteFilter(filter.id)}
        className="p-1.5 text-gray-500 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-all"
      >
        <Trash2 className="w-4 h-4" />
      </button>
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 text-white">
      <header className="fixed w-full z-40 bg-slate-900/50 backdrop-blur-lg border-b border-white/10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <button
              onClick={() => router.push('/dashboard')}
              className="flex items-center space-x-2 text-gray-400 hover:text-white transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
              <span>Back</span>
            </button>
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-gradient-to-r from-cyan-500 to-blue-500 rounded-lg">
                <Filter className="w-5 h-5 text-white" />
              </div>
              <h1 className="text-xl font-bold">Email Filters</h1>
            </div>
            <button
              onClick={() => setShowPrecedence(!showPrecedence)}
              className={`glass-button flex items-center space-x-2 ${showPrecedence ? 'ring-2 ring-cyan-500/50' : ''}`}
            >
              <Settings2 className="w-4 h-4" />
              <span className="hidden sm:inline">Precedence</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-28 pb-12">
        {/* Precedence Order Panel */}
        {showPrecedence && (
          <div className="glass-panel mb-8">
            <div className="flex items-center space-x-3 mb-4">
              <Settings2 className="w-5 h-5 text-cyan-400" />
              <h3 className="text-lg font-bold">Filter Precedence Order</h3>
              <span className="text-sm text-gray-400">(Drag to reorder)</span>
            </div>
            <p className="text-gray-400 text-sm mb-4">
              Filters are evaluated in order from top to bottom. Higher priority filters are checked first.
            </p>
            <div className="space-y-2">
              {precedenceOrder.map((item, index) => (
                <div
                  key={item.id}
                  draggable
                  onDragStart={() => handleDragStart(item.id)}
                  onDragOver={(e) => handleDragOver(e, item.id)}
                  onDragEnd={handleDragEnd}
                  className={`flex items-center space-x-3 p-3 rounded-xl border cursor-move transition-all ${
                    draggedItem === item.id 
                      ? 'bg-cyan-500/20 border-cyan-500/50 scale-[1.02]' 
                      : 'bg-white/5 border-white/10 hover:bg-white/10'
                  }`}
                >
                  <GripVertical className="w-5 h-5 text-gray-500" />
                  <span className="w-6 h-6 flex items-center justify-center rounded-full bg-white/10 text-sm font-bold">
                    {index + 1}
                  </span>
                  <span className={item.color}>{item.icon}</span>
                  <span className="flex-1 text-white">{item.label}</span>
                  <span className="text-sm text-gray-500">
                    {filters[item.key].length} rules
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tabs */}
        <div className="flex space-x-2 mb-8">
          <button
            onClick={() => setActiveTab('whitelist')}
            className={`flex items-center space-x-2 px-6 py-3 rounded-xl font-medium transition-all ${
              activeTab === 'whitelist'
                ? 'bg-gradient-to-r from-green-500/20 to-emerald-500/20 border border-green-500/50 text-green-400'
                : 'glass-button'
            }`}
          >
            <CheckCircle className="w-5 h-5" />
            <span>Whitelist ({whitelistCount})</span>
          </button>
          <button
            onClick={() => setActiveTab('blacklist')}
            className={`flex items-center space-x-2 px-6 py-3 rounded-xl font-medium transition-all ${
              activeTab === 'blacklist'
                ? 'bg-gradient-to-r from-red-500/20 to-pink-500/20 border border-red-500/50 text-red-400'
                : 'glass-button'
            }`}
          >
            <Ban className="w-5 h-5" />
            <span>Blacklist ({blacklistCount})</span>
          </button>
        </div>

        {activeTab === 'whitelist' ? (
          <div className="space-y-8">
            {/* Whitelist Info */}
            <div className="p-6 bg-green-500/10 border border-green-500/20 rounded-2xl">
              <div className="flex items-center space-x-3 mb-2">
                <Shield className="w-6 h-6 text-green-400" />
                <h3 className="text-lg font-bold text-white">Whitelist Rules</h3>
              </div>
              <p className="text-gray-400 text-sm">
                Emails matching whitelist rules will always be processed and sent to your notifications, regardless of other filters.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Whitelist Emails */}
              <div className="glass-panel">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center space-x-3">
                    <Mail className="w-6 h-6 text-green-400" />
                    <h2 className="text-xl font-bold">Email Addresses</h2>
                  </div>
                  <span className="text-sm text-gray-400">{filters.whitelistEmails.length} rules</span>
                </div>
                
                {/* Search */}
                <div className="relative mb-4">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                  <input
                    type="text"
                    className="glass-input pl-10"
                    placeholder="Search emails..."
                    value={searchWhitelistEmails}
                    onChange={(e) => setSearchWhitelistEmails(e.target.value)}
                  />
                </div>
                
                {/* Add new */}
                <div className="flex space-x-2 mb-4">
                  <input
                    type="email"
                    className="glass-input flex-1"
                    placeholder="email@example.com"
                    value={newWhitelistEmail}
                    onChange={(e) => setNewWhitelistEmail(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && addWhitelistEmail()}
                  />
                  <button
                    onClick={addWhitelistEmail}
                    disabled={saving || !newWhitelistEmail.trim()}
                    className="glass-button-primary px-4 disabled:opacity-50"
                  >
                    <Plus className="w-5 h-5" />
                  </button>
                </div>

                {/* List */}
                <div className="space-y-2 max-h-80 overflow-y-auto">
                  {filterList(filters.whitelistEmails, searchWhitelistEmails).map((filter) => 
                    renderFilterItem(filter, 'email', 'green')
                  )}
                  {filters.whitelistEmails.length === 0 && (
                    <p className="text-gray-500 text-sm text-center py-8">No whitelisted emails yet</p>
                  )}
                  {filters.whitelistEmails.length > 0 && filterList(filters.whitelistEmails, searchWhitelistEmails).length === 0 && (
                    <p className="text-gray-500 text-sm text-center py-4">No matching emails found</p>
                  )}
                </div>
              </div>

              {/* Whitelist Phrases */}
              <div className="glass-panel">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center space-x-3">
                    <Type className="w-6 h-6 text-green-400" />
                    <h2 className="text-xl font-bold">Keywords & Phrases</h2>
                  </div>
                  <span className="text-sm text-gray-400">{filters.whitelistPhrases.length} rules</span>
                </div>
                
                {/* Search */}
                <div className="relative mb-4">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                  <input
                    type="text"
                    className="glass-input pl-10"
                    placeholder="Search phrases..."
                    value={searchWhitelistPhrases}
                    onChange={(e) => setSearchWhitelistPhrases(e.target.value)}
                  />
                </div>
                
                {/* Toggles */}
                <div className="flex items-center space-x-4 mb-4">
                  <button
                    onClick={() => setWhitelistPhraseIsRegex(!whitelistPhraseIsRegex)}
                    className={`flex items-center space-x-2 px-3 py-1.5 rounded-lg text-sm transition-all ${
                      whitelistPhraseIsRegex 
                        ? 'bg-purple-500/20 text-purple-400 border border-purple-500/50' 
                        : 'bg-white/5 text-gray-400 border border-white/10 hover:bg-white/10'
                    }`}
                  >
                    <Hash className="w-4 h-4" />
                    <span>Regex</span>
                  </button>
                  <button
                    onClick={() => setWhitelistPhraseCaseSensitive(!whitelistPhraseCaseSensitive)}
                    className={`flex items-center space-x-2 px-3 py-1.5 rounded-lg text-sm transition-all ${
                      whitelistPhraseCaseSensitive 
                        ? 'bg-blue-500/20 text-blue-400 border border-blue-500/50' 
                        : 'bg-white/5 text-gray-400 border border-white/10 hover:bg-white/10'
                    }`}
                  >
                    <CaseSensitive className="w-4 h-4" />
                    <span>Case Sensitive</span>
                  </button>
                </div>
                
                {/* Add new */}
                <div className="flex space-x-2 mb-4">
                  <input
                    type="text"
                    className="glass-input flex-1"
                    placeholder={whitelistPhraseIsRegex ? "^urgent.*$" : "urgent, important, etc."}
                    value={newWhitelistPhrase}
                    onChange={(e) => setNewWhitelistPhrase(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && addWhitelistPhrase()}
                  />
                  <button
                    onClick={addWhitelistPhrase}
                    disabled={saving || !newWhitelistPhrase.trim()}
                    className="glass-button-primary px-4 disabled:opacity-50"
                  >
                    <Plus className="w-5 h-5" />
                  </button>
                </div>

                {/* List */}
                <div className="space-y-2 max-h-80 overflow-y-auto">
                  {filterList(filters.whitelistPhrases, searchWhitelistPhrases).map((filter) => 
                    renderFilterItem(filter, 'phrase', 'green')
                  )}
                  {filters.whitelistPhrases.length === 0 && (
                    <p className="text-gray-500 text-sm text-center py-8">No whitelisted phrases yet</p>
                  )}
                  {filters.whitelistPhrases.length > 0 && filterList(filters.whitelistPhrases, searchWhitelistPhrases).length === 0 && (
                    <p className="text-gray-500 text-sm text-center py-4">No matching phrases found</p>
                  )}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-8">
            {/* Blacklist Info */}
            <div className="p-6 bg-red-500/10 border border-red-500/20 rounded-2xl">
              <div className="flex items-center space-x-3 mb-2">
                <Ban className="w-6 h-6 text-red-400" />
                <h3 className="text-lg font-bold text-white">Blacklist Rules</h3>
              </div>
              <p className="text-gray-400 text-sm">
                Emails matching blacklist rules will be ignored and won't trigger notifications.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Blacklist Emails */}
              <div className="glass-panel">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center space-x-3">
                    <Mail className="w-6 h-6 text-red-400" />
                    <h2 className="text-xl font-bold">Email Addresses</h2>
                  </div>
                  <span className="text-sm text-gray-400">{filters.blacklistEmails.length} rules</span>
                </div>
                
                {/* Search */}
                <div className="relative mb-4">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                  <input
                    type="text"
                    className="glass-input pl-10"
                    placeholder="Search emails..."
                    value={searchBlacklistEmails}
                    onChange={(e) => setSearchBlacklistEmails(e.target.value)}
                  />
                </div>
                
                {/* Add new */}
                <div className="flex space-x-2 mb-4">
                  <input
                    type="email"
                    className="glass-input flex-1"
                    placeholder="spam@example.com"
                    value={newBlacklistEmail}
                    onChange={(e) => setNewBlacklistEmail(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && addBlacklistEmail()}
                  />
                  <button
                    onClick={addBlacklistEmail}
                    disabled={saving || !newBlacklistEmail.trim()}
                    className="glass-button-primary px-4 disabled:opacity-50"
                  >
                    <Plus className="w-5 h-5" />
                  </button>
                </div>

                {/* List */}
                <div className="space-y-2 max-h-80 overflow-y-auto">
                  {filterList(filters.blacklistEmails, searchBlacklistEmails).map((filter) => 
                    renderFilterItem(filter, 'email', 'red')
                  )}
                  {filters.blacklistEmails.length === 0 && (
                    <p className="text-gray-500 text-sm text-center py-8">No blacklisted emails yet</p>
                  )}
                  {filters.blacklistEmails.length > 0 && filterList(filters.blacklistEmails, searchBlacklistEmails).length === 0 && (
                    <p className="text-gray-500 text-sm text-center py-4">No matching emails found</p>
                  )}
                </div>
              </div>

              {/* Blacklist Phrases */}
              <div className="glass-panel">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center space-x-3">
                    <Type className="w-6 h-6 text-red-400" />
                    <h2 className="text-xl font-bold">Keywords & Phrases</h2>
                  </div>
                  <span className="text-sm text-gray-400">{filters.blacklistPhrases.length} rules</span>
                </div>
                
                {/* Search */}
                <div className="relative mb-4">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                  <input
                    type="text"
                    className="glass-input pl-10"
                    placeholder="Search phrases..."
                    value={searchBlacklistPhrases}
                    onChange={(e) => setSearchBlacklistPhrases(e.target.value)}
                  />
                </div>
                
                {/* Toggles */}
                <div className="flex items-center space-x-4 mb-4">
                  <button
                    onClick={() => setBlacklistPhraseIsRegex(!blacklistPhraseIsRegex)}
                    className={`flex items-center space-x-2 px-3 py-1.5 rounded-lg text-sm transition-all ${
                      blacklistPhraseIsRegex 
                        ? 'bg-purple-500/20 text-purple-400 border border-purple-500/50' 
                        : 'bg-white/5 text-gray-400 border border-white/10 hover:bg-white/10'
                    }`}
                  >
                    <Hash className="w-4 h-4" />
                    <span>Regex</span>
                  </button>
                  <button
                    onClick={() => setBlacklistPhraseCaseSensitive(!blacklistPhraseCaseSensitive)}
                    className={`flex items-center space-x-2 px-3 py-1.5 rounded-lg text-sm transition-all ${
                      blacklistPhraseCaseSensitive 
                        ? 'bg-blue-500/20 text-blue-400 border border-blue-500/50' 
                        : 'bg-white/5 text-gray-400 border border-white/10 hover:bg-white/10'
                    }`}
                  >
                    <CaseSensitive className="w-4 h-4" />
                    <span>Case Sensitive</span>
                  </button>
                </div>
                
                {/* Add new */}
                <div className="flex space-x-2 mb-4">
                  <input
                    type="text"
                    className="glass-input flex-1"
                    placeholder={blacklistPhraseIsRegex ? "newsletter|promo.*" : "newsletter, unsubscribe, etc."}
                    value={newBlacklistPhrase}
                    onChange={(e) => setNewBlacklistPhrase(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && addBlacklistPhrase()}
                  />
                  <button
                    onClick={addBlacklistPhrase}
                    disabled={saving || !newBlacklistPhrase.trim()}
                    className="glass-button-primary px-4 disabled:opacity-50"
                  >
                    <Plus className="w-5 h-5" />
                  </button>
                </div>

                {/* List */}
                <div className="space-y-2 max-h-80 overflow-y-auto">
                  {filterList(filters.blacklistPhrases, searchBlacklistPhrases).map((filter) => 
                    renderFilterItem(filter, 'phrase', 'red')
                  )}
                  {filters.blacklistPhrases.length === 0 && (
                    <p className="text-gray-500 text-sm text-center py-8">No blacklisted phrases yet</p>
                  )}
                  {filters.blacklistPhrases.length > 0 && filterList(filters.blacklistPhrases, searchBlacklistPhrases).length === 0 && (
                    <p className="text-gray-500 text-sm text-center py-4">No matching phrases found</p>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
