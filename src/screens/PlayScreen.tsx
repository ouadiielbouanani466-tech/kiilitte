import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Brain,
  Shuffle,
  Users,
  Zap,
  Clock,
  Target,
  Play,
  KeyRound,
} from 'lucide-react';
import type { CategoryId, Difficulty, GameMode, MatchConfig } from '../types/game';
import { CATEGORIES } from '../data/categories';
import { CategoryCard } from '../components/CategoryCard';

interface PlayScreenProps {
  isDark: boolean;
  defaultCategory: CategoryId;
  defaultTimeLimit: number;
  defaultMaxAttempts: number;
  onStartMatch: (config: MatchConfig) => void;
}

const MODES: { id: GameMode; label: string; desc: string; Icon: typeof Brain }[] = [
  { id: 'offline-guess', label: 'You Guess AI', desc: 'Ask YES/NO · 100% offline', Icon: Brain },
  { id: 'offline-reverse', label: 'AI Guesses You', desc: 'Smart entropy AI', Icon: Shuffle },
  { id: 'online-quick', label: 'Quick Match', desc: 'Random online duel', Icon: Zap },
  { id: 'online-room', label: 'Private Room', desc: 'Create or join code', Icon: Users },
];

const DIFFICULTIES: { id: Difficulty; label: string; mult: string }[] = [
  { id: 'easy', label: 'Easy', mult: '1.0x XP' },
  { id: 'medium', label: 'Medium', mult: '1.25x XP' },
  { id: 'hard', label: 'Hard', mult: '1.55x XP' },
];

const TIME_OPTIONS = [
  { value: 0, label: 'No limit' },
  { value: 90, label: '1:30' },
  { value: 180, label: '3:00' },
  { value: 300, label: '5:00' },
];

const ATTEMPT_OPTIONS = [8, 12, 16, 20];

