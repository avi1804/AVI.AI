import { Outlet, Navigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { Hexagon } from 'lucide-react';
import { motion } from 'framer-motion';
import { Nav } from '../components/Nav';
import { useEffect } from 'react';

import DotField from '../components/DotField';

export default function AuthLayout() {
  const token = useAuthStore((state) => state.token);

  useEffect(() => {
    // Ensure auth pages are always in dark mode
    document.documentElement.classList.add('dark');
  }, []);

  if (token) {
    return <Navigate to="/dashboard" replace />;
  }

  const authNavItems = [
    { label: 'Login', href: '/login' },
    { label: 'Sign up', href: '/signup' }
  ];

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#0a0a12] text-[#f5f5f7] font-sans selection:bg-indigo-500/30 p-6 overflow-hidden relative">
      <Nav items={authNavItems} hideLogout={true} hideThemeToggle={true} />
      
      {/* Animated DotField Background */}
      <div className="absolute inset-0 z-0 opacity-70">
        <DotField
          dotRadius={1.5}
          dotSpacing={14}
          bulgeStrength={67}
          glowRadius={160}
          sparkle={true}
          waveAmplitude={0}
        />
      </div>

      {/* Centered Login Box Wrapper */}
      <div className="w-full flex flex-col justify-center items-center relative z-10">
        
        {/* Removed external branding */}

        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
          className="w-full max-w-lg lg:max-w-xl"
        >
          <Outlet />
        </motion.div>
      </div>
    </div>
  );
}
