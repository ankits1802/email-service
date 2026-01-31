'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuthStore } from '@/store/authStore';
import { useQuery } from '@tanstack/react-query';
import { userAPI, emailAPI, whatsappAPI, filterAPI, telegramAPI, systemAPI } from '@/lib/api';
import { useUserLocation } from '@/hooks/useUserLocation';
import { 
  Mail, MessageSquare, Filter, Settings, LogOut, Loader2, 
  TrendingUp, Zap, CheckCircle, ArrowRight, Bell, Shield,
  BarChart3, Activity, Clock, Users, MapPin, Globe, Send
} from 'lucide-react';
import toast from 'react-hot-toast';
import ProcessingStatusCard from '@/components/ProcessingStatusCard';

export default function DashboardPage() {
  const router = useRouter();
  const { isAuthenticated, user, logout, hasHydrated } = useAuthStore();
  const { location, loading: locationLoading } = useUserLocation();

  useEffect(() => {
    // Wait for hydration before checking auth state
    if (!hasHydrated) return;
    
    if (!isAuthenticated) {
      router.push('/login');
    }
  }, [isAuthenticated, hasHydrated, router]);

  // Location is synced automatically via useUserLocation hook
  // No console logging to avoid cluttering the console

  const { data: profile, isLoading: profileLoading } = useQuery({
    queryKey: ['profile'],
    queryFn: async () => {
      const res = await userAPI.getProfile();
      return res.data.user;
    },
    enabled: hasHydrated && isAuthenticated,
  });

  const { data: emailStats } = useQuery({
    queryKey: ['email-stats'],
    queryFn: async () => {
      const res = await emailAPI.getStats();
      return res.data.stats;
    },
    enabled: hasHydrated && isAuthenticated,
  });

  const { data: whatsappStatus } = useQuery({
    queryKey: ['whatsapp-status'],
    queryFn: async () => {
      const res = await whatsappAPI.getStatus();
      return res.data;
    },
    enabled: hasHydrated && isAuthenticated,
  });

  const { data: telegramStatus } = useQuery({
    queryKey: ['telegram-status'],
    queryFn: async () => {
      const res = await telegramAPI.getStatus();
      return res.data;
    },
    enabled: hasHydrated && isAuthenticated,
  });

  const { data: systemHealth } = useQuery({
    queryKey: ['system-health'],
    queryFn: async () => {
      const start = Date.now();
      const res = await systemAPI.getHealth();
      const responseTime = Date.now() - start;
      return { ...res.data, responseTime };
    },
    enabled: hasHydrated && isAuthenticated,
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  const { data: filterData } = useQuery({
    queryKey: ['filters'],
    queryFn: async () => {
      const res = await filterAPI.getAll();
      return res.data;
    },
    enabled: hasHydrated && isAuthenticated,
  });

  const activeFiltersCount = filterData?.total ?? 0;
  const responseTime = systemHealth?.responseTime ? `${systemHealth.responseTime}ms` : '< 2s';
  const securityScore = profile?.googleId ? 'A+' : 'A'; // OAuth = A+, otherwise A

  const handleLogout = () => {
    logout();
    toast.success('Logged out successfully');
    router.push('/');
  };

  // Show loading while hydrating or if not authenticated yet (redirect will happen in useEffect)
  if (!hasHydrated || !isAuthenticated || profileLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
        <div className="text-center">
          <div className="relative">
            <div className="absolute inset-0 bg-gradient-to-r from-cyan-500 to-purple-600 rounded-full blur-xl opacity-50 animate-pulse"></div>
            <Loader2 className="relative w-16 h-16 animate-spin text-white mx-auto mb-4" />
          </div>
          <p className="text-gray-300 text-lg">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      {/* Sidebar */}
      <aside className="fixed left-0 top-0 h-full w-64 bg-black/20 backdrop-blur-lg border-r border-white/10 p-6 z-20">
        <div className="flex items-center space-x-2 mb-8">
          <div className="w-10 h-10 bg-gradient-to-br from-cyan-500 to-purple-600 rounded-xl flex items-center justify-center shadow-lg shadow-purple-500/20">
            <Mail className="w-6 h-6 text-white" />
          </div>
          <span className="text-xl font-bold text-white tracking-tight">EmailFlow</span>
        </div>

        <nav className="space-y-2">
          {[
            { icon: Activity, label: 'Dashboard', path: '/dashboard', active: true },
            { icon: MessageSquare, label: 'WhatsApp', path: '/dashboard/whatsapp' },
            { icon: Send, label: 'Telegram', path: '/dashboard/telegram' },
            { icon: Filter, label: 'Filters', path: '/dashboard/filters' },
            { icon: Bell, label: 'Notifications', path: '/dashboard/notifications' },
            { icon: Zap, label: 'AI Config', path: '/dashboard/ai-config' },
            { icon: Mail, label: 'Email Accounts', path: '/dashboard/email-accounts' },
            { icon: Settings, label: 'Settings', path: '/dashboard/settings' },
          ].map((item) => (
            <Link
              key={item.path}
              href={item.path}
              className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl transition-all duration-200 group ${
                item.active
                  ? 'bg-gradient-to-r from-cyan-500/20 to-purple-500/20 border border-cyan-500/50 text-white shadow-lg shadow-purple-900/20'
                  : 'text-gray-400 hover:bg-white/5 hover:text-white'
              }`}
            >
              <item.icon className={`w-5 h-5 ${item.active ? 'text-cyan-400' : 'text-gray-500 group-hover:text-cyan-400'} transition-colors`} />
              <span className="font-medium">{item.label}</span>
            </Link>
          ))}
        </nav>

        <div className="absolute bottom-6 left-6 right-6">
          <div className="flex items-center space-x-3 p-3 bg-white/5 rounded-xl border border-white/10 mb-3 backdrop-blur-sm">
            <img
              src={profile?.profilePicture || user?.profilePicture || '/default-avatar.svg'}
              alt={profile?.name || 'User'}
              className="w-10 h-10 rounded-full border-2 border-purple-500/30 object-cover"
              onError={(e) => {
                (e.target as HTMLImageElement).src = '/default-avatar.svg';
              }}
            />
            <div className="flex-1 min-w-0">
              <p className="text-white text-sm font-medium truncate">{profile?.name || user?.name}</p>
              <p className="text-gray-400 text-xs truncate">{profile?.email || user?.email}</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center space-x-2 px-4 py-3 bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-xl transition-all border border-red-500/20 hover:border-red-500/40"
          >
            <LogOut className="w-4 h-4" />
            <span className="font-medium">Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="ml-64 p-8">
        {/* Header */}
        <div className="flex justify-between items-start mb-8">
          <div>
            <h1 className="text-4xl font-black text-white mb-2 tracking-tight">
              Welcome back, <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-purple-500">{profile?.name?.split(' ')[0]}</span>! 👋
            </h1>
            <p className="text-gray-400 text-lg flex items-center gap-2">
              Here's what's happening with your emails today
            </p>
          </div>
          
          {/* Location Badge - Always visible */}
          <div className="flex items-center space-x-3 bg-white/5 backdrop-blur-md px-4 py-2 rounded-full border border-white/10">
            {location.city && (
              <>
                <div className="p-2 bg-gradient-to-r from-cyan-500 to-purple-500 rounded-full">
                  <MapPin className="w-4 h-4 text-white" />
                </div>
                <div className="flex flex-col">
                  <span className="text-xs text-gray-400 uppercase font-bold tracking-wider">Location</span>
                  <span className="text-sm font-bold text-white">{location.city}</span>
                </div>
                <div className="h-8 w-[1px] bg-white/10 mx-2"></div>
              </>
            )}
            <div className="p-2 bg-gradient-to-r from-purple-500 to-cyan-500 rounded-full">
              <Globe className="w-4 h-4 text-white" />
            </div>
            <div className="flex flex-col">
              <span className="text-xs text-gray-400 uppercase font-bold tracking-wider">Timezone</span>
              <span className="text-sm font-bold text-cyan-400">{location.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone}</span>
            </div>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          {[
            { 
              label: 'Total Emails', 
              value: emailStats?.total ?? 0, 
              icon: Mail, 
              color: 'from-cyan-500 to-blue-600',
              bgColor: 'from-cyan-500/10 to-blue-500/10',
            },
            { 
              label: 'Processed Today', 
              value: emailStats?.today ?? 0, 
              icon: MessageSquare, 
              color: 'from-purple-500 to-pink-600',
              bgColor: 'from-purple-500/10 to-pink-500/10',
            },
            { 
              label: 'Filtered', 
              value: emailStats?.filtered ?? 0, 
              icon: Filter, 
              color: 'from-pink-500 to-orange-600',
              bgColor: 'from-pink-500/10 to-orange-500/10',
            },
            { 
              label: 'Summarized', 
              value: emailStats?.summarized ?? 0, 
              icon: TrendingUp, 
              color: 'from-green-500 to-emerald-600',
              bgColor: 'from-green-500/10 to-emerald-500/10',
            },
          ].map((stat, i) => (
            <div 
              key={stat.label}
              className="group relative p-6 bg-white/5 backdrop-blur-sm rounded-2xl border border-white/10 hover:border-cyan-500/50 transition-all duration-300 hover:transform hover:scale-105 overflow-hidden"
            >
              <div className={`absolute inset-0 bg-gradient-to-br ${stat.bgColor} opacity-0 group-hover:opacity-100 transition-opacity duration-300`}></div>
              <div className="relative z-10">
                <div className="flex items-center justify-between mb-4">
                  <div className={`w-12 h-12 bg-gradient-to-br ${stat.color} rounded-xl flex items-center justify-center shadow-lg transform group-hover:scale-110 transition-transform duration-300`}>
                    <stat.icon className="w-6 h-6 text-white" />
                  </div>
                </div>
                <p className="text-gray-400 text-sm mb-1 font-medium">{stat.label}</p>
                <p className="text-3xl font-black text-white tracking-tight">{stat.value}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          {/* Left Column: WhatsApp + Telegram stacked vertically */}
          <div className="lg:col-span-2 flex flex-col gap-6">
            {/* WhatsApp Integration */}
            <div className="flex-1 p-1 bg-gradient-to-br from-white/10 to-white/5 rounded-2xl">
              <div className="h-full bg-slate-900/50 backdrop-blur-md rounded-2xl p-6 border border-white/5">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-green-500/20 rounded-lg">
                      <MessageSquare className="w-6 h-6 text-green-400" />
                    </div>
                    <h2 className="text-xl font-bold text-white">WhatsApp Integration</h2>
                  </div>
                  <div className={`flex items-center space-x-2 px-3 py-1 rounded-full border ${
                    whatsappStatus?.connected 
                      ? 'bg-green-500/10 border-green-500/20 text-green-400' 
                      : 'bg-gray-500/10 border-gray-500/20 text-gray-400'
                  }`}>
                    <div className={`w-2 h-2 rounded-full ${
                      whatsappStatus?.connected ? 'bg-green-400 animate-pulse' : 'bg-gray-400'
                    }`}></div>
                    <span className="text-sm font-semibold">
                      {whatsappStatus?.connected ? 'Connected' : 'Not Connected'}
                    </span>
                  </div>
                </div>
                
                {whatsappStatus?.configured ? (
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center space-x-3 p-3 bg-green-500/10 rounded-xl border border-green-500/20 flex-1">
                      <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0" />
                      <div>
                        <p className="text-white font-semibold text-sm">WhatsApp is configured!</p>
                        <p className="text-gray-400 text-xs">Receiving summaries in <span className="text-white font-bold">{location.city || 'your'}</span> timezone.</p>
                      </div>
                    </div>
                    <Link
                      href="/dashboard/whatsapp"
                      className="flex items-center justify-center space-x-2 px-4 py-2 bg-white/5 hover:bg-white/10 text-white rounded-xl transition-all font-medium border border-white/10 hover:border-white/20"
                    >
                      <Settings className="w-4 h-4" />
                      <span>Manage</span>
                    </Link>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-4">
                    <p className="text-gray-400 text-sm">Connect WhatsApp to receive email summaries on your phone.</p>
                    <Link
                      href="/dashboard/whatsapp"
                      className="group flex items-center justify-center space-x-2 px-4 py-2 bg-gradient-to-r from-cyan-500 to-purple-600 text-white rounded-xl font-bold hover:shadow-lg hover:shadow-purple-500/30 transition-all"
                    >
                      <span>Configure</span>
                      <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                    </Link>
                  </div>
                )}
              </div>
            </div>

            {/* Telegram Integration */}
            <div className="flex-1 p-1 bg-gradient-to-br from-white/10 to-white/5 rounded-2xl">
              <div className="h-full bg-slate-900/50 backdrop-blur-md rounded-2xl p-6 border border-white/5">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-blue-500/20 rounded-lg">
                      <Send className="w-6 h-6 text-blue-400" />
                    </div>
                    <h2 className="text-xl font-bold text-white">Telegram Integration</h2>
                  </div>
                  <div className={`flex items-center space-x-2 px-3 py-1 rounded-full border ${
                    telegramStatus?.connected 
                      ? 'bg-blue-500/10 border-blue-500/20 text-blue-400' 
                      : 'bg-gray-500/10 border-gray-500/20 text-gray-400'
                  }`}>
                    <div className={`w-2 h-2 rounded-full ${
                      telegramStatus?.connected ? 'bg-blue-400 animate-pulse' : 'bg-gray-400'
                    }`}></div>
                    <span className="text-sm font-semibold">
                      {telegramStatus?.connected ? 'Connected' : 'Not Connected'}
                    </span>
                  </div>
                </div>
                
                {telegramStatus?.configured ? (
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center space-x-3 p-3 bg-blue-500/10 rounded-xl border border-blue-500/20 flex-1">
                      <CheckCircle className="w-5 h-5 text-blue-400 flex-shrink-0" />
                      <div>
                        <p className="text-white font-semibold text-sm">Telegram is configured!</p>
                        <p className="text-gray-400 text-xs">Bot is active and ready to send notifications.</p>
                      </div>
                    </div>
                    <Link
                      href="/dashboard/telegram"
                      className="flex items-center justify-center space-x-2 px-4 py-2 bg-white/5 hover:bg-white/10 text-white rounded-xl transition-all font-medium border border-white/10 hover:border-white/20"
                    >
                      <Settings className="w-4 h-4" />
                      <span>Manage</span>
                    </Link>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-4">
                    <p className="text-gray-400 text-sm">Connect Telegram to receive email summaries via your bot.</p>
                    <Link
                      href="/dashboard/telegram"
                      className="group flex items-center justify-center space-x-2 px-4 py-2 bg-gradient-to-r from-blue-500 to-cyan-500 text-white rounded-xl font-bold hover:shadow-lg hover:shadow-blue-500/30 transition-all"
                    >
                      <span>Configure</span>
                      <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right Column: System Status - matches combined height */}
          <div className="p-1 bg-gradient-to-br from-white/10 to-white/5 rounded-2xl">
            <div className="h-full bg-slate-900/50 backdrop-blur-md rounded-2xl p-6 border border-white/5">
              <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
                <Zap className="w-5 h-5 text-yellow-500" />
                System Status
              </h2>
              <div className="space-y-4">
                {[
                  { icon: Clock, label: 'Response Time', value: responseTime, color: 'text-cyan-400' },
                  { icon: Shield, label: 'Security Score', value: securityScore, color: 'text-green-400' },
                  { icon: Users, label: 'Active Filters', value: activeFiltersCount, color: 'text-purple-400' },
                  { icon: Globe, label: 'Region', value: location.country || 'Global', color: 'text-blue-400' },
                  { icon: Activity, label: 'System Health', value: systemHealth?.status === 'ok' ? 'Healthy' : 'Checking...', color: 'text-emerald-400' },
                ].map((item) => (
                  <div key={item.label} className="flex items-center justify-between p-4 bg-white/5 backdrop-blur-sm rounded-xl border border-white/10 hover:border-white/20 transition-colors">
                    <div className="flex items-center space-x-3">
                      <item.icon className={`w-5 h-5 ${item.color}`} />
                      <span className="text-gray-400 text-sm font-medium">{item.label}</span>
                    </div>
                    <span className="text-white font-bold">{item.value}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Email Processing Status */}
        <div className="mb-8">
          <ProcessingStatusCard />
        </div>

        {/* Quick Actions */}
        <div>
          <h2 className="text-2xl font-bold text-white mb-6">Quick Actions</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { 
                icon: Filter, 
                title: 'Manage Filters', 
                desc: 'Set up whitelist and blacklist rules', 
                path: '/dashboard/filters',
                color: 'from-cyan-500/10 to-blue-500/10',
                iconColor: 'from-cyan-500 to-blue-600'
              },
              { 
                icon: Zap, 
                title: 'AI Config', 
                desc: 'Configure AI model (Generic, Claude, xAI)', 
                path: '/dashboard/ai-config',
                color: 'from-purple-500/10 to-pink-500/10',
                iconColor: 'from-purple-500 to-pink-600'
              },
              { 
                icon: Bell, 
                title: 'Notifications', 
                desc: 'Manage notification preferences', 
                path: '/dashboard/notifications',
                color: 'from-pink-500/10 to-orange-500/10',
                iconColor: 'from-pink-500 to-orange-600'
              },
            ].map((action) => (
              <Link
                key={action.path}
                href={action.path}
                className={`group block text-left p-6 bg-gradient-to-br ${action.color} backdrop-blur-sm rounded-2xl border border-white/10 hover:border-cyan-500/50 transition-all duration-300 hover:transform hover:scale-105`}
              >
                <div className={`inline-flex w-14 h-14 bg-gradient-to-br ${action.iconColor} rounded-xl items-center justify-center mb-4 group-hover:scale-110 transition-transform shadow-lg`}>
                  <action.icon className="w-7 h-7 text-white" />
                </div>
                <h3 className="text-xl font-bold text-white mb-2">{action.title}</h3>
                <p className="text-gray-400 text-sm mb-4">{action.desc}</p>
                <div className="flex items-center text-cyan-400 text-sm font-semibold group-hover:text-cyan-300">
                  <span>Configure</span>
                  <ArrowRight className="w-4 h-4 ml-1 group-hover:translate-x-1 transition-transform" />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
