import { motion } from 'framer-motion';
import {
  Play,
  Wifi,
  WifiOff,
  Flame,
  CalendarCheck2,
  ChevronRight,
  Clock,
  Sun,
  Moon,
  Trophy,
  Sparkles,
} from 'lucide-react';
import type {
  CategoryId,
  DailyChallengeDef,
  LeaderboardEntry,
  MatchRecord,
  PlayerProfile,
  TabId,
} from '../types/game';
import { getLevelFromXp } from '../engine/aiEngine';
import heroLight from '../assets/hero-light.jpg';
import heroDark from '../assets/hero-dark.jpg';
import kiilitteLogo from '../assets/kiilitte-logo.png';

interface HomeScreenProps {
  profile: PlayerProfile;
  isDark: boolean;
  isOnline: boolean;
  recentMatches: MatchRecord[];
  leaderboard: LeaderboardEntry[];
  dailyChallenge: DailyChallengeDef;
  onQuickPlay: (mode: 'offline-guess' | 'offline-reverse' | 'online-quick', categoryId?: CategoryId) => void;
  onStartDaily: () => void;
  onNavigate: (tab: TabId) => void;
  onToggleTheme: () => void;
}

function getGreeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

export function HomeScreen({
  profile,
  isDark,
  isOnline,
  recentMatches,
  leaderboard,
  dailyChallenge,
  onQuickPlay,
  onStartDaily,
  onNavigate,
  onToggleTheme,
}: HomeScreenProps) {
  const levelInfo = getLevelFromXp(profile.stats.xp);
  const dailyDone = profile.stats.dailyChallengesCompleted.includes(dailyChallenge.id);
  const friendsActive = leaderboard.filter((l) => l.isFriend && !l.isCurrentUser).slice(0, 4);
  const topPreview = leaderboard.slice(0, 3);

  return (
    <div className="px-4 pt-2 page-scroll-pad space-y-5 max-w-[460px] mx-auto">
      {/* Top Personalized Header */}
      <header className="flex items-center justify-between gap-3 safe-top">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => onNavigate('profile')}
            className="relative w-11 h-11 rounded-[16px] glass-chip flex items-center justify-center text-[22px] shrink-0 cursor-pointer"
            aria-label="Open profile"
          >
            <span>{profile.avatarEmoji}</span>
            <span
              className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2"
              style={{
                borderColor: 'var(--bg-canvas)',
                background: isOnline ? 'var(--accent-bright)' : '#94a3b8',
              }}
            />
          </button>
          <div className="min-w-0">
            <p className="text-[12px] font-medium text-tertiary truncate">{getGreeting()}</p>
            <h1 className="text-[19px] font-bold tracking-[-0.02em] text-primary leading-tight truncate">
              {profile.username}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div
            className="glass-chip rounded-full px-2.5 py-1.5 flex items-center gap-1 text-[12px] font-bold text-accent"
            title="Current win streak"
          >
            <Flame className="w-3.5 h-3.5" fill="currentColor" />
            <span>{profile.stats.currentStreak}</span>
          </div>
          <motion.button
            type="button"
            whileTap={{ scale: 0.9 }}
            onClick={onToggleTheme}
            aria-label="Toggle light or dark theme"
            className="glass-chip w-9 h-9 rounded-full flex items-center justify-center text-primary cursor-pointer"
          >
            {isDark ? <Sun className="w-4 h-4 text-yellow-300" /> : <Moon className="w-4 h-4 text-emerald-700" />}
          </motion.button>
        </div>
      </header>

      {/* Play Now Hero Card with Custom Liquid Glass Ribbon Artwork */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="glass-card-strong relative min-h-[202px] flex flex-col justify-between p-5"
      >
        <img
          src={isDark ? heroDark : heroLight}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover object-right pointer-events-none select-none opacity-95"
        />
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: isDark
              ? 'linear-gradient(95deg, rgba(8,8,10,0.92) 0%, rgba(8,8,10,0.62) 52%, rgba(8,8,10,0.12) 100%)'
              : 'linear-gradient(95deg, rgba(255,255,255,0.94) 0%, rgba(255,255,255,0.72) 54%, rgba(255,255,255,0.14) 100%)',
          }}
        />

        <div className="relative z-10 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <img src={kiilitteLogo} alt="Kiilitte" className="w-7 h-7 rounded-[9px] shadow-sm" />
            <span className="text-[12px] font-bold tracking-[0.14em] uppercase text-primary">
              Kiilitte
            </span>
          </div>
          <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full glass-chip text-secondary">
            Lv. {levelInfo.level}
          </span>
        </div>

        <div className="relative z-10 my-4 max-w-[68%]">
          <h2 className="text-[26px] font-bold tracking-[-0.03em] leading-[1.08] text-primary">
            Think Fast.
            <br />
            Guess Smart.
          </h2>
          <p className="text-[12.5px] text-secondary mt-1.5 leading-snug">
            Master YES/NO deduction against AI or real rivals worldwide.
          </p>
        </div>

        <div className="relative z-10 flex items-center gap-3">
          <motion.button
            id="btn-home-play-now"
            type="button"
            whileTap={{ scale: 0.95 }}
            onClick={() => onQuickPlay('offline-guess', 'random')}
            className="glass-btn-accent rounded-full px-5 py-2.5 text-[14px] font-bold flex items-center gap-2 cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            Play Now
          </motion.button>
          <button
            type="button"
            onClick={() => onNavigate('play')}
            className="glass-chip rounded-full px-4 py-2.5 text-[13px] font-semibold text-primary cursor-pointer"
          >
            Configure
          </button>
        </div>
      </motion.section>

      {/* Compact XP & Level Progress Bar */}
      <section className="glass-card p-4">
        <div className="flex items-center justify-between text-[12.5px] mb-2">
          <span className="font-semibold text-primary flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-accent" />
            Level {levelInfo.level} Strategist
          </span>
          <span className="font-medium text-secondary tabular-nums">
            {levelInfo.currentLevelXp} / {levelInfo.nextLevelXp} XP
          </span>
        </div>
        <div
          className="h-2.5 w-full rounded-full overflow-hidden"
          style={{ background: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(9,19,15,0.08)' }}
        >
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${Math.max(4, levelInfo.progressPct)}%` }}
            transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
            className="h-full rounded-full"
            style={{ background: 'var(--accent-gradient)' }}
          />
        </div>
      </section>

      {/* Online & Offline Mode Launch Row */}
      <section className="grid grid-cols-2 gap-3">
        <motion.button
          id="btn-home-online"
          type="button"
          whileTap={{ scale: 0.96 }}
          onClick={() => onQuickPlay('online-quick')}
          className="glass-card p-4 text-left cursor-pointer flex flex-col justify-between gap-4"
        >
          <div className="w-10 h-10 rounded-[14px] flex items-center justify-center bg-accent-soft text-accent">
            <Wifi className="w-5 h-5" />
          </div>
          <div>
            <p className="font-bold text-[15px] text-primary tracking-[-0.01em]">Online Arena</p>
            <p className="text-[11.5px] text-secondary mt-0.5 leading-snug">
              Live duels & room codes
            </p>
          </div>
        </motion.button>

        <motion.button
          id="btn-home-offline"
          type="button"
          whileTap={{ scale: 0.96 }}
          onClick={() => onQuickPlay('offline-reverse')}
          className="glass-card p-4 text-left cursor-pointer flex flex-col justify-between gap-4"
        >
          <div className="w-10 h-10 rounded-[14px] flex items-center justify-center bg-accent-soft text-accent">
            <WifiOff className="w-5 h-5" />
          </div>
          <div>
            <p className="font-bold text-[15px] text-primary tracking-[-0.01em]">AI Reverse</p>
            <p className="text-[11.5px] text-secondary mt-0.5 leading-snug">
              Think of it — AI guesses
            </p>
          </div>
        </motion.button>
      </section>

      {/* Daily Challenge */}
      <section>
        <motion.button
          id="btn-home-daily"
          type="button"
          whileTap={{ scale: 0.97 }}
          onClick={onStartDaily}
          className="glass-card w-full p-4 flex items-center gap-3.5 text-left cursor-pointer"
        >
          <div
            className="w-12 h-12 rounded-[16px] flex items-center justify-center shrink-0"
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
              <p className="font-bold text-[14.5px] text-primary truncate">{dailyChallenge.title}</p>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-accent-soft text-accent shrink-0">
                {dailyDone ? 'DONE' : `+${dailyChallenge.xpBonus} XP`}
              </span>
            </div>
            <p className="text-[12px] text-secondary mt-0.5 line-clamp-1">
              {dailyChallenge.description}
            </p>
          </div>
          <ChevronRight className="w-4 h-4 text-tertiary shrink-0" />
        </motion.button>
      </section>

      {/* Friends Activity */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-[14px] font-bold text-primary tracking-[-0.01em]">Friends Active</h3>
          <button
            type="button"
            onClick={() => onNavigate('rankings')}
            className="text-[12px] font-semibold text-accent cursor-pointer"
          >
            See all
          </button>
        </div>
        <div className="flex gap-2.5 overflow-x-auto no-scrollbar pb-1">
          {friendsActive.map((f) => (
            <div
              key={f.id}
              className="glass-card px-3.5 py-2.5 rounded-[20px] flex items-center gap-2.5 shrink-0"
            >
              <div className="relative text-[20px]">
                {f.avatarEmoji}
                <span
                  className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2"
                  style={{
                    borderColor: 'var(--bg-canvas)',
                    background:
                      f.status === 'online'
                        ? '#10b981'
                        : f.status === 'in-match'
                        ? '#f59e0b'
                        : '#94a3b8',
                  }}
                />
              </div>
              <div>
                <p className="text-[12.5px] font-semibold text-primary leading-tight">{f.username}</p>
                <p className="text-[10.5px] text-tertiary capitalize">{f.status ?? 'offline'}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Leaderboard Preview */}
      <section className="glass-card p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-[14px] font-bold text-primary flex items-center gap-1.5">
            <Trophy className="w-4 h-4 text-accent" />
            Top Rankings
          </h3>
          <button
            type="button"
            onClick={() => onNavigate('rankings')}
            className="text-[12px] font-semibold text-accent cursor-pointer"
          >
            Full board
          </button>
        </div>
        <div className="space-y-2">
          {topPreview.map((p, idx) => (
            <div key={p.id} className="flex items-center justify-between py-1">
              <div className="flex items-center gap-2.5">
                <span
                  className="w-5 text-[12px] font-bold tabular-nums text-center"
                  style={{ color: idx === 0 ? 'var(--accent-primary)' : 'var(--text-tertiary)' }}
                >
                  #{idx + 1}
                </span>
                <span className="text-[18px]">{p.avatarEmoji}</span>
                <div>
                  <p className="text-[13px] font-semibold text-primary leading-tight">{p.username}</p>
                  <p className="text-[10.5px] text-tertiary">Lv. {p.level} · {p.winRate}% win</p>
                </div>
              </div>
              <span className="text-[12.5px] font-bold text-primary tabular-nums">
                {p.xp.toLocaleString()} XP
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Recent Matches */}
      {recentMatches.length > 0 && (
        <section className="space-y-2.5">
          <div className="flex items-center justify-between px-1">
            <h3 className="text-[14px] font-bold text-primary flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-accent" />
              Recent Matches
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('profile')}
              className="text-[12px] font-semibold text-accent cursor-pointer"
            >
              History
            </button>
          </div>
          <div className="space-y-2">
            {recentMatches.slice(0, 3).map((m) => (
              <div key={m.id} className="glass-card px-4 py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[13.5px] font-semibold text-primary truncate">{m.secretName}</p>
                  <p className="text-[11px] text-tertiary">
                    {m.categoryName} · {m.attemptsUsed}/{m.maxAttempts} Qs · {m.difficulty}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <span
                    className="text-[10.5px] font-bold px-2 py-0.5 rounded-full"
                    style={{
                      background: m.won ? 'var(--yes-bg)' : 'var(--no-bg)',
                      color: m.won ? 'var(--yes-text)' : 'var(--no-text)',
                    }}
                  >
                    {m.won ? 'WIN' : 'LOSS'}
                  </span>
                  <p className="text-[11px] font-semibold text-secondary mt-0.5 tabular-nums">
                    +{m.xpEarned} XP
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
