'use client';

import { useQuery } from '@tanstack/react-query';
import { emailAPI } from '@/lib/api';
import { 
  RefreshCw, 
  Mail, 
  Clock, 
  CheckCircle, 
  AlertCircle,
  Loader2,
  Activity,
  ArrowRight
} from 'lucide-react';
import Link from 'next/link';

interface ProcessingStatus {
  overall: 'idle' | 'syncing' | 'processing' | 'error';
  isProcessing: boolean;
  processingCount: number;
  accounts: {
    id: string;
    email: string;
    provider: string;
    isActive: boolean;
    lastSyncAt: string | null;
    syncIntervalMinutes: number;
    nextSyncAt: string | null;
  }[];
  recentActivity: {
    id: string;
    from: string;
    subject: string;
    status: string;
    processedAt: string;
  }[];
  stats24h: {
    processed: number;
    summarized: number;
  };
}

export default function ProcessingStatusCard({ compact = false }: { compact?: boolean }) {
  const { data, isLoading, refetch, isRefetching } = useQuery({
    queryKey: ['processing-status'],
    queryFn: async () => {
      const res = await emailAPI.getProcessingStatus();
      return res.data.status as ProcessingStatus;
    },
    refetchInterval: 10000, // Refresh every 10 seconds
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'syncing':
        return 'text-blue-400 bg-blue-500/20 border-blue-500/30';
      case 'processing':
        return 'text-yellow-400 bg-yellow-500/20 border-yellow-500/30';
      case 'error':
        return 'text-red-400 bg-red-500/20 border-red-500/30';
      default:
        return 'text-green-400 bg-green-500/20 border-green-500/30';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'syncing':
        return <RefreshCw className="w-4 h-4 animate-spin" />;
      case 'processing':
        return <Loader2 className="w-4 h-4 animate-spin" />;
      case 'error':
        return <AlertCircle className="w-4 h-4" />;
      default:
        return <CheckCircle className="w-4 h-4" />;
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'syncing':
        return 'Syncing Emails';
      case 'processing':
        return 'Processing';
      case 'error':
        return 'Error';
      default:
        return 'All Synced';
    }
  };

  const formatTimeAgo = (date: string | null) => {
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

  const formatNextSync = (date: string | null) => {
    if (!date) return 'N/A';
    const d = new Date(date);
    const now = new Date();
    const diff = d.getTime() - now.getTime();
    if (diff <= 0) return 'Due now';
    const mins = Math.ceil(diff / 60000);
    if (mins < 60) return `In ${mins}m`;
    const hours = Math.floor(mins / 60);
    return `In ${hours}h ${mins % 60}m`;
  };

  if (isLoading) {
    return (
      <div className="p-6 bg-white/5 backdrop-blur-sm rounded-2xl border border-white/10">
        <div className="flex items-center justify-center py-8">
          <Loader2 className="w-8 h-8 animate-spin text-purple-500" />
        </div>
      </div>
    );
  }

  if (compact) {
    return (
      <div className="p-4 bg-white/5 backdrop-blur-sm rounded-xl border border-white/10">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-lg ${getStatusColor(data?.overall || 'idle')}`}>
              {getStatusIcon(data?.overall || 'idle')}
            </div>
            <div>
              <p className="text-white font-semibold text-sm">{getStatusText(data?.overall || 'idle')}</p>
              <p className="text-gray-400 text-xs">
                {data?.stats24h?.processed || 0} emails processed today
              </p>
            </div>
          </div>
          <button
            onClick={() => refetch()}
            disabled={isRefetching}
            className="p-2 hover:bg-white/10 rounded-lg transition-colors"
          >
            <RefreshCw className={`w-4 h-4 text-gray-400 ${isRefetching ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-1 bg-gradient-to-br from-white/10 to-white/5 rounded-2xl">
      <div className="bg-slate-900/50 backdrop-blur-md rounded-2xl p-6 border border-white/5">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-cyan-500/20 rounded-lg">
              <Activity className="w-6 h-6 text-cyan-400" />
            </div>
            <h2 className="text-xl font-bold text-white">Email Processing</h2>
          </div>
          <div className="flex items-center gap-2">
            <div className={`flex items-center gap-2 px-3 py-1 rounded-full border ${getStatusColor(data?.overall || 'idle')}`}>
              {getStatusIcon(data?.overall || 'idle')}
              <span className="text-sm font-semibold">{getStatusText(data?.overall || 'idle')}</span>
            </div>
            <button
              onClick={() => refetch()}
              disabled={isRefetching}
              className="p-2 hover:bg-white/10 rounded-lg transition-colors"
              title="Refresh status"
            >
              <RefreshCw className={`w-4 h-4 text-gray-400 ${isRefetching ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 gap-4 mb-6">
          <div className="p-4 bg-white/5 rounded-xl border border-white/10">
            <p className="text-gray-400 text-xs uppercase tracking-wider mb-1">Last 24 Hours</p>
            <p className="text-2xl font-bold text-white">{data?.stats24h?.processed || 0}</p>
            <p className="text-gray-400 text-xs">emails processed</p>
          </div>
          <div className="p-4 bg-white/5 rounded-xl border border-white/10">
            <p className="text-gray-400 text-xs uppercase tracking-wider mb-1">Summarized</p>
            <p className="text-2xl font-bold text-cyan-400">{data?.stats24h?.summarized || 0}</p>
            <p className="text-gray-400 text-xs">AI summaries created</p>
          </div>
        </div>

        {/* Email Accounts Sync Status */}
        {data?.accounts && data.accounts.length > 0 && (
          <div className="mb-6">
            <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-3">
              Account Sync Status
            </h3>
            <div className="space-y-2">
              {data.accounts.map((account) => (
                <div
                  key={account.id}
                  className="flex items-center justify-between p-3 bg-white/5 rounded-lg border border-white/10"
                >
                  <div className="flex items-center gap-3">
                    <Mail className="w-4 h-4 text-gray-400" />
                    <div>
                      <p className="text-white text-sm font-medium truncate max-w-[180px]">
                        {account.email}
                      </p>
                      <p className="text-gray-500 text-xs">
                        Last sync: {formatTimeAgo(account.lastSyncAt)}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-gray-400">Next sync</p>
                    <p className="text-sm text-cyan-400 font-medium">
                      {formatNextSync(account.nextSyncAt)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Recent Activity */}
        {data?.recentActivity && data.recentActivity.length > 0 && (
          <div>
            <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-3">
              Recent Activity
            </h3>
            <div className="space-y-2">
              {data.recentActivity.slice(0, 3).map((email) => (
                <div
                  key={email.id}
                  className="flex items-center justify-between p-3 bg-white/5 rounded-lg border border-white/10"
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-white text-sm font-medium truncate">{email.subject}</p>
                    <p className="text-gray-500 text-xs truncate">From: {email.from}</p>
                  </div>
                  <div className="flex items-center gap-2 ml-3">
                    <span className={`text-xs px-2 py-0.5 rounded-full ${
                      email.status === 'summarized' 
                        ? 'bg-green-500/20 text-green-400' 
                        : email.status === 'processing'
                        ? 'bg-yellow-500/20 text-yellow-400'
                        : 'bg-gray-500/20 text-gray-400'
                    }`}>
                      {email.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* View All Link */}
        <Link
          href="/dashboard/email-accounts"
          className="mt-4 flex items-center justify-center gap-2 p-3 bg-white/5 hover:bg-white/10 rounded-xl border border-white/10 transition-colors group"
        >
          <span className="text-gray-400 text-sm font-medium group-hover:text-white">
            Manage Email Accounts
          </span>
          <ArrowRight className="w-4 h-4 text-gray-400 group-hover:text-white group-hover:translate-x-1 transition-all" />
        </Link>
      </div>
    </div>
  );
}
