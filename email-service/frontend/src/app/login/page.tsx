'use client';

import { useEffect, useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { authAPI } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';
import toast from 'react-hot-toast';
import { Loader2, Mail, ArrowRight, Shield, Zap, CheckCircle } from 'lucide-react';

function LoginPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [loading, setLoading] = useState(false);
  const { login, isAuthenticated, hasHydrated } = useAuthStore();

  useEffect(() => {
    // Wait for hydration before checking auth state
    if (!hasHydrated) return;
    
    if (isAuthenticated) {
      router.push('/dashboard');
      return;
    }

    const code = searchParams.get('code');
    if (code) {
      handleGoogleCallback(code);
    }
  }, [searchParams, isAuthenticated, hasHydrated, router]);

  const handleGoogleCallback = async (code: string) => {
    setLoading(true);
    try {
      const response = await authAPI.googleCallback(code);
      const { token, user } = response.data;
      
      // Store token and user in auth store
      login(token, user);
      
      // Wait a tick to ensure localStorage and zustand state are synced
      await new Promise(resolve => setTimeout(resolve, 100));
      
      toast.success('Successfully logged in!');
      
      // Use window.location for a full page reload to ensure clean state
      window.location.href = '/dashboard';
    } catch (error: any) {
      console.error('OAuth callback error:', error);
      const errorMessage = error.response?.data?.error?.message || 
                          error.response?.data?.message || 
                          'Login failed. Please try again.';
      toast.error(errorMessage);
      // Clear the code from URL to prevent retry loops
      window.history.replaceState({}, '', '/login');
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setLoading(true);
    try {
      const response = await authAPI.getGoogleAuthUrl();
      window.location.href = response.data.authUrl;
    } catch (error) {
      toast.error('Failed to initiate Google login');
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
        <div className="text-center">
          <div className="relative">
            <div className="absolute inset-0 bg-gradient-to-r from-cyan-500 to-purple-600 rounded-full blur-xl opacity-50 animate-pulse"></div>
            <Loader2 className="relative w-16 h-16 animate-spin text-white mx-auto mb-4" />
          </div>
          <p className="text-gray-300 text-lg">Authenticating...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center p-4 relative overflow-hidden">
      {/* Animated background blobs */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-purple-500 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-blob"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-cyan-500 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-blob animation-delay-2000"></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-80 h-80 bg-pink-500 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-blob animation-delay-4000"></div>
      </div>

      <div className="max-w-5xl w-full grid md:grid-cols-2 gap-8 items-center relative z-10">
        {/* Left side - Info */}
        <div className="text-white space-y-6 hidden md:block">
          <div className="inline-flex items-center space-x-2 px-4 py-2 bg-white/10 backdrop-blur-sm rounded-full border border-white/20 mb-4">
            <Zap className="w-4 h-4 text-cyan-400" />
            <span className="text-sm">Trusted by 10,000+ professionals</span>
          </div>
          
          <h1 className="text-5xl font-black leading-tight">
            Welcome to<br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-purple-400 to-pink-400">
              EmailFlow AI
            </span>
          </h1>
          
          <p className="text-xl text-gray-300">
            Never miss an important email again. Get AI-powered summaries delivered directly to WhatsApp.
          </p>

          <div className="space-y-4 pt-4">
            {[
              { icon: Shield, text: 'Enterprise-grade security' },
              { icon: Zap, text: 'Real-time AI processing' },
              { icon: CheckCircle, text: '99.9% uptime guarantee' },
            ].map((item, i) => (
              <div key={i} className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-gradient-to-br from-cyan-500/20 to-purple-500/20 backdrop-blur-sm rounded-xl flex items-center justify-center border border-white/10">
                  <item.icon className="w-5 h-5 text-cyan-400" />
                </div>
                <span className="text-gray-300">{item.text}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Right side - Login card */}
        <div className="relative">
          <div className="absolute inset-0 bg-gradient-to-br from-cyan-500/10 to-purple-500/10 rounded-3xl blur-2xl"></div>
          <div className="relative bg-white/5 backdrop-blur-lg rounded-3xl p-8 md:p-10 border border-white/10 shadow-2xl">
            <div className="text-center mb-8">
              <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-cyan-500 to-purple-600 rounded-2xl mb-4 shadow-lg shadow-purple-500/50">
                <Mail className="w-8 h-8 text-white" />
              </div>
              <h2 className="text-3xl font-bold text-white mb-2">
                Sign In
              </h2>
              <p className="text-gray-400">
                Access your AI-powered email dashboard
              </p>
            </div>

            <button
              onClick={handleGoogleLogin}
              disabled={loading}
              className="group w-full bg-gradient-to-r from-cyan-500 to-purple-600 text-white py-4 px-6 rounded-xl font-semibold hover:shadow-2xl hover:shadow-purple-500/50 transition-all duration-300 transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none flex items-center justify-center space-x-2"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24">
                <path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                <path fill="currentColor" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="currentColor" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                <path fill="currentColor" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
              </svg>
              <span>Continue with Google</span>
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </button>

            <div className="mt-6 text-center">
              <p className="text-sm text-gray-400">
                By signing in, you agree to our{' '}
                <a href="#" className="text-cyan-400 hover:underline">Terms</a>
                {' '}and{' '}
                <a href="#" className="text-cyan-400 hover:underline">Privacy Policy</a>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
        <div className="text-center">
          <div className="relative">
            <div className="absolute inset-0 bg-gradient-to-r from-cyan-500 to-purple-600 rounded-full blur-xl opacity-50 animate-pulse"></div>
            <Loader2 className="relative w-16 h-16 animate-spin text-white mx-auto mb-4" />
          </div>
          <p className="text-gray-300 text-lg">Loading...</p>
        </div>
      </div>
    }>
      <LoginPageContent />
    </Suspense>
  );
}