export function PlayScreen({
  isDark,
  defaultCategory,
  defaultTimeLimit,
  defaultMaxAttempts,
  onStartMatch,
}: PlayScreenProps) {
  const [mode, setMode] = useState<GameMode>('offline-guess');
  const [categoryId, setCategoryId] = useState<CategoryId>(defaultCategory);
  const [difficulty, setDifficulty] = useState<Difficulty>('medium');
  const [timeLimitSec, setTimeLimitSec] = useState<number>(defaultTimeLimit);
  const [maxAttempts, setMaxAttempts] = useState<number>(defaultMaxAttempts);
  const [roomCodeInput, setRoomCodeInput] = useState('');

  const handleLaunch = (overrideRoomCode?: string) => {
    onStartMatch({
      mode,
      categoryId,
      difficulty,
      timeLimitSec,
      maxAttempts,
      roomCode: overrideRoomCode?.trim().toUpperCase() || undefined,
    });
  };

  return (
    <div className="px-4 pt-2 page-scroll-pad space-y-5 max-w-[460px] mx-auto">
      <header className="safe-top">
        <p className="text-[12px] font-semibold uppercase tracking-[0.1em] text-accent">Arena Setup</p>
        <h1 className="text-[26px] font-bold tracking-[-0.03em] text-primary mt-0.5">
          Start a Match
        </h1>
      </header>

      {/* Mode Selection */}
      <section className="grid grid-cols-2 gap-2.5">
        {MODES.map(({ id, label, desc, Icon }) => {
          const active = mode === id;
          return (
            <motion.button
              key={id}
              id={`mode-btn-${id}`}
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={() => setMode(id)}
              className="glass-card p-3.5 text-left cursor-pointer rounded-[22px]"
              style={{
                borderColor: active ? 'var(--accent-primary)' : undefined,
                boxShadow: active
                  ? isDark
                    ? '0 0 0 1.5px rgba(250,204,21,0.65), 0 14px 30px -12px rgba(250,204,21,0.32)'
                    : '0 0 0 1.5px rgba(5,150,105,0.6), 0 14px 30px -12px rgba(16,185,129,0.28)'
                  : undefined,
              }}
            >
              <div
                className="w-9 h-9 rounded-[12px] flex items-center justify-center mb-2.5"
                style={{
                  background: active ? 'var(--accent-gradient)' : 'var(--accent-soft)',
                  color: active ? 'var(--text-on-accent)' : 'var(--accent-primary)',
                }}
              >
                <Icon className="w-4 h-4" />
              </div>
              <p className="text-[13.5px] font-bold text-primary leading-tight">{label}</p>
              <p className="text-[11px] text-secondary mt-0.5">{desc}</p>
            </motion.button>
          );
        })}
      </section>

      {/* Private Room Code Entry */}
      {mode === 'online-room' && (
        <motion.section
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-card p-4 space-y-3"
        >
          <div className="flex items-center gap-2 text-[13px] font-bold text-primary">
            <KeyRound className="w-4 h-4 text-accent" />
            Join Friend’s Room (optional)
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={roomCodeInput}
              onChange={(e) => setRoomCodeInput(e.target.value.toUpperCase().slice(0, 6))}
              placeholder="ENTER 6-CHAR CODE"
              className="flex-1 rounded-[16px] px-3.5 py-2.5 text-[13.5px] font-bold tracking-[0.14em] uppercase outline-none glass-chip text-primary placeholder:text-tertiary"
            />
            {roomCodeInput.length >= 4 && (
              <motion.button
                type="button"
                whileTap={{ scale: 0.94 }}
                onClick={() => handleLaunch(roomCodeInput)}
                className="glass-btn-accent rounded-[16px] px-4 py-2.5 text-[13px] font-bold cursor-pointer"
              >
                Join
              </motion.button>
            )}
          </div>
          <p className="text-[11px] text-tertiary">
            Leave empty to create a brand new private room code and share it with friends.
          </p>
        </motion.section>
      )}

      {/* Difficulty Segmented Control */}
      <section className="glass-card p-4 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-[13px] font-bold text-primary">Difficulty</span>
          <span className="text-[11px] font-semibold text-accent">
            {DIFFICULTIES.find((d) => d.id === difficulty)?.mult}
          </span>
        </div>
        <div
          className="grid grid-cols-3 gap-1 p-1 rounded-[18px]"
          style={{ background: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(9,19,15,0.06)' }}
        >
          {DIFFICULTIES.map((d) => {
            const active = difficulty === d.id;
            return (
              <button
                key={d.id}
                type="button"
                onClick={() => setDifficulty(d.id)}
                className="relative py-2 rounded-[14px] text-[13px] font-semibold cursor-pointer"
                style={{ color: active ? 'var(--text-on-accent)' : 'var(--text-secondary)' }}
              >
                {active && (
                  <motion.span
                    layoutId="kiilitte-diff-pill"
                    transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                    className="absolute inset-0 rounded-[14px]"
                    style={{ background: 'var(--accent-gradient)', boxShadow: 'var(--accent-glow)' }}
                  />
                )}
                <span className="relative z-10">{d.label}</span>
              </button>
            );
          })}
        </div>

        {/* Time & Attempts Config */}
        <div className="grid grid-cols-2 gap-3 pt-1">
          <div className="space-y-1.5">
            <label className="text-[11.5px] font-semibold text-secondary flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-accent" /> Time Limit
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              {TIME_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setTimeLimitSec(opt.value)}
                  className="py-1.5 rounded-[12px] text-[11.5px] font-semibold cursor-pointer transition-colors border"
                  style={{
                    background: timeLimitSec === opt.value ? 'var(--accent-soft-strong)' : 'transparent',
                    color: timeLimitSec === opt.value ? 'var(--accent-primary)' : 'var(--text-secondary)',
                    borderColor: timeLimitSec === opt.value ? 'var(--accent-primary)' : 'var(--glass-border-outer)',
                  }}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[11.5px] font-semibold text-secondary flex items-center gap-1">
              <Target className="w-3.5 h-3.5 text-accent" /> Max Questions
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              {ATTEMPT_OPTIONS.map((cnt) => (
                <button
                  key={cnt}
                  type="button"
                  onClick={() => setMaxAttempts(cnt)}
                  className="py-1.5 rounded-[12px] text-[11.5px] font-semibold cursor-pointer transition-colors border tabular-nums"
                  style={{
                    background: maxAttempts === cnt ? 'var(--accent-soft-strong)' : 'transparent',
                    color: maxAttempts === cnt ? 'var(--accent-primary)' : 'var(--text-secondary)',
                    borderColor: maxAttempts === cnt ? 'var(--accent-primary)' : 'var(--glass-border-outer)',
                  }}
                >
                  {cnt} Qs
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Category Picker */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-[14px] font-bold text-primary">Choose Category</h2>
          <span className="text-[11.5px] text-tertiary">
            {CATEGORIES.find((c) => c.id === categoryId)?.shortName} selected
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          {CATEGORIES.map((cat) => (
            <CategoryCard
              key={cat.id}
              category={cat}
              isDark={isDark}
              compact
              selected={categoryId === cat.id}
              onClick={() => setCategoryId(cat.id)}
            />
          ))}
        </div>
      </section>

      {/* Launch Action */}
      <motion.button
        id="btn-start-match"
        type="button"
        whileTap={{ scale: 0.96 }}
        onClick={() => handleLaunch()}
        className="glass-btn-accent w-full py-4 rounded-full text-[15.5px] font-bold flex items-center justify-center gap-2 cursor-pointer"
      >
        <Play className="w-4.5 h-4.5 fill-current" />
        {mode === 'online-room'
          ? 'Create Private Room'
          : mode === 'online-quick'
          ? 'Find Online Match'
          : mode === 'offline-reverse'
          ? 'Start Reverse AI Duel'
          : 'Launch Match'}
      </motion.button>
    </div>
  );
}
