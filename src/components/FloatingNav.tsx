import { motion } from 'framer-motion';
import { Home, Play, Compass, Trophy, User } from 'lucide-react';
import type { TabId } from '../types/game';

interface FloatingNavProps {
  activeTab: TabId;
  onSelect: (tab: TabId) => void;
}

const TABS: { id: TabId; label: string; Icon: typeof Home }[] = [
  { id: 'home', label: 'Home', Icon: Home },
  { id: 'play', label: 'Play', Icon: Play },
  { id: 'discover', label: 'Discover', Icon: Compass },
  { id: 'rankings', label: 'Rankings', Icon: Trophy },
  { id: 'profile', label: 'Profile', Icon: User },
];

export function FloatingNav({ activeTab, onSelect }: FloatingNavProps) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 pointer-events-none flex justify-center px-4 safe-bottom-nav">
      <nav
        aria-label="Primary navigation"
        className="glass-nav pointer-events-auto relative flex items-center justify-between gap-1 rounded-full p-1.5 w-full max-w-[410px]"
      >
        {TABS.map(({ id, label, Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              id={`nav-tab-${id}`}
              type="button"
              onClick={() => onSelect(id)}
              aria-current={isActive ? 'page' : undefined}
              className="relative flex-1 flex flex-col items-center justify-center gap-0.5 py-2 px-1 rounded-full cursor-pointer select-none outline-none"
            >
              {isActive && (
                <motion.span
                  layoutId="kiilitte-nav-active-pill"
                  transition={{ type: 'spring', stiffness: 460, damping: 34, mass: 0.7 }}
                  className="absolute inset-0 rounded-full border border-white/50 dark:border-yellow-300/30"
                  style={{
                    background: 'var(--glass-nav-pill)',
                    boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.55)',
                  }}
                />
              )}
              <motion.span
                animate={{ scale: isActive ? 1.06 : 1, y: isActive ? -0.5 : 0 }}
                transition={{ type: 'spring', stiffness: 480, damping: 28 }}
                className="relative z-10"
                style={{
                  color: isActive ? 'var(--accent-primary)' : 'var(--text-tertiary)',
                }}
              >
                <Icon
                  className="w-[19px] h-[19px]"
                  strokeWidth={isActive ? 2.4 : 1.9}
                  fill={id === 'play' && isActive ? 'currentColor' : 'none'}
                />
              </motion.span>
              <span
                className="relative z-10 text-[10px] font-semibold tracking-[0.01em] transition-colors duration-200"
                style={{
                  color: isActive ? 'var(--text-primary)' : 'var(--text-tertiary)',
                }}
              >
                {label}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
