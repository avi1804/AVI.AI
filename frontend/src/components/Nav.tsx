import { LogOut, AlertCircle, Moon, Sun } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Link, useLocation } from "react-router-dom";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { useAuthStore } from "../store/authStore";
import { useNotificationStore } from "../store/notificationStore";

type NavItem = {
  label: string;
  href: string;
};

const NAV_ITEMS: readonly NavItem[] = [
  { label: "Home", href: "/dashboard" },
  { label: "Profile", href: "/profile" },
  { label: "About", href: "/about" },
];

function useIsMounted(): boolean {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );
}

function NavThemeToggle(): ReactNode {
  const mounted = useIsMounted();
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    // Check initial theme from localStorage or system preference
    const root = document.documentElement;
    const isDarkMode = root.classList.contains('dark') || 
      (!('theme' in localStorage) && window.matchMedia('(prefers-color-scheme: dark)').matches);
    
    setIsDark(isDarkMode);
    if (isDarkMode) root.classList.add('dark');
  }, []);

  const toggleTheme = (event: React.MouseEvent<HTMLButtonElement>): void => {
    const nextIsDark = !isDark;
    
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const supportsViewTransitions =
      typeof document !== "undefined" &&
      typeof (document as any).startViewTransition === "function";

    const updateTheme = () => {
      const root = document.documentElement;
      if (nextIsDark) {
        root.classList.add('dark');
        localStorage.setItem('theme', 'dark');
      } else {
        root.classList.remove('dark');
        localStorage.setItem('theme', 'light');
      }
      setIsDark(nextIsDark);
    };

    if (!supportsViewTransitions || prefersReducedMotion) {
      updateTheme();
      return;
    }

    const rect = event.currentTarget.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const radius = Math.hypot(
      Math.max(cx, window.innerWidth - cx),
      Math.max(cy, window.innerHeight - cy)
    );

    const root = document.documentElement;
    root.style.setProperty("--theme-cx", `${cx}px`);
    root.style.setProperty("--theme-cy", `${cy}px`);
    root.style.setProperty("--theme-r", `${radius}px`);
    root.dataset.themeAnim = "1";

    const transition = (document as any).startViewTransition(() => {
      updateTheme();
    });

    transition.finished.finally(() => {
      delete root.dataset.themeAnim;
    });
  };

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={
        mounted
          ? isDark
            ? "Switch to light theme"
            : "Switch to dark theme"
          : "Toggle theme"
      }
      aria-pressed={mounted ? isDark : undefined}
      className="focus-ring relative inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-background dark:bg-transparent ring-1 ring-foreground/10 dark:ring-white/10 hover:bg-zinc-200 dark:hover:bg-white/5 transition-colors ml-1"
    >
      <span aria-hidden="true" className="relative h-4 w-4">
        <Sun
          className={`absolute inset-0 h-4 w-4 text-foreground transition-all duration-300 ${
            mounted && isDark
              ? "rotate-0 scale-100 opacity-100"
              : "-rotate-90 scale-0 opacity-0"
          }`}
        />
        <Moon
          className={`absolute inset-0 h-4 w-4 text-foreground transition-all duration-300 ${
            mounted && !isDark
              ? "rotate-0 scale-100 opacity-100"
              : "rotate-90 scale-0 opacity-0"
          }`}
        />
      </span>
    </button>
  );
}

