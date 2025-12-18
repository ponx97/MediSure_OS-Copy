
import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { userService } from '../services/userService';
import { User } from '../types';
import { ShieldCheck, Activity, Loader2, Mail, Lock, ArrowRight, Info, AlertCircle } from 'lucide-react';

interface LoginProps {
  onLogin: (user: User) => void;
}

const Login: React.FC<LoginProps> = ({ onLogin }) => {
  const [demoUsers, setDemoUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState('it@chimas.co.zw');
  const [password, setPassword] = useState('Calm2025');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const data = await userService.getAll();
        // Just take a few for the demo strip
        setDemoUsers(data?.slice(0, 4) || []);
      } catch (e) {
        console.error("Failed to fetch users for login demo", e);
      } finally {
        setLoading(false);
      }
    };
    fetchUsers();
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
        const user = await api.login({ email, password });
        if (user) {
            onLogin(user);
        }
    } catch (err: any) {
        setError(err.message || "Authentication failed. Please try again.");
    } finally {
        setIsSubmitting(false);
    }
  };

  const quickLogin = (userEmail: string, pass: string) => {
    setEmail(userEmail);
    setPassword(pass);
    // Directly trigger login for convenience in this demo
    setTimeout(() => {
        const btn = document.getElementById('login-submit-btn');
        btn?.click();
    }, 100);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4">
      {/* Background Decor */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-[10%] -left-[10%] w-[40%] h-[40%] bg-teal-500/5 rounded-full blur-3xl"></div>
        <div className="absolute -bottom-[10%] -right-[10%] w-[40%] h-[40%] bg-blue-500/5 rounded-full blur-3xl"></div>
      </div>

      <div className="w-full max-w-[1100px] grid grid-cols-1 lg:grid-cols-2 bg-white rounded-3xl shadow-2xl shadow-slate-200/50 overflow-hidden border border-slate-100 z-10">
        
        {/* Left Side: Branding & Info */}
        <div className="hidden lg:flex flex-col justify-between p-12 bg-slate-900 text-white relative overflow-hidden">
          <div className="absolute inset-0 opacity-10">
            <div className="absolute inset-0" style={{backgroundImage: 'radial-gradient(#ffffff 1px, transparent 1px)', backgroundSize: '30px 30px'}}></div>
          </div>
          
          <div className="relative z-10">
            <div className="flex items-center space-x-3 mb-12">
              <div className="p-2 bg-teal-500 rounded-xl">
                <Activity className="h-8 w-8 text-white" />
              </div>
              <span className="text-2xl font-bold tracking-tight">MediSure OS</span>
            </div>
            
            <h2 className="text-4xl font-bold leading-tight mb-6 text-slate-50">
              The operating system for <br />
              <span className="text-teal-400 font-extrabold italic">modern healthcare</span> insurance.
            </h2>
            
            <ul className="space-y-4 text-slate-400">
              <li className="flex items-center">
                <ShieldCheck className="h-5 w-5 mr-3 text-teal-500" />
                Enterprise RBAC & Security Compliance
              </li>
              <li className="flex items-center">
                <ShieldCheck className="h-5 w-5 mr-3 text-teal-500" />
                AI-Powered Claims Adjudication
              </li>
              <li className="flex items-center">
                <ShieldCheck className="h-5 w-5 mr-3 text-teal-500" />
                Real-time Provider Settlements
              </li>
            </ul>
          </div>

          <div className="relative z-10 pt-12 border-t border-slate-800">
            <p className="text-sm text-slate-500 font-medium">TRUSTED BY OVER 50+ NETWORKS NATIONWIDE</p>
          </div>
        </div>

        {/* Right Side: Login Form */}
        <div className="p-8 lg:p-16 flex flex-col justify-center">
          <div className="mb-10 text-center lg:text-left">
            <div className="lg:hidden inline-flex items-center justify-center p-3 bg-teal-500 rounded-2xl mb-6 shadow-lg shadow-teal-500/20">
              <Activity className="h-8 w-8 text-white" />
            </div>
            <h1 className="text-3xl font-bold text-slate-900 mb-2">Welcome Back</h1>
            <p className="text-slate-500">Please enter your administrative credentials</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-5">
            {error && (
              <div className="p-4 bg-red-50 border border-red-100 rounded-xl flex items-start animate-in fade-in slide-in-from-top-1">
                <AlertCircle className="h-5 w-5 text-red-500 mr-3 mt-0.5" />
                <p className="text-sm text-red-700">{error}</p>
              </div>
            )}

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
                <input 
                  type="email" 
                  required
                  placeholder="admin@medisure.co.zw"
                  className="w-full pl-12 pr-4 py-3.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-teal-500 focus:border-transparent outline-none transition-all text-slate-900"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center mb-2">
                <label className="block text-sm font-semibold text-slate-700">Password</label>
                <button type="button" className="text-xs font-bold text-teal-600 hover:text-teal-700">Forgot Password?</button>
              </div>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
                <input 
                  type="password" 
                  required
                  placeholder="••••••••"
                  className="w-full pl-12 pr-4 py-3.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-teal-500 focus:border-transparent outline-none transition-all text-slate-900"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
            </div>

            <button 
              id="login-submit-btn"
              type="submit"
              disabled={isSubmitting}
              className="w-full bg-slate-900 text-white py-4 rounded-xl font-bold hover:bg-slate-800 transition-all flex items-center justify-center shadow-lg shadow-slate-900/10 active:scale-[0.98] disabled:opacity-70"
            >
              {isSubmitting ? (
                <Loader2 className="h-5 w-5 animate-spin mr-2" />
              ) : (
                <>Sign in to Portal <ArrowRight className="h-5 w-5 ml-2" /></>
              )}
            </button>
          </form>

          {/* Quick Demo Login Section */}
          <div className="mt-12 pt-8 border-t border-slate-100">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center">
                <Info className="h-3 w-3 mr-1" /> System Administrator
              </h3>
            </div>
            
            <button
                onClick={() => quickLogin('it@chimas.co.zw', 'Calm2025')}
                className="w-full flex items-center p-3 rounded-xl border border-teal-100 bg-teal-50/30 hover:border-teal-500 hover:bg-teal-50 transition-all group mb-6"
              >
                <img 
                  src="https://ui-avatars.com/api/?name=IT+Admin&background=0d9488&color=fff" 
                  alt="" 
                  className="h-10 w-10 rounded-full mr-4 bg-slate-100 ring-2 ring-transparent group-hover:ring-teal-200 transition-all"
                />
                <div className="text-left">
                    <p className="text-sm font-bold text-slate-900">IT Administrator</p>
                    <p className="text-xs text-slate-500">it@chimas.co.zw (Calm2025)</p>
                </div>
            </button>

            {demoUsers.length > 0 && (
                <>
                    <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3">Other Roles</h3>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {demoUsers.map((user) => (
                        <button
                        key={user.id}
                        onClick={() => quickLogin(user.email, 'demo-password')}
                        className="flex flex-col items-center p-3 rounded-xl border border-slate-100 hover:border-teal-500 hover:bg-teal-50 transition-all group"
                        >
                        <img 
                            src={user.avatarUrl} 
                            alt="" 
                            className="h-8 w-8 rounded-full mb-2 bg-slate-100 ring-2 ring-transparent group-hover:ring-teal-200 transition-all"
                        />
                        <span className="text-[9px] font-bold text-slate-900 truncate w-full text-center">{user.name.split(' ')[0]}</span>
                        <span className="text-[8px] text-slate-400 uppercase font-medium">{user.role.toLowerCase()}</span>
                        </button>
                    ))}
                    </div>
                </>
            )}
          </div>
        </div>
      </div>

      <div className="mt-8 text-center text-xs text-slate-400">
        <p>&copy; {new Date().getFullYear()} MediSure Global Systems. All rights reserved.</p>
        <p className="mt-1">Authorized Access Only. All transactions are logged for audit purposes.</p>
      </div>
    </div>
  );
};

export default Login;
