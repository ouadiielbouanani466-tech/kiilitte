import { motion } from 'framer-motion';
import type { CategoryDef } from '../types/game';
import { DynamicIcon } from './IconMap';

interface CategoryCardProps {
  category: CategoryDef;
  isDark: boolean;
  selected?: boolean;
  compact?: boolean;
  onClick: () => void;
}

export function CategoryCard({
  category,
  isDark,
  selected = false,
  compact = false,
  onClick,
}: CategoryCardProps) {
  return (
    <motion.button
      type="button"
      onClick={onClick}
      whileTap={{ scale: 0.96 }}
      whileHover={{ y: -2 }}
      transition={{ type: 'spring', stiffness: 420, damping: 28 }}
      className={`glass-card text-left w-full cursor-pointer group ${
        compact ? 'p-3.5 rounded-[22px]' : 'p-4 rounded-[26px]'
      }`}
      style={{
        borderColor: selected ? 'var(--accent-primary)' : undefined,
        boxShadow: selected
          ? isDark
            ? '0 0 0 1.5px rgba(250,204,21,0.6), 0 16px 36px -12px rgba(250,204,21,0.3)'
            : '0 0 0 1.5px rgba(5,150,105,0.55), 0 16px 36px -12px rgba(16,185,129,0.28)'
          : undefined,
      }}
    >
      <div
        className="absolute -right-6 -top-6 w-24 h-24 rounded-full blur-2xl opacity-75 pointer-events-none transition-transform duration-500 group-hover:scale-125"
        style={{ background: isDark ? category.accentDark : category.accentLight }}
      />
      <div className="relative z-10 flex flex-col gap-3">
        <div className="flex items-start justify-between gap-2">
          <div
            className="w-10 h-10 rounded-[14px] flex items-center justify-center border border-white/50 dark:border-white/10"
            style={{
              background: isDark ? category.accentDark : category.accentLight,
              color: 'var(--accent-primary)',
            }}
          >
            <DynamicIcon name={category.iconName} className="w-5 h-5" strokeWidth={2.1} />
          </div>
          <span className="text-[10px] font-semibold uppercase tracking-[0.06em] px-2 py-0.5 rounded-full bg-accent-soft text-accent">
            {category.badgeText}
          </span>
        </div>
        <div>
          <h3 className="font-semibold text-[14.5px] leading-snug text-primary tracking-[-0.01em]">
            {compact ? category.shortName : category.name}
          </h3>
          {!compact && (
            <p className="text-[12px] leading-relaxed text-secondary mt-0.5 line-clamp-2">
              {category.description}
            </p>
          )}
        </div>
      </div>
    </motion.button>
  );
}
