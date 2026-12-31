import { useState } from 'react';
import { motion } from 'framer-motion';
import { Flame, Crown, Globe2, Users } from 'lucide-react';
import type { LeaderboardEntry } from '../types/game';

interface RankingsScreenProps {
  leaderboard: LeaderboardEntry[];
  isDark: boolean;
}

export function RankingsScreen({ leaderboard, isDark }: RankingsScreenProps) {
  const [scope, setScope] = useState<'global' | 'friends'>('global');
  const rows = scope === 'friends' ? leaderboard.filter((l) => l.isFriend) : leaderboard;
  const podium = rows.slice(0, 3);
  const rest = rows.slice(3);

  return (
    <div className="px-4 pt-2 page-scroll-pad space-y-5 max-w-[460px] mx-auto">
      <header className="safe-top">
        <p className="text-[12px] font-semibold uppercase tracking-[0.1em] text-accent">Competitive</p>
        <h1 className="text-[26px] font-bold tracking-[-0.03em] text-primary mt-0.5">
          Rankings
        </h1>
      </header>

      {/* Scope Toggle */}
      <div
        className="grid grid-cols-2 gap-1 p-1 rounded-full glass-card"
        style={{ background: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.6)' }}
      >
        {(
          [
            { id: 'global', label: 'Global', Icon: Globe2 },
            { id: 'friends', label: 'Friends', Icon: Users },
          ] as const
        ).map(({ id, label, Icon }) => {
          const active = scope === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setScope(id)}
              className="relative py-2.5 rounded-full text-[13px] font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              style={{ color: active ? 'var(--text-on-accent)' : 'var(--text-secondary)' }}
            >
              {active && (
                <motion.span
                  layoutId="kiilitte-rank-pill"
                  transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                  className="absolute inset-0 rounded-full"
                  style={{ background: 'var(--accent-gradient)', boxShadow: 'var(--accent-glow)' }}
                />
              )}
              <Icon className="w-4 h-4 relative z-10" />
              <span className="relative z-10">{label}</span>
            </button>
          );
        })}
      </div>

      {/* Top 3 Podium */}
      {podium.length > 0 && (
        <section className="grid grid-cols-3 gap-2 items-end pt-3">
          {[podium[1], podium[0], podium[2]].map((entry, slot) => {
            if (!entry) return <div key={slot} />;
            const rank = slot === 1 ? 1 : slot === 0 ? 2 : 3;
            const isFirst = rank === 1;
            return (
              <motion.div
                key={entry.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: slot * 0.06 }}
                className={`glass-card text-center px-2 py-4 flex flex-col items-center gap-1.5 ${
                  isFirst ? 'pb-6 pt-5' : ''
                }`}
                style={{
                  borderColor: isFirst ? 'var(--accent-primary)' : undefined,
                  boxShadow: isFirst ? 'var(--accent-glow)' : undefined,
                }}
              >
                {isFirst && <Crown className="w-4 h-4 text-accent mb-0.5" fill="currentColor" />}
                <div className={`relative ${isFirst ? 'text-[30px]' : 'text-[24px]'}`}>
                  {entry.avatarEmoji}
                </div>
                <p className="text-[12px] font-bold text-primary truncate w-full">{entry.username}</p>
                <p className="text-[11px] font-bold text-accent tabular-nums">
                  {entry.xp.toLocaleString()} XP
                </p>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full glass-chip text-secondary">
                  #{rank} · {entry.winRate}%
                </span>
              </motion.div>
            );
          })}
        </section>
      )}

      {/* Full Rankings List */}
      <section className="space-y-2">
        {(rest.length > 0 ? rest : []).map((entry, i) => {
          const rank = i + 4;
          return (
            <div
              key={entry.id}
              className="glass-card px-4 py-3 flex items-center justify-between gap-3 rounded-[22px]"
              style={{
                borderColor: entry.isCurrentUser ? 'var(--accent-primary)' : undefined,
              }}
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-6 text-[13px] font-bold text-tertiary tabular-nums text-center">
                  {rank}
                </span>
                <div className="relative text-[22px] shrink-0">
                  {entry.avatarEmoji}
                  <span
                    className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2"
                    style={{
                      borderColor: 'var(--bg-canvas)',
                      background:
                        entry.status === 'online'
                          ? '#10b981'
                          : entry.status === 'in-match'
                          ? '#f59e0b'
                          : '#94a3b8',
                    }}
                  />
                </div>
                <div className="min-w-0">
                  <p className="text-[13.5px] font-bold text-primary truncate flex items-center gap-1.5">
                    {entry.username}
                    {entry.isCurrentUser && (
                      <span className="text-[9.5px] px-1.5 py-0.5 rounded-full bg-accent-soft text-accent uppercase">
                        You
                      </span>
                    )}
                  </p>
                  <p className="text-[11px] text-tertiary">
                    Lv. {entry.level} · {entry.wins} wins · {entry.winRate}%
                  </p>
                </div>
              </div>
              <div className="text-right shrink-0">
                <p className="text-[13px] font-bold text-primary tabular-nums">
                  {entry.xp.toLocaleString()} XP
                </p>
                <p className="text-[10.5px] text-accent flex items-center justify-end gap-0.5 font-semibold">
                  <Flame className="w-3 h-3" fill="currentColor" /> {entry.streak}
                </p>
              </div>
            </div>
          );
        })}
      </section>
    </div>
  );
}
