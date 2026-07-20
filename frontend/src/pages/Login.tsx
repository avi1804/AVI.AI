import { useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import api from '../services/api';
import { useAuthStore } from '../store/authStore';
import { toast } from 'sonner';
import { useNotificationStore } from '../store/notificationStore';
import { useGoogleLogin } from '@react-oauth/google';
import { motion, AnimatePresence } from 'framer-motion';
import { Mail, Lock, ArrowRight, ShieldCheck, Loader2, ArrowLeft } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { liquidGlass } from '../lib/liquidGlass';

const formSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

type FormValues = z.infer<typeof formSchema>;

export default function Login() {
  const navigate = useNavigate();
  const { setToken, setUser } = useAuthStore();
  const glassRef = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState<1 | 2>(1);
  const [isCheckingEmail, setIsCheckingEmail] = useState(false);
  const { showNotification } = useNotificationStore();

  useEffect(() => {
    if (glassRef.current) {
      const lg = liquidGlass(glassRef.current);
      return () => lg.destroy();
    }
  }, []);

  const { register, handleSubmit, trigger, getValues, formState: { errors, isSubmitting } } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
  });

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
        showNotification(err.response?.data?.detail || 'An error occurred during Google login', 'error');
      }
    },
    onError: () => {
      showNotification('Google login failed', 'error');
    }
  });

  const handleNextStep = async (e: React.MouseEvent) => {
    e.preventDefault();
    const isEmailValid = await trigger('email');
    if (isEmailValid) {
      setIsCheckingEmail(true);
      try {
        const email = getValues('email');
        const res = await api.get('/auth/check-email', { params: { email } });
        if (res.data.exists) {
          setStep(2);
        } else {
          showNotification("Account not found. Please create an account.", "error");
        }
      } catch (err: any) {
        showNotification("Failed to verify email", "error");
      } finally {
        setIsCheckingEmail(false);
      }
    }
  };

  const onSubmit = async (data: FormValues) => {
    try {

      const formData = new URLSearchParams();
      formData.append('username', data.email);
      formData.append('password', data.password);

      const res = await api.post('/auth/login', formData, {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
      });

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
      showNotification('Successfully logged in', 'success');
    } catch (err: any) {
      showNotification(err.response?.data?.detail || 'An error occurred during login', "error");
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
            transition={{ duration: 0.5, delay: 0.3 }}
            className="flex items-center justify-center gap-3 mb-2"
          >
            <img src="/logo.png" alt="Avi AI Logo" className="w-10 h-10 object-contain" />
            <h2 className="text-2xl font-bold text-white tracking-tight">Avi AI</h2>
          </motion.div>
          <motion.p
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.4 }}
            className="text-zinc-400 text-sm"
          >
            Sign in to continue to Avi AI
          </motion.p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 overflow-hidden">
          <AnimatePresence mode="wait">
            {step === 1 && (
              <motion.div
                key="step1"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                transition={{ duration: 0.3 }}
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
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleNextStep(e as any);
                    }}
                  />
                </div>
                {errors.email && <p className="text-xs text-rose-400 ml-1">{errors.email.message}</p>}
              </motion.div>
            )}

            {step === 2 && (
              <motion.div
                key="step2"
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                transition={{ duration: 0.3 }}
                className="space-y-2"
              >
                <div className="flex items-center gap-2 mb-4 ml-1">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="text-zinc-400 hover:text-white transition-colors"
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </button>
                  <span className="text-sm text-zinc-300 font-medium truncate">
                    {getValues('email')}
                  </span>
                </div>

                <div className="flex justify-between items-center ml-1">
                  <label className="text-xs font-semibold text-zinc-300 uppercase tracking-wider">Password</label>
                  <a href="#" className="text-xs text-indigo-400 hover:text-indigo-300 transition-colors">Forgot Password?</a>
                </div>
                <div className="relative group">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-zinc-500 group-focus-within:text-indigo-400 transition-colors">
                    <Lock className="h-5 w-5" />
                  </div>
                  <input
                    id="password"
                    type="password"
                    placeholder="••••••••"
                    autoFocus
                    className="w-full bg-white/[0.03] border border-white/[0.05] rounded-xl py-3.5 pl-12 pr-4 text-white placeholder-zinc-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500/50 transition-all shadow-inner"
                    {...register('password')}
                  />
                </div>
                {errors.password && <p className="text-xs text-rose-400 ml-1">{errors.password.message}</p>}

                <div className="flex items-center gap-2 mt-3 ml-1">
                  <input type="checkbox" id="remember" className="rounded border-zinc-700 bg-white/[0.05] text-indigo-500 focus:ring-indigo-500/50 w-4 h-4" />
                  <label htmlFor="remember" className="text-xs text-zinc-400 cursor-pointer">Remember me for 30 days</label>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.7 }}
            className="pt-2"
          >
            {step === 1 ? (
              <button
                type="button"
                onClick={handleNextStep}
                disabled={isCheckingEmail}
                className="group relative w-full flex items-center justify-center gap-2 bg-white text-black font-semibold rounded-xl py-3.5 px-4 transition-all hover:bg-zinc-200 active:scale-[0.98] disabled:opacity-70 disabled:cursor-not-allowed overflow-hidden"
              >
                {isCheckingEmail ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <>
                    Continue
                    <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                  </>
                )}
              </button>
            ) : (
              <button
                type="submit"
                disabled={isSubmitting}
                className="group relative w-full flex items-center justify-center gap-2 bg-white text-black font-semibold rounded-xl py-3.5 px-4 transition-all hover:bg-zinc-200 active:scale-[0.98] disabled:opacity-70 disabled:cursor-not-allowed overflow-hidden"
              >
                {isSubmitting ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <>
                    Sign In to Workspace
                    <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                  </>
                )}
              </button>
            )}
          </motion.div>
        </form>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.8 }}
          className="mt-8"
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
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
              </svg>
              Google
            </button>
          </div>
        </motion.div>
      </div>

      {/* Bottom Security Footer */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5, delay: 0.9 }}
        className="bg-white/[0.02] border-t border-white/[0.05] px-8 py-5 flex justify-center items-center"
      >
        <div className="text-sm text-zinc-400">
          New to Avi AI?{' '}
          <Link to="/signup" className="text-indigo-400 font-medium hover:text-indigo-300 transition-colors">
            Create Account
          </Link>
        </div>
      </motion.div>
    </div>
  );
}
