import { useState } from 'react';
import { motion } from 'framer-motion';
import { CalendarCheck2, Flame, Sparkles, ChevronRight } from 'lucide-react';
import type { CategoryId, DailyChallengeDef, Difficulty } from '../types/game';
import { CATEGORIES } from '../data/categories';
import { CategoryCard } from '../components/CategoryCard';

interface DiscoverScreenProps {
  isDark: boolean;
  dailyChallenge: DailyChallengeDef;
  dailyCompleted: boolean;
  onLaunchCategory: (categoryId: CategoryId, difficulty?: Difficulty) => void;
  onStartDaily: () => void;
}

const FEATURED_CHALLENGES = [
  { id: 'fc_1', title: 'Supercar Sprint', categoryId: 'cars' as CategoryId, difficulty: 'hard' as Difficulty, reward: '+220 XP', desc: 'Hard AI · 10 questions max' },
  { id: 'fc_2', title: 'World Cup Legends', categoryId: 'football' as CategoryId, difficulty: 'medium' as Difficulty, reward: '+160 XP', desc: 'Spot the football icon fast' },
  { id: 'fc_3', title: 'Anime Tactics', categoryId: 'anime' as CategoryId, difficulty: 'hard' as Difficulty, reward: '+210 XP', desc: 'Zero hints mastery challenge' },
];

export function DiscoverScreen({
  isDark,
  dailyChallenge,
  dailyCompleted,
  onLaunchCategory,
  onStartDaily,
}: DiscoverScreenProps) {
  const [filter, setFilter] = useState<'all' | 'trending' | 'recommended'>('all');

  const visibleCategories = CATEGORIES.filter((c) => {
    if (filter === 'trending') return c.trending;
    if (filter === 'recommended') return c.recommended;
    return true;
  });

  return (
    <div className="px-4 pt-2 page-scroll-pad space-y-5 max-w-[460px] mx-auto">
      <header className="safe-top">
        <p className="text-[12px] font-semibold uppercase tracking-[0.1em] text-accent">Explore</p>
        <h1 className="text-[26px] font-bold tracking-[-0.03em] text-primary mt-0.5">
          Discover Vaults
        </h1>
      </header>

      {/* Daily Challenge Hero */}
      <motion.button
        type="button"
        whileTap={{ scale: 0.97 }}
        onClick={onStartDaily}
        className="glass-card-strong w-full p-5 text-left cursor-pointer flex items-center gap-4"
      >
        <div
          className="w-13 h-13 rounded-[18px] flex items-center justify-center shrink-0"
          style={{
            background: 'var(--accent-gradient)',
            color: 'var(--text-on-accent)',
            boxShadow: 'var(--accent-glow)',
          }}
        >
          <CalendarCheck2 className="w-6 h-6" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-accent">
              Daily Challenge
            </span>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-accent-soft text-accent">
              {dailyCompleted ? 'Completed' : `+${dailyChallenge.xpBonus} XP`}
            </span>
          </div>
          <h2 className="text-[16px] font-bold text-primary mt-0.5 truncate">{dailyChallenge.title}</h2>
          <p className="text-[12px] text-secondary mt-0.5 line-clamp-2">{dailyChallenge.description}</p>
        </div>
        <ChevronRight className="w-5 h-5 text-tertiary shrink-0" />
      </motion.button>

      {/* Featured Challenges */}
      <section className="space-y-2.5">
        <h2 className="text-[14px] font-bold text-primary flex items-center gap-1.5 px-1">
          <Flame className="w-4 h-4 text-accent" />
          Featured Challenges
        </h2>
        <div className="flex gap-2.5 overflow-x-auto no-scrollbar pb-1">
          {FEATURED_CHALLENGES.map((ch) => (
            <motion.button
              key={ch.id}
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={() => onLaunchCategory(ch.categoryId, ch.difficulty)}
              className="glass-card p-4 text-left w-[205px] shrink-0 cursor-pointer flex flex-col justify-between gap-3"
            >
              <div className="flex items-center justify-between">
                <Sparkles className="w-4 h-4 text-accent" />
                <span className="text-[10.5px] font-bold px-2 py-0.5 rounded-full bg-accent-soft text-accent">
                  {ch.reward}
                </span>
              </div>
              <div>
                <p className="text-[14px] font-bold text-primary leading-snug">{ch.title}</p>
                <p className="text-[11.5px] text-secondary mt-0.5">{ch.desc}</p>
              </div>
            </motion.button>
          ))}
        </div>
      </section>

      {/* Filter Pills */}
      <div className="flex gap-2 px-1">
        {(
          [
            { id: 'all', label: 'All (10)' },
            { id: 'trending', label: 'Trending' },
            { id: 'recommended', label: 'For You' },
          ] as const
        ).map((tab) => {
          const active = filter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className="px-3.5 py-1.5 rounded-full text-[12.5px] font-semibold cursor-pointer transition-all"
              style={{
                background: active ? 'var(--accent-gradient)' : 'var(--glass-bg)',
                color: active ? 'var(--text-on-accent)' : 'var(--text-secondary)',
                border: '1px solid var(--glass-border)',
                boxShadow: active ? 'var(--accent-glow)' : undefined,
              }}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Categories Grid */}
      <section className="grid grid-cols-2 gap-3">
        {visibleCategories.map((cat) => (
          <CategoryCard
            key={cat.id}
            category={cat}
            isDark={isDark}
            onClick={() => onLaunchCategory(cat.id)}
          />
        ))}
      </section>
    </div>
  );
}
