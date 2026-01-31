'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/authStore';
import { useQuery } from '@tanstack/react-query';
import { userAPI, emailAPI, whatsappAPI } from '@/lib/api';
import { useUserLocation } from '@/hooks/useUserLocation';
import { 
  Mail, MessageSquare, Filter, Settings, LogOut, Loader2, 
  TrendingUp, Zap, CheckCircle, ArrowRight, Bell, Shield,
  BarChart3, Activity, Clock, Users, MapPin, Globe
} from 'lucide-react';
import toast from 'react-hot-toast';

export default function DashboardPage() {
  const router = useRouter();
  const { isAuthenticated, user, logout } = useAuthStore();
  const { location, loading: locationLoading } = useUserLocation();

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
    }
  }, [isAuthenticated, router]);

  // Sync location to backend if needed (optional implementation stub)
  useEffect(() => {
    if (isAuthenticated && location.city) {
      // In a real implementation: userAPI.updateLocation(location);
      console.log('User location detected:', location);
    }
  }, [isAuthenticated, location]);

  const { data: profile, isLoading: profileLoading } = useQuery({
    queryKey: ['profile'],
    queryFn: async () => {
      const res = await userAPI.getProfile();
      return res.data.user;
    },
    enabled: isAuthenticated,
  });

  const { data: emailStats } = useQuery({
    queryKey: ['email-stats'],
    queryFn: async () => {
      const res = await emailAPI.getStats();
      return res.data.stats;
    },
    enabled: isAuthenticated,
  });

  const { data: whatsappStatus } = useQuery({
    queryKey: ['whatsapp-status'],
    queryFn: async () => {
      const res = await whatsappAPI.getStatus();
      return res.data;
    },
    enabled: isAuthenticated,
  });

  const handleLogout = () => {
    logout();
    toast.success('Logged out successfully');
    router.push('/');
  };

  if (!isAuthenticated || profileLoading) {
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
            { icon: Filter, label: 'Filters', path: '/dashboard/filters' },
            { icon: Bell, label: 'Notifications', path: '/dashboard/notifications' },
            { icon: Zap, label: 'AI Config', path: '/dashboard/ai-config' },
            { icon: Mail, label: 'Email Accounts', path: '/dashboard/email-accounts' },
            { icon: Settings, label: 'Settings', path: '/dashboard/settings' },
          ].map((item) => (
            <button
              key={item.path}
              onClick={() => router.push(item.path)}
              className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl transition-all duration-200 group ${
                item.active
                  ? 'bg-gradient-to-r from-cyan-500/20 to-purple-500/20 border border-cyan-500/50 text-white shadow-lg shadow-purple-900/20'
                  : 'text-gray-400 hover:bg-white/5 hover:text-white'
              }`}
            >
              <item.icon className={`w-5 h-5 ${item.active ? 'text-cyan-400' : 'text-gray-500 group-hover:text-cyan-400'} transition-colors`} />
              <span className="font-medium">{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="absolute bottom-6 left-6 right-6">
          <div className="flex items-center space-x-3 p-3 bg-white/5 rounded-xl border border-white/10 mb-3 backdrop-blur-sm">
            <img
              src={profile?.profilePicture || '/default-avatar.png'}
              alt={profile?.name}
              className="w-10 h-10 rounded-full border-2 border-purple-500/30"
            />
            <div className="flex-1 min-w-0">
              <p className="text-white text-sm font-medium truncate">{profile?.name}</p>
              <p className="text-gray-400 text-xs truncate">{profile?.email}</p>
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
          
          {/* Location Badge */}
          {location.city && (
            <div className="hidden md:flex items-center space-x-3 bg-white/5 backdrop-blur-md px-4 py-2 rounded-full border border-white/10">
              <div className="p-2 bg-gradient-to-r from-cyan-500 to-purple-500 rounded-full">
                <MapPin className="w-4 h-4 text-white" />
              </div>
              <div className="flex flex-col">
                <span className="text-xs text-gray-400 uppercase font-bold tracking-wider">Current Location</span>
                <span className="text-sm font-bold text-white">{location.city}, {location.country}</span>
              </div>
              <div className="h-8 w-[1px] bg-white/10 mx-2"></div>
              <div className="flex flex-col">
                <span className="text-xs text-gray-400 uppercase font-bold tracking-wider">Timezone</span>
                <span className="text-sm font-bold text-cyan-400">{location.timezone}</span>
              </div>
            </div>
          )}
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          {[
            { 
              label: 'Total Emails', 
              value: emailStats?.total || 0, 
              icon: Mail, 
              color: 'from-cyan-500 to-blue-600',
              bgColor: 'from-cyan-500/10 to-blue-500/10',
              trend: '+12%'
            },
            { 
              label: 'Processed Today', 
              value: emailStats?.today || 0, 
              icon: MessageSquare, 
              color: 'from-purple-500 to-pink-600',
              bgColor: 'from-purple-500/10 to-pink-500/10',
              trend: '+8%'
            },
            { 
              label: 'Filtered', 
              value: emailStats?.filtered || 0, 
              icon: Filter, 
              color: 'from-pink-500 to-orange-600',
              bgColor: 'from-pink-500/10 to-orange-500/10',
              trend: '+5%'
            },
            { 
              label: 'Success Rate', 
              value: '99.9%', 
              icon: TrendingUp, 
              color: 'from-green-500 to-emerald-600',
              bgColor: 'from-green-500/10 to-emerald-500/10',
              trend: '+0.1%'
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
                  <span className="text-green-400 text-sm font-semibold bg-green-500/10 px-2 py-1 rounded-lg border border-green-500/20">{stat.trend}</span>
                </div>
                <p className="text-gray-400 text-sm mb-1 font-medium">{stat.label}</p>
                <p className="text-3xl font-black text-white tracking-tight">{stat.value}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          {/* WhatsApp Status */}
          <div className="lg:col-span-2 p-1 bg-gradient-to-br from-white/10 to-white/5 rounded-2xl">
            <div className="h-full bg-slate-900/50 backdrop-blur-md rounded-2xl p-6 border border-white/5">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-green-500/20 rounded-lg">
                    <MessageSquare className="w-6 h-6 text-green-400" />
                  </div>
                  <h2 className="text-2xl font-bold text-white">WhatsApp Integration</h2>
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
                <div className="space-y-4">
                  <div className="flex items-center space-x-3 p-4 bg-green-500/10 rounded-xl border border-green-500/20">
                    <CheckCircle className="w-6 h-6 text-green-400" />
                    <div>
                      <p className="text-white font-semibold">WhatsApp is configured!</p>
                      <p className="text-gray-400 text-sm">You are receiving email summaries in <span className="text-white font-bold">{location.city ? location.city : 'your'}</span> timezone.</p>
                    </div>
                  </div>
                  <button
                    onClick={() => router.push('/dashboard/whatsapp')}
                    className="w-full flex items-center justify-center space-x-2 px-6 py-3 bg-white/5 hover:bg-white/10 text-white rounded-xl transition-all font-medium border border-white/10 hover:border-white/20"
                  >
                    <Settings className="w-4 h-4" />
                    <span>Manage Configuration</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  <p className="text-gray-400">Connect WhatsApp to start receiving email summaries directly to your phone.</p>
                  <button
                    onClick={() => router.push('/dashboard/whatsapp')}
                    className="group w-full flex items-center justify-center space-x-2 px-6 py-4 bg-gradient-to-r from-cyan-500 to-purple-600 text-white rounded-xl font-bold hover:shadow-2xl hover:shadow-purple-500/30 transition-all transform hover:-translate-y-0.5"
                  >
                    <span>Configure WhatsApp</span>
                    <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Quick Stats */}
          <div className="p-6 bg-white/5 backdrop-blur-sm rounded-2xl border border-white/10">
            <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
              <Zap className="w-5 h-5 text-yellow-500" />
              System Status
            </h2>
            <div className="space-y-4">
              {[
                { icon: Clock, label: 'Response Time', value: '< 2s', color: 'text-cyan-400' },
                { icon: Shield, label: 'Security Score', value: 'A+', color: 'text-green-400' },
                { icon: Users, label: 'Active Filters', value: profile?.filters?.length || 0, color: 'text-purple-400' },
                { icon: Globe, label: 'Region', value: location.country || 'Global', color: 'text-blue-400' },
              ].map((item) => (
                <div key={item.label} className="flex items-center justify-between p-4 bg-white/5 rounded-xl border border-white/5 hover:border-white/10 transition-colors">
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
              <button
                key={action.path}
                onClick={() => router.push(action.path)}
                className={`group text-left p-6 bg-gradient-to-br ${action.color} backdrop-blur-sm rounded-2xl border border-white/10 hover:border-cyan-500/50 transition-all duration-300 hover:transform hover:scale-105`}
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
              </button>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
