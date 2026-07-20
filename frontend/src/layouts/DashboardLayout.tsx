import { Outlet, Navigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { motion, AnimatePresence } from 'framer-motion';
import { Nav } from '../components/Nav';

export default function DashboardLayout() {
  const { token, user } = useAuthStore();
  const location = useLocation();

  if (!token) {
    return <Navigate to="/login" replace />;
  }
  
  if (user && !user.onboarding_completed) {
    return <Navigate to="/onboarding" replace />;
  }

  return (
    <div className="flex h-screen w-full bg-zinc-50 dark:bg-zinc-950 overflow-hidden font-sans relative">
      <Nav />
      
      {/* Main Content */}
      <div className="flex flex-col flex-1 overflow-hidden relative">
        {/* Page Content with Framer Motion AnimatePresence */}
        <main className="flex-1 overflow-y-auto bg-white dark:bg-zinc-950 p-6 lg:p-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 10, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.98 }}
              transition={{ duration: 0.3 }}
              className="h-full pt-16"
            >
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