export function Nav({ items = NAV_ITEMS, hideLogout = false, hideThemeToggle = false }: { items?: NavItem[], hideLogout?: boolean, hideThemeToggle?: boolean } = {}): ReactNode {
  const location = useLocation();
  const pathname = location.pathname;
  const listRef = useRef<HTMLUListElement>(null);
  const itemRefs = useRef<Array<HTMLLIElement | null>>([]);
  const [pillRect, setPillRect] = useState<{
    x: number;
    width: number;
  } | null>(null);
  const [hasMeasured, setHasMeasured] = useState(false);
  const { logout } = useAuthStore();
  const { message, type } = useNotificationStore();

  const activeIndex = items.findIndex((item) =>
    pathname === item.href || pathname.startsWith(`${item.href}/`)
  );

  useLayoutEffect(() => {
    if (message) return; // Don't measure pills when showing notification
    const list = listRef.current;
    const activeEl = activeIndex >= 0 ? itemRefs.current[activeIndex] : null;
    if (!list || !activeEl) {
      setPillRect(null);
      return;
    }
    const listRect = list.getBoundingClientRect();
    const itemRect = activeEl.getBoundingClientRect();
    setPillRect({
      x: itemRect.left - listRect.left,
      width: itemRect.width,
    });
  }, [activeIndex, pathname, message, items]);

  useEffect(() => {
    if (!pillRect) return;
    const id = requestAnimationFrame(() => setHasMeasured(true));
    return () => cancelAnimationFrame(id);
  }, [pillRect]);

  return (
    <nav
      aria-label="Primary"
      className="fixed left-1/2 top-6 z-50 -translate-x-1/2"
    >
      <motion.div 
        layout
        className="flex items-center gap-1 sm:gap-2 rounded-full bg-white/80 dark:bg-[#0a0a0a] backdrop-blur-xl p-1.5 shadow-lg border border-zinc-200 dark:border-white/5 overflow-hidden"
        initial={{ borderRadius: 9999 }}
      >
        <AnimatePresence mode="wait">
          {message ? (
            <motion.div
              key="notification"
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              transition={{ type: "spring", stiffness: 400, damping: 25 }}
              className="flex items-center gap-3 px-4 py-1.5"
            >
              <div className="relative flex h-3 w-3">
                {type === 'error' && (
                  <>
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.8)]"></span>
                  </>
                )}
                {type === 'success' && (
                  <>
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.8)]"></span>
                  </>
                )}
                {type === 'info' && (
                  <>
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-3 w-3 bg-blue-500 shadow-[0_0_10px_rgba(59,130,246,0.8)]"></span>
                  </>
                )}
              </div>
              <span className="text-sm font-semibold text-zinc-900 dark:text-white whitespace-nowrap">
                {message}
              </span>
            </motion.div>
          ) : (
            <motion.div
              key="nav-links"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="flex items-center"
            >
              <ul ref={listRef} className="relative flex items-center gap-1">
                {pillRect && (
                  <motion.span
                    aria-hidden="true"
                    initial={false}
                    animate={{ x: pillRect.x, width: pillRect.width }}
                    transition={
                      hasMeasured
                        ? { type: "spring", stiffness: 380, damping: 32 }
                        : { duration: 0 }
                    }
                    style={{ left: 0, top: 0, bottom: 0 }}
                    className="absolute rounded-full bg-zinc-100 ring-1 ring-zinc-200 dark:bg-[#1a1a1a] dark:ring-0"
                  />
                )}
                {items.map((item, index) => {
                  const isActive = index === activeIndex;
                  return (
                    <li
                      key={item.href}
                      ref={(el) => {
                        itemRefs.current[index] = el;
                      }}
                      className="relative"
                    >
                      <Link
                        to={item.href}
                        aria-current={isActive ? "page" : undefined}
                        className="focus-ring relative inline-flex cursor-pointer items-center justify-center rounded-full px-4 py-1.5 text-sm font-medium transition-colors duration-300"
                      >
                        <span
                          className={
                            isActive
                              ? "relative z-10 text-zinc-900 dark:text-white font-semibold"
                              : "relative z-10 text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200"
                          }
                        >
                          {item.label}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>

              {!hideThemeToggle && <NavThemeToggle />}

              {!hideLogout && (
                <button 
                  onClick={logout}
                  title="Logout"
                  className="relative inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-background dark:bg-transparent ring-1 ring-foreground/10 dark:ring-white/10 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10 dark:hover:text-rose-400 transition-colors ml-1"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </nav>
  );
}
