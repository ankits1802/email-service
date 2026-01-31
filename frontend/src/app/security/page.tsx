'use client';

import Link from 'next/link';
import { 
  Mail, Shield, Lock, FileKey, Eye, Server, Check, 
  AlertTriangle, Key, Globe, FileCheck, UserCheck 
} from 'lucide-react';

export default function SecurityPage() {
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
              <Link href="/security" className="text-sm font-medium text-white shadow-lg shadow-purple-500/20 rounded-lg px-2 py-1 transform scale-105">Security</Link>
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
          <div className="inline-flex items-center justify-center p-3 rounded-2xl bg-gradient-to-br from-green-500/20 to-emerald-500/20 border border-green-500/30 mb-8 animate-bounce-subtle">
             <Shield className="w-10 h-10 text-emerald-400" />
          </div>
          <h1 className="text-5xl md:text-6xl font-black mb-6 leading-tight">
             <span className="bg-clip-text text-transparent bg-gradient-to-r from-white to-gray-400">Security First,</span><br/>
             <span className="bg-clip-text text-transparent bg-gradient-to-r from-emerald-400 to-green-500">Always.</span>
          </h1>
          <p className="text-xl text-gray-400 max-w-3xl mx-auto leading-relaxed">
            Your trust is our foundation. We employ bank-grade security protocols, comprehensive compliance frameworks, and zero-trust architecture to ensure your data never leaves our secure enclave.
          </p>
        </div>

        {/* Core Pillars */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-20">
            <div className="p-8 bg-slate-800/40 backdrop-blur-sm rounded-3xl border border-white/5 hover:border-emerald-500/30 transition-all duration-300 group">
               <div className="p-3 bg-purple-500/10 rounded-xl w-fit mb-6 group-hover:scale-110 transition-transform">
                 <FileKey className="w-8 h-8 text-purple-400" />
               </div>
               <h3 className="text-2xl font-bold text-white mb-3">Bring Your Own Key</h3>
               <p className="text-gray-400 leading-relaxed mb-4">
                 Your API keys for OpenAI, Anthropic, or DeepSeek are stored locally or encrypted with AES-256 GCM. We act as a pass-through layer only.
               </p>
            </div>

            <div className="p-8 bg-slate-800/40 backdrop-blur-sm rounded-3xl border border-white/5 hover:border-emerald-500/30 transition-all duration-300 group">
               <div className="p-3 bg-blue-500/10 rounded-xl w-fit mb-6 group-hover:scale-110 transition-transform">
                 <Eye className="w-8 h-8 text-blue-400" />
               </div>
               <h3 className="text-2xl font-bold text-white mb-3">Zero Data Training</h3>
               <p className="text-gray-400 leading-relaxed mb-4">
                 Our legal agreements with AI providers strictly prohibit model training on your data. Your emails are for your eyes only.
               </p>
            </div>

            <div className="p-8 bg-slate-800/40 backdrop-blur-sm rounded-3xl border border-white/5 hover:border-emerald-500/30 transition-all duration-300 group">
               <div className="p-3 bg-red-500/10 rounded-xl w-fit mb-6 group-hover:scale-110 transition-transform">
                 <AlertTriangle className="w-8 h-8 text-red-400" />
               </div>
               <h3 className="text-2xl font-bold text-white mb-3">Anomaly Detection</h3>
               <p className="text-gray-400 leading-relaxed mb-4">
                 Real-time monitoring systems detect and block suspicious access patterns within milliseconds.
               </p>
            </div>
        </div>

        {/* Detailed Specs */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 mb-24">
             {/* Infrastructure */}
             <div className="bg-white/5 backdrop-blur-md rounded-3xl p-8 border border-white/10">
                <div className="flex items-center gap-3 mb-8">
                   <Server className="w-6 h-6 text-cyan-400" />
                   <h2 className="text-2xl font-bold text-white">Infrastructure & Network</h2>
                </div>
                <div className="space-y-6">
                   <div className="flex gap-4">
                      <div className="mt-1"><Check className="w-5 h-5 text-green-400" /></div>
                      <div>
                         <h4 className="text-white font-semibold">Global Edge Network</h4>
                         <p className="text-sm text-gray-400">Requests routed to the nearest secure node to minimize latency and exposure.</p>
                      </div>
                   </div>
                   <div className="flex gap-4">
                      <div className="mt-1"><Check className="w-5 h-5 text-green-400" /></div>
                      <div>
                         <h4 className="text-white font-semibold">DDoS Mitigation</h4>
                         <p className="text-sm text-gray-400">Enterprise-grade protection against volumetric and application-layer attacks.</p>
                      </div>
                   </div>
                   <div className="flex gap-4">
                      <div className="mt-1"><Check className="w-5 h-5 text-green-400" /></div>
                      <div>
                         <h4 className="text-white font-semibold">Immutability</h4>
                         <p className="text-sm text-gray-400">Infrastructure as Code (IaC) ensures no unauthorized configuration drifts.</p>
                      </div>
                   </div>
                </div>
             </div>

             {/* Encryption */}
             <div className="bg-white/5 backdrop-blur-md rounded-3xl p-8 border border-white/10">
                <div className="flex items-center gap-3 mb-8">
                   <Lock className="w-6 h-6 text-pink-400" />
                   <h2 className="text-2xl font-bold text-white">Encryption Standards</h2>
                </div>
                <div className="space-y-6">
                   <div className="flex gap-4">
                      <div className="mt-1"><Check className="w-5 h-5 text-green-400" /></div>
                      <div>
                         <h4 className="text-white font-semibold">Data at Rest</h4>
                         <p className="text-sm text-gray-400">AES-256 GCM encryption for all persistent data stores.</p>
                      </div>
                   </div>
                   <div className="flex gap-4">
                      <div className="mt-1"><Check className="w-5 h-5 text-green-400" /></div>
                      <div>
                         <h4 className="text-white font-semibold">Data in Transit</h4>
                         <p className="text-sm text-gray-400">TLS 1.3 (Transport Layer Security) forced on all connections.</p>
                      </div>
                   </div>
                   <div className="flex gap-4">
                      <div className="mt-1"><Check className="w-5 h-5 text-green-400" /></div>
                      <div>
                         <h4 className="text-white font-semibold">Key Management</h4>
                         <p className="text-sm text-gray-400">Keys rotated automatically every 90 days. Strict strict user isolation.</p>
                      </div>
                   </div>
                </div>
             </div>
        </div>

        {/* Compliance */}
        <div className="mb-24">
           <h2 className="text-3xl font-bold text-center mb-12">Compliance & Certifications</h2>
           <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                { name: "SOC 2 Type II", status: "Ready", icon: FileCheck },
                { name: "GDPR Compliant", status: "Verified", icon: Globe },
                { name: "HIPAA Capable", status: "Ready", icon: UserCheck },
              ].map((cert, i) => (
                <div key={i} className="flex items-center p-6 bg-slate-800/30 rounded-2xl border border-white/5 justify-between hover:bg-slate-800/50 transition-colors cursor-default">
                   <div className="flex items-center gap-4">
                      <cert.icon className="w-6 h-6 text-emerald-400" />
                      <span className="font-bold text-lg">{cert.name}</span>
                   </div>
                   <span className="px-3 py-1 bg-emerald-500/10 text-emerald-400 text-sm font-medium rounded-full border border-emerald-500/20">
                     {cert.status}
                   </span>
                </div>
              ))}
           </div>
        </div>

        {/* Access Control */}
        <div className="rounded-3xl bg-gradient-to-r from-emerald-900/20 to-cyan-900/20 border border-white/10 p-10 backdrop-blur-md">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
               <div>
                  <div className="inline-flex items-center space-x-2 px-3 py-1 bg-emerald-500/10 rounded-full border border-emerald-500/20 mb-6">
                    <Key className="w-4 h-4 text-emerald-400" />
                    <span className="text-xs font-bold text-emerald-400 uppercase">Access Control</span>
                  </div>
                  <h2 className="text-3xl font-bold mb-4">Enterprise-grade Access</h2>
                  <p className="text-gray-400 mb-6">
                    Manage your team with granular permissions. Enforce 2FA and SSO to ensure only the right people have access to your email insights.
                  </p>
                  <ul className="space-y-3">
                    <li className="flex items-center gap-2 text-gray-300">
                      <div className="w-1.5 h-1.5 rounded-full bg-emerald-400"></div> Single Sign-On (SSO) Support
                    </li>
                    <li className="flex items-center gap-2 text-gray-300">
                      <div className="w-1.5 h-1.5 rounded-full bg-emerald-400"></div> Role-Based Access Control (RBAC)
                    </li>
                    <li className="flex items-center gap-2 text-gray-300">
                      <div className="w-1.5 h-1.5 rounded-full bg-emerald-400"></div> Comprehensive Audit Logs
                    </li>
                  </ul>
               </div>
               <div className="flex justify-center">
                  <div className="relative">
                     <div className="absolute inset-0 bg-emerald-500/20 blur-3xl rounded-full"></div>
                     <Shield className="w-48 h-48 text-white relative z-10 opacity-90 drop-shadow-2xl" />
                  </div>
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
