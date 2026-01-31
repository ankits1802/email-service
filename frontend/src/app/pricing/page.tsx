'use client';

import Link from 'next/link';
import { Mail, Check, X, CreditCard } from 'lucide-react';

export default function PricingPage() {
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
              <Link href="/features" className="text-sm font-medium text-gray-300 hover:text-white hover:scale-105 transition-all">Features</Link>
              <Link href="/security" className="text-sm font-medium text-gray-300 hover:text-white hover:scale-105 transition-all">Security</Link>
              <Link href="/pricing" className="text-sm font-medium text-white shadow-lg shadow-purple-500/20 rounded-lg px-2 py-1 transform scale-105">Pricing</Link>
            </div>

            <Link href="/login" className="px-6 py-2.5 bg-white text-slate-900 font-bold rounded-lg hover:bg-gray-100 transition-all shadow-lg hover:shadow-cyan-500/20 transform hover:-translate-y-0.5 active:translate-y-0">
              Sign In
            </Link>
          </div>
        </div>
      </header>
      
      <main className="relative pt-32 pb-20 px-4 max-w-7xl mx-auto z-10">
         <div className="text-center mb-20 animate-fade-in-up">
          <div className="inline-flex items-center justify-center p-3 rounded-2xl bg-gradient-to-br from-cyan-500/20 to-blue-500/20 border border-cyan-500/30 mb-8 animate-bounce-subtle">
             <CreditCard className="w-10 h-10 text-cyan-400" />
          </div>
          <h1 className="text-5xl md:text-7xl font-black mb-6 leading-tight">
            <span className="bg-clip-text text-transparent bg-gradient-to-r from-white to-gray-400">Simple, Transparent</span><br/>
            <span className="bg-clip-text text-transparent bg-gradient-to-r from-cyan-400 to-blue-500">Pricing.</span>
          </h1>
          <p className="text-xl text-gray-400 max-w-2xl mx-auto leading-relaxed">
            Start for free. Bring your own keys for unlimited usage. No hidden fees.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-6xl mx-auto items-center">
           {/* Free Tier */}
           <div className="p-8 rounded-3xl bg-slate-800/40 backdrop-blur-sm border border-white/5 flex flex-col hover:border-white/20 hover:-translate-y-1 transition-all duration-300 hover:shadow-xl">
              <h3 className="text-xl font-bold text-gray-400 mb-2">Starter</h3>
              <div className="flex items-baseline gap-1 mb-6">
                <span className="text-4xl font-black text-white">$0</span>
                <span className="text-gray-500">/mo</span>
              </div>
              <p className="text-gray-400 mb-8 h-12">Perfect for trying out the power of AI email management.</p>
              
              <Link href="/login" className="w-full py-4 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-center transition-all border border-white/5">
                Get Started
              </Link>
              
              <div className="mt-8 space-y-4">
                 <div className="flex items-center gap-3"><Check className="w-5 h-5 text-green-400" /><span className="text-gray-300 font-medium">50 Emails/day</span></div>
                 <div className="flex items-center gap-3"><Check className="w-5 h-5 text-green-400" /><span className="text-gray-300 font-medium">Basic Summaries</span></div>
                 <div className="flex items-center gap-3"><Check className="w-5 h-5 text-green-400" /><span className="text-gray-300 font-medium">GPT-3.5 Only</span></div>
                 <div className="flex items-center gap-3 opacity-50"><X className="w-5 h-5 text-red-400" /><span className="text-gray-500">WhatsApp Sync</span></div>
              </div>
           </div>

           {/* Pro Tier (Highlighted) */}
           <div className="relative p-10 rounded-3xl bg-slate-900 border border-purple-500/50 flex flex-col shadow-2xl shadow-purple-900/40 transform scale-105 z-10 hover:-translate-y-2 transition-all duration-300">
              <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-gradient-to-r from-cyan-500 to-purple-600 text-white px-6 py-1.5 rounded-full text-sm font-bold shadow-lg tracking-wide uppercase">
                Most Popular
              </div>
              <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-purple-500/10 to-transparent pointer-events-none"></div>
              
              <h3 className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-purple-400 mb-2">Pro BYOK</h3>
              <div className="flex items-baseline gap-1 mb-6">
                <span className="text-5xl font-black text-white">$9</span>
                <span className="text-gray-500 font-medium">/mo</span>
              </div>
              <p className="text-gray-400 mb-8 h-12 leading-relaxed">Bring Your Own Keys. Unlimited usage with any provider you choose.</p>
              
              <Link href="/login" className="w-full py-4 rounded-xl bg-gradient-to-r from-cyan-500 to-purple-600 text-white font-bold text-center hover:shadow-lg hover:shadow-purple-500/40 transition-all hover:scale-[1.02]">
                Start Free Trial
              </Link>
              
              <div className="mt-8 space-y-4">
                 <div className="flex items-center gap-3"><Check className="w-5 h-5 text-cyan-400" /><span className="text-white font-medium">Unlimited Emails</span></div>
                 <div className="flex items-center gap-3"><Check className="w-5 h-5 text-cyan-400" /><span className="text-white font-medium">Use GPT-4, Claude 3, Gemini</span></div>
                 <div className="flex items-center gap-3"><Check className="w-5 h-5 text-cyan-400" /><span className="text-white font-medium">DeepSeek & xAI Support</span></div>
                 <div className="flex items-center gap-3"><Check className="w-5 h-5 text-cyan-400" /><span className="text-white font-medium">WhatsApp & Telegram</span></div>
                 <div className="flex items-center gap-3"><Check className="w-5 h-5 text-cyan-400" /><span className="text-white font-medium">Priority Support</span></div>
              </div>
           </div>

           {/* Enterprise Tier */}
           <div className="p-8 rounded-3xl bg-slate-800/40 backdrop-blur-sm border border-white/5 flex flex-col hover:border-white/20 hover:-translate-y-1 transition-all duration-300 hover:shadow-xl">
              <h3 className="text-xl font-bold text-gray-400 mb-2">Enterprise</h3>
              <div className="flex items-baseline gap-1 mb-6">
                <span className="text-4xl font-black text-white">Custom</span>
              </div>
              <p className="text-gray-400 mb-8 h-12">For large teams requiring custom integrations, SSO, and SLAs.</p>
              
              <Link href="mailto:sales@emailflow.ai" className="w-full py-4 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-center transition-all border border-white/5">
                Contact Sales
              </Link>
              
              <div className="mt-8 space-y-4">
                 <div className="flex items-center gap-3"><Check className="w-5 h-5 text-white" /><span className="text-gray-300 font-medium">SSO / SAML</span></div>
                 <div className="flex items-center gap-3"><Check className="w-5 h-5 text-white" /><span className="text-gray-300 font-medium">Custom Contracts</span></div>
                 <div className="flex items-center gap-3"><Check className="w-5 h-5 text-white" /><span className="text-gray-300 font-medium">Dedicated Manager</span></div>
                 <div className="flex items-center gap-3"><Check className="w-5 h-5 text-white" /><span className="text-gray-300 font-medium">On-Premise Option</span></div>
              </div>
           </div>
        </div>
      </main>

      <style jsx>{`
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
