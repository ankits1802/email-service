'use client';

import Link from 'next/link';
import { 
  ArrowRight, Shield, Zap, CheckCircle, Smartphone, 
  BrainCircuit, Globe, Mail, Play, Lock, Clock
} from 'lucide-react';

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 overflow-x-hidden selection:bg-purple-500/30">
      
      {/* Animated background blobs (Matching Login Page) */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-purple-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-cyan-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob animation-delay-2000"></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-80 h-80 bg-pink-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob animation-delay-4000"></div>
      </div>

      {/* Header */}
      <header className="fixed w-full z-50 bg-slate-900/80 backdrop-blur-xl border-b border-white/5 transition-all duration-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center space-x-3 group cursor-pointer">
              <div className="relative">
                <div className="absolute inset-0 bg-gradient-to-r from-cyan-500 to-purple-600 rounded-xl blur opacity-75 group-hover:opacity-100 transition-opacity duration-300"></div>
                <div className="relative bg-slate-900 p-2.5 rounded-xl border border-white/10">
                  <Mail className="w-6 h-6 text-white" />
                </div>
              </div>
              <h1 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-gray-400">EmailFlow AI</h1>
            </div>
            
            <div className="hidden md:flex items-center space-x-8">
              <Link href="/features" className="text-sm font-medium text-gray-300 hover:text-white hover:scale-105 transition-all">Features</Link>
              <Link href="/security" className="text-sm font-medium text-gray-300 hover:text-white hover:scale-105 transition-all">Security</Link>
              <Link href="/pricing" className="text-sm font-medium text-gray-300 hover:text-white hover:scale-105 transition-all">Pricing</Link>
            </div>

            <Link href="/login" className="px-6 py-2.5 bg-white text-slate-900 font-bold rounded-lg hover:bg-gray-100 transition-all shadow-lg hover:shadow-cyan-500/20 transform hover:-translate-y-0.5 active:translate-y-0">
              Sign In
            </Link>
          </div>
        </div>
      </header>

      <main className="relative pt-32 pb-20 px-4 max-w-7xl mx-auto z-10">
        {/* Hero Section */}
        <div className="text-center max-w-4xl mx-auto mb-20 animate-fade-in-up">
          <div className="inline-flex items-center space-x-2 px-3 py-1 bg-white/5 rounded-full border border-white/10 mb-8 backdrop-blur-sm animate-bounce-subtle">
            <span className="flex h-2 w-2 rounded-full bg-green-400 animate-pulse"></span>
            <span className="text-sm font-medium text-gray-300">v2.0 Now Available with DeepSeek & Z.ai</span>
          </div>
          
          <h1 className="text-5xl md:text-7xl font-black mb-6 leading-tight tracking-tight">
            <span className="bg-clip-text text-transparent bg-gradient-to-r from-white via-gray-200 to-gray-400">Master Your Inbox with</span><br />
            <span className="bg-clip-text text-transparent bg-gradient-to-r from-cyan-400 via-purple-400 to-pink-400 animate-gradient-x">Intelligent AI</span>
          </h1>
          
          <p className="text-xl md:text-2xl text-gray-400 mb-10 leading-relaxed max-w-2xl mx-auto">
            Auto-summarize emails, generate replies, and sync urgent alerts to WhatsApp. Powered by the world's best models.
          </p>
          
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link href="/login" className="w-full sm:w-auto px-8 py-4 bg-gradient-to-r from-cyan-500 to-purple-600 text-white font-bold text-lg rounded-xl shadow-lg shadow-purple-500/30 hover:shadow-purple-500/50 transform hover:-translate-y-1 transition-all duration-300 flex items-center justify-center gap-2 group">
              <span>Get Started Free</span>
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </Link>
            <button className="w-full sm:w-auto px-8 py-4 bg-white/5 text-white font-bold text-lg rounded-xl hover:bg-white/10 border border-white/10 hover:border-white/20 transition-all duration-300 flex items-center justify-center gap-2 backdrop-blur-sm group">
              <Play className="w-5 h-5 fill-current text-gray-400 group-hover:text-white transition-colors" />
              <span>Watch Demo</span>
            </button>
          </div>
        </div>

        {/* Feature Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-24">
          {[
            {
              icon: BrainCircuit,
              title: "Multi-Model AI",
              desc: "Switch between GPT-4, Claude 3, Gemini, Grok, and DeepSeek. Bring your own keys.",
              color: "from-pink-500 to-rose-500"
            },
            {
              icon: Smartphone,
              title: "WhatsApp Sync",
              desc: "Get urgent email summaries delivered instantly to your WhatsApp.",
              color: "from-green-500 to-emerald-500"
            },
            {
              icon: Shield,
              title: "Smart Filtering",
              desc: "Advanced rules to block noise and highlight what matters.",
              color: "from-blue-500 to-cyan-500"
            }
          ].map((feature, i) => (
            <div 
              key={i}
              className="group relative p-8 bg-slate-800/40 backdrop-blur-sm rounded-3xl border border-white/5 hover:border-white/20 transition-all duration-500 hover:-translate-y-2 overflow-hidden shadow-xl"
            >
              <div className={`absolute inset-0 bg-gradient-to-br ${feature.color} opacity-0 group-hover:opacity-10 transition-opacity duration-500`}></div>
              <div className={`w-14 h-14 bg-gradient-to-br ${feature.color} rounded-2xl flex items-center justify-center mb-6 shadow-lg transform group-hover:scale-110 transition-transform duration-500 relative z-10`}>
                <feature.icon className="w-7 h-7 text-white" />
              </div>
              <h3 className="text-xl font-bold text-white mb-3 relative z-10">{feature.title}</h3>
              <p className="text-gray-400 leading-relaxed relative z-10">{feature.desc}</p>
            </div>
          ))}
        </div>

        {/* Logo Carousel - Infinite Scroll */}
        <div className="w-full py-12 px-0 border-y border-white/5 bg-white/[0.02] backdrop-blur-md mb-24 relative overflow-hidden group">
           <div className="max-w-7xl mx-auto px-4 text-center mb-8">
             <h3 className="text-lg font-semibold text-gray-400 uppercase tracking-widest">Supported AI Models</h3>
           </div>
           
           {/* Masking for seamless edge fading */}
           <div className="absolute top-0 bottom-0 left-0 w-24 bg-gradient-to-r from-slate-900 to-transparent z-20"></div>
           <div className="absolute top-0 bottom-0 right-0 w-24 bg-gradient-to-l from-slate-900 to-transparent z-20"></div>

           <div className="flex overflow-hidden">
             {/* Carousel inner container */}
             <div className="flex animate-infinite-scroll space-x-16 min-w-full hover:pause-animation">
                {/* Logo Set 1 */}
                {[
                  { src: "/OpenAI_Logo.svg", h: "h-10 md:h-12" },
                  { src: "/Anthropic_logo.svg", h: "h-6 md:h-8" }, // Reduced height for Anthropic
                  { src: "/Google_Gemini_logo_2025.svg", h: "h-10 md:h-12" },
                  { src: "/XAI_Logo.svg", h: "h-8 md:h-10" },
                  { src: "/DeepSeek_logo.svg", h: "h-10 md:h-12" },
                  { src: "/Z.ai_(company_logo).svg", h: "h-10 md:h-12" },
                ].map((logo, i) => (
                  <div key={i} className="flex-shrink-0 flex items-center justify-center grayscale opacity-60 hover:grayscale-0 hover:opacity-100 transition-all duration-300 hover:scale-110">
                    <img src={logo.src} className={`${logo.h} w-auto invert`} alt="logo" />
                  </div>
                ))}
                
                {/* Spacer for seamless loop */}
                <div className="w-0"></div>

                 {/* Logo Set 2 (Duplicate for infinite loop) */}
                 {[
                  { src: "/OpenAI_Logo.svg", h: "h-10 md:h-12" },
                  { src: "/Anthropic_logo.svg", h: "h-6 md:h-8" }, 
                  { src: "/Google_Gemini_logo_2025.svg", h: "h-10 md:h-12" },
                  { src: "/XAI_Logo.svg", h: "h-8 md:h-10" },
                  { src: "/DeepSeek_logo.svg", h: "h-10 md:h-12" },
                  { src: "/Z.ai_(company_logo).svg", h: "h-10 md:h-12" },
                ].map((logo, i) => (
                  <div key={`dup-${i}`} className="flex-shrink-0 flex items-center justify-center grayscale opacity-60 hover:grayscale-0 hover:opacity-100 transition-all duration-300 hover:scale-110">
                    <img src={logo.src} className={`${logo.h} w-auto invert`} alt="logo" />
                  </div>
                ))}
             </div>
           </div>
        </div>

        {/* Social Proof / Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 max-w-5xl mx-auto mb-20">
           {[
             { label: "Emails Processed", value: "10M+", icon: Mail },
             { label: "Active Users", value: "50k+", icon: Globe },
             { label: "Hours Saved", value: "2M+", icon: Clock },
             { label: "Uptime", value: "99.9%", icon: Zap },
           ].map((stat, i) => (
              <div key={i} className="p-6 bg-slate-800/20 rounded-2xl border border-white/5 backdrop-blur-sm hover:bg-slate-800/40 transition-colors text-center group">
                <div className="mb-4 inline-flex p-3 rounded-full bg-cyan-500/10 text-cyan-400 group-hover:text-cyan-300 group-hover:scale-110 transition-all">
                   <stat.icon className="w-6 h-6" />
                </div>
                <h4 className="text-3xl font-black text-white mb-1 group-hover:text-cyan-400 transition-colors">{stat.value}</h4>
                <p className="text-sm font-medium text-gray-500 uppercase tracking-widest">{stat.label}</p>
              </div>
           ))}
        </div>
        
        {/* CTA Section */}
        <div className="mt-20 text-center">
          <div className="p-10 rounded-3xl bg-gradient-to-br from-cyan-900/20 to-purple-900/20 border border-white/10 backdrop-blur-xl max-w-3xl mx-auto">
             <h2 className="text-3xl font-bold mb-4">Ready to reclaim your time?</h2>
             <p className="text-gray-400 mb-8 max-w-lg mx-auto">Join thousands of professionals using AI to clear their inbox in minutes, not hours.</p>
             <Link href="/login" className="inline-flex items-center space-x-2 px-8 py-4 bg-white text-slate-900 font-bold text-lg rounded-xl hover:bg-gray-100 transition-all shadow-lg hover:shadow-cyan-500/20 transform hover:-translate-y-1">
                <span>Start Free Trial</span>
                <CheckCircle className="w-5 h-5 text-green-600" />
             </Link>
          </div>
        </div>
      </main>

      <footer className="border-t border-white/10 bg-slate-900/50 backdrop-blur-lg pt-16 pb-8">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <p className="text-gray-500 flex items-center justify-center gap-2">
            <span>© 2026 EmailFlow AI.</span>
            <span className="w-1 h-1 rounded-full bg-gray-700"></span>
            <span>Crafted for productivity.</span>
          </p>
        </div>
      </footer>
      
      {/* Inline Styles for Infinite Scroll Animation */}
      <style jsx>{`
        @keyframes infinite-scroll {
          from { transform: translateX(0); }
          to { transform: translateX(-50%); }
        }
        .animate-infinite-scroll {
          animation: infinite-scroll 25s linear infinite;
        }
        .animate-blob {
          animation: blob 7s infinite;
        }
        .animation-delay-2000 {
          animation-delay: 2s;
        }
        .animation-delay-4000 {
          animation-delay: 4s;
        }
        @keyframes blob {
          0% { transform: translate(0px, 0px) scale(1); }
          33% { transform: translate(30px, -50px) scale(1.1); }
          66% { transform: translate(-20px, 20px) scale(0.9); }
          100% { transform: translate(0px, 0px) scale(1); }
        }
      `}</style>
    </div>
  );
}
