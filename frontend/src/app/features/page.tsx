'use client';

import Link from 'next/link';
import { Mail, ArrowRight, Zap, BrainCircuit, Shield, CheckCircle, Smartphone, Globe, Lock } from 'lucide-react';

export default function FeaturesPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 overflow-x-hidden selection:bg-purple-500/30">
       
       {/* Animated background blobs */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-purple-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-cyan-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob animation-delay-2000"></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-80 h-80 bg-pink-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob animation-delay-4000"></div>
      </div>

      {/* Header */}
      <header className="fixed w-full z-50 bg-slate-900/80 backdrop-blur-xl border-b border-white/5 transition-all duration-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex justify-between items-center">
             <Link href="/" className="flex items-center space-x-3 group cursor-pointer">
              <div className="relative">
                <div className="absolute inset-0 bg-gradient-to-r from-cyan-500 to-purple-600 rounded-xl blur opacity-75 group-hover:opacity-100 transition-opacity duration-300"></div>
                <div className="relative bg-slate-900 p-2.5 rounded-xl border border-white/10">
                  <Mail className="w-6 h-6 text-white" />
                </div>
              </div>
              <h1 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-gray-400">EmailFlow AI</h1>
            </Link>
            
            <div className="hidden md:flex items-center space-x-8">
              <Link href="/features" className="text-sm font-medium text-white shadow-lg shadow-purple-500/20 rounded-lg px-2 py-1 transform scale-105">Features</Link>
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
        <div className="text-center mb-20 animate-fade-in-up">
          <div className="inline-flex items-center justify-center p-3 rounded-2xl bg-gradient-to-br from-purple-500/20 to-indigo-500/20 border border-purple-500/30 mb-8 animate-bounce-subtle">
             <Zap className="w-10 h-10 text-purple-400" />
          </div>
          <h1 className="text-5xl md:text-7xl font-black mb-6 leading-tight">
            <span className="bg-clip-text text-transparent bg-gradient-to-r from-white to-gray-400">Supercharged</span><br/>
            <span className="bg-clip-text text-transparent bg-gradient-to-r from-cyan-400 via-purple-400 to-pink-400 animate-gradient-x">Features.</span>
          </h1>
          <p className="text-xl text-gray-400 max-w-2xl mx-auto leading-relaxed">
            Everything you need to master your inbox with the power of next-generation AI.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-24">
          {[
            {
              icon: BrainCircuit,
              title: "Multi-Model Intelligence",
              desc: "Seamlessly switch between GPT-4, Claude 3, Gemini, xAI (Grok), and DeepSeek. Bring your own keys for maximum privacy.",
              color: "from-pink-500 to-rose-500"
            },
            {
              icon: Smartphone,
              title: "WhatsApp Sync",
              desc: "Get urgent summaries delivered to your WhatsApp. Reply via voice note or text directly from the chat.",
              color: "from-green-500 to-emerald-500"
            },
            {
              icon: Zap,
              title: "Instant Summaries",
              desc: "Long threads condensed into bullet points. Know the 'Action Required' and 'Key Decisions' in seconds.",
              color: "from-yellow-400 to-orange-500"
            },
            {
              icon: Shield,
              title: "Smart Filtering",
              desc: "Advanced rule engine to block newsletters and cold outreach. Focus only on what matters.",
              color: "from-blue-500 to-cyan-500"
            },
            {
              icon: Globe,
              title: "Location Aware",
              desc: "Automatic timezone detection ensures your scheduled replies and summaries hit at the perfect time.",
              color: "from-purple-500 to-indigo-500"
            },
            {
              icon: Lock,
              title: "Enterprise Security",
              desc: "Bank-grade encryption for your API keys and data. We never train on your emails.",
              color: "from-red-500 to-pink-600"
            }
          ].map((feature, i) => (
            <div key={i} className="group relative p-8 bg-slate-800/40 backdrop-blur-sm rounded-3xl border border-white/5 hover:border-white/20 transition-all duration-300 hover:-translate-y-2 overflow-hidden shadow-xl">
               <div className={`absolute inset-0 bg-gradient-to-br ${feature.color} opacity-0 group-hover:opacity-10 transition-opacity duration-500`}></div>
               <div className={`w-14 h-14 bg-gradient-to-br ${feature.color} rounded-2xl flex items-center justify-center mb-6 shadow-lg transform group-hover:scale-110 transition-transform duration-300 relative z-10`}>
                  <feature.icon className="w-7 h-7 text-white" />
                </div>
                <h3 className="text-xl font-bold text-white mb-3 relative z-10">{feature.title}</h3>
                <p className="text-gray-400 leading-relaxed relative z-10">{feature.desc}</p>
            </div>
          ))}
        </div>
        
         {/* Carousel for Features Page too */}
        <div className="w-full py-12 px-0 border-y border-white/5 bg-white/[0.02] backdrop-blur-md relative overflow-hidden group">
           <div className="max-w-7xl mx-auto px-4 text-center mb-8">
             <h3 className="text-lg font-semibold text-gray-400 uppercase tracking-widest">Supported AI Models</h3>
           </div>
           
            <div className="absolute top-0 bottom-0 left-0 w-24 bg-gradient-to-r from-slate-900 to-transparent z-20"></div>
           <div className="absolute top-0 bottom-0 right-0 w-24 bg-gradient-to-l from-slate-900 to-transparent z-20"></div>

           <div className="flex overflow-hidden">
             <div className="flex animate-infinite-scroll space-x-16 min-w-full hover:pause-animation">
                {[
                  { src: "/OpenAI_Logo.svg", h: "h-10 md:h-12" },
                  { src: "/Anthropic_logo.svg", h: "h-6 md:h-8" }, 
                  { src: "/Google_Gemini_logo_2025.svg", h: "h-10 md:h-12" },
                  { src: "/XAI_Logo.svg", h: "h-8 md:h-10" },
                  { src: "/DeepSeek_logo.svg", h: "h-10 md:h-12" },
                  { src: "/Z.ai_(company_logo).svg", h: "h-10 md:h-12" },
                ].map((logo, i) => (
                  <div key={i} className="flex-shrink-0 flex items-center justify-center grayscale opacity-60 hover:grayscale-0 hover:opacity-100 transition-all duration-300 hover:scale-110">
                    <img src={logo.src} className={`${logo.h} w-auto invert`} alt="logo" />
                  </div>
                ))}
                <div className="w-0"></div>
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
      </main>
      
      <style jsx>{`
        @keyframes infinite-scroll { from { transform: translateX(0); } to { transform: translateX(-50%); } }
        .animate-infinite-scroll { animation: infinite-scroll 25s linear infinite; }
        .animate-blob { animation: blob 7s infinite; }
        .animation-delay-2000 { animation-delay: 2s; }
        .animation-delay-4000 { animation-delay: 4s; }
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
