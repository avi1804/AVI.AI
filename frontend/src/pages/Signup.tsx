import { useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import api from '../services/api';
import { toast } from 'sonner';
import { useAuthStore } from '../store/authStore';
import { useGoogleLogin } from '@react-oauth/google';
import { useNotificationStore } from '../store/notificationStore';
import { motion } from 'framer-motion';
import { User, Mail, Lock, ArrowRight, Loader2 } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { liquidGlass } from '../lib/liquidGlass';

const formSchema = z.object({
  full_name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

type FormValues = z.infer<typeof formSchema>;

export default function Signup() {
  const navigate = useNavigate();
  const glassRef = useRef<HTMLDivElement>(null);
  const { showNotification } = useNotificationStore();
  const { setToken, setUser } = useAuthStore();
  
  const handleGoogleLogin = useGoogleLogin({
    onSuccess: async (tokenResponse) => {
      try {
        const res = await api.post('/auth/google', { token: tokenResponse.access_token });
        const token = res.data.access_token;
        setToken(token);
        
        const userRes = await api.get('/auth/me', {
          headers: { Authorization: `Bearer ${token}` }
        });
        setUser(userRes.data);
        
        if (!userRes.data.onboarding_completed) {
          navigate('/onboarding');
        } else {
          navigate('/dashboard');
        }
        showNotification('Successfully logged in with Google', 'success');
      } catch (err: any) {
        showNotification(err.response?.data?.detail || 'An error occurred during Google signup', 'error');
      }
    },
    onError: () => {
      showNotification('Google login failed', 'error');
    }
  });

  useEffect(() => {
    if (glassRef.current) {
      const lg = liquidGlass(glassRef.current);
      return () => lg.destroy();
    }
  }, []);

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
  });

  const onSubmit = async (data: FormValues) => {
    try {
      await api.post('/auth/signup', data);
      navigate('/login');
      showNotification('Account created successfully. Please sign in.', 'success');
    } catch (err: any) {
      showNotification(err.response?.data?.detail || 'An error occurred during signup', 'error');
    }
  };

  return (
    <div ref={glassRef} className="w-full liquid-glass-card rounded-[28px] overflow-hidden relative">
      {/* Subtle top highlight */}
      <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-indigo-500/50 to-transparent" />
      
      <div className="p-8 sm:p-10">
        <div className="text-center mb-10">
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="flex items-center justify-center gap-3 mb-2"
          >
            <img src="/logo.png" alt="Avi AI Logo" className="w-10 h-10 object-contain" />
            <h2 className="text-2xl font-bold text-white tracking-tight">Avi AI</h2>
          </motion.div>
          <motion.p 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="text-zinc-400 text-sm"
          >
            Enter your details below to get started
          </motion.p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 overflow-hidden">
          <motion.div 
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.3, delay: 0.2 }}
            className="space-y-2"
          >
            <label className="text-xs font-semibold text-zinc-300 uppercase tracking-wider ml-1">Full Name</label>
            <div className="relative group">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-zinc-500 group-focus-within:text-indigo-400 transition-colors">
                <User className="h-5 w-5" />
              </div>
              <input
                id="full_name"
                type="text"
                placeholder="John Doe"
                className="w-full bg-white/[0.03] border border-white/[0.05] rounded-xl py-3.5 pl-12 pr-4 text-white placeholder-zinc-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500/50 transition-all shadow-inner"
                {...register('full_name')}
              />
            </div>
            {errors.full_name && <p className="text-xs text-rose-400 ml-1">{errors.full_name.message}</p>}
          </motion.div>

          <motion.div 
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.3, delay: 0.3 }}
            className="space-y-2"
          >
            <label className="text-xs font-semibold text-zinc-300 uppercase tracking-wider ml-1">Email Address</label>
            <div className="relative group">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-zinc-500 group-focus-within:text-indigo-400 transition-colors">
                <Mail className="h-5 w-5" />
              </div>
              <input
                id="email"
                type="email"
                placeholder="m@example.com"
                className="w-full bg-white/[0.03] border border-white/[0.05] rounded-xl py-3.5 pl-12 pr-4 text-white placeholder-zinc-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500/50 transition-all shadow-inner"
                {...register('email')}
              />
            </div>
            {errors.email && <p className="text-xs text-rose-400 ml-1">{errors.email.message}</p>}
          </motion.div>

          <motion.div 
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.3, delay: 0.4 }}
            className="space-y-2"
          >
            <label className="text-xs font-semibold text-zinc-300 uppercase tracking-wider ml-1">Password</label>
            <div className="relative group">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-zinc-500 group-focus-within:text-indigo-400 transition-colors">
                <Lock className="h-5 w-5" />
              </div>
              <input
                id="password"
                type="password"
                placeholder="••••••••"
                className="w-full bg-white/[0.03] border border-white/[0.05] rounded-xl py-3.5 pl-12 pr-4 text-white placeholder-zinc-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500/50 transition-all shadow-inner"
                {...register('password')}
              />
            </div>
            {errors.password && <p className="text-xs text-rose-400 ml-1">{errors.password.message}</p>}
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.5 }}
            className="pt-2"
          >
            <button
              type="submit"
              disabled={isSubmitting}
              className="group relative w-full flex items-center justify-center gap-2 bg-white text-black font-semibold rounded-xl py-3.5 px-4 transition-all hover:bg-zinc-200 active:scale-[0.98] disabled:opacity-70 disabled:cursor-not-allowed overflow-hidden"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Creating account...
                </>
              ) : (
                <>
                  Create account
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                </>
              )}
            </button>
          </motion.div>

          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.6 }}
            className="mt-6"
          >
            <div className="relative flex items-center py-2">
              <div className="flex-grow border-t border-white/[0.05]"></div>
              <span className="flex-shrink-0 mx-4 text-xs text-zinc-500 uppercase tracking-widest font-medium">Or continue with</span>
              <div className="flex-grow border-t border-white/[0.05]"></div>
            </div>
            
            <div className="mt-4">
              <button 
                type="button"
                onClick={() => handleGoogleLogin()}
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-white/[0.02] border border-white/[0.05] hover:bg-white/[0.06] transition-colors text-sm text-zinc-300 font-medium"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                  <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                  <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                  <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                </svg>
                Google
              </button>
            </div>
          </motion.div>
          
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3, delay: 0.6 }}
            className="text-center pt-2"
          >
            <p className="text-sm text-zinc-400">
              Already have an account?{' '}
              <Link to="/login" className="text-white hover:text-indigo-400 transition-colors font-medium">
                Sign in
              </Link>
            </p>
          </motion.div>
        </form>
      </div>
    </div>
  );
}
