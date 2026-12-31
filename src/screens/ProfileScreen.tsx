import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Settings,
  Flame,
  Trophy,
  Target,
  Clock,
  Pencil,
  Check,
  Award,
  History,
} from 'lucide-react';
import type { MatchRecord, PlayerProfile } from '../types/game';
import { ACHIEVEMENTS, AVATAR_CHOICES } from '../data/achievements';
import { getLevelFromXp } from '../engine/aiEngine';
import { DynamicIcon } from '../components/IconMap';

interface ProfileScreenProps {
  profile: PlayerProfile;
  matchHistory: MatchRecord[];
  onUpdateProfile: (patch: Partial<PlayerProfile>) => void;
  onOpenSettings: () => void;
}

export function ProfileScreen({
  profile,
  matchHistory,
  onUpdateProfile,
  onOpenSettings,
}: ProfileScreenProps) {
  const [editing, setEditing] = useState(false);
  const [nameDraft, setNameDraft] = useState(profile.username);
  const [bioDraft, setBioDraft] = useState(profile.bio);
  const [subTab, setSubTab] = useState<'achievements' | 'history'>('achievements');

  const levelInfo = getLevelFromXp(profile.stats.xp);
  const winRate =
    profile.stats.gamesPlayed > 0
      ? Math.round((profile.stats.wins / profile.stats.gamesPlayed) * 100)
      : 0;

  const saveEdit = () => {
    const cleanName = nameDraft.trim().slice(0, 22) || profile.username;
    onUpdateProfile({ username: cleanName, bio: bioDraft.trim().slice(0, 80) });
    setEditing(false);
  };

  return (
    <div className="px-4 pt-2 page-scroll-pad space-y-5 max-w-[460px] mx-auto">
      <header className="flex items-center justify-between safe-top">
        <div>
          <p className="text-[12px] font-semibold uppercase tracking-[0.1em] text-accent">Account</p>
          <h1 className="text-[26px] font-bold tracking-[-0.03em] text-primary mt-0.5">
            Profile
          </h1>
        </div>
        <motion.button
          id="btn-open-settings"
          type="button"
          whileTap={{ scale: 0.9 }}
          onClick={onOpenSettings}
          aria-label="Open settings"
          className="glass-chip w-10 h-10 rounded-full flex items-center justify-center text-primary cursor-pointer"
        >
          <Settings className="w-5 h-5" />
        </motion.button>
      </header>

      {/* Profile Hero Card */}
      <section className="glass-card-strong p-5 space-y-4">
        <div className="flex items-center gap-4">
          <div
            className="w-16 h-16 rounded-[22px] flex items-center justify-center text-[32px] shrink-0 border border-white/50 dark:border-yellow-300/25"
            style={{ background: 'var(--accent-soft)' }}
          >
            {profile.avatarEmoji}
          </div>
          <div className="min-w-0 flex-1">
            {editing ? (
              <div className="space-y-1.5">
                <input
                  value={nameDraft}
                  onChange={(e) => setNameDraft(e.target.value)}
                  className="w-full rounded-[12px] px-3 py-1.5 text-[14px] font-bold glass-chip text-primary outline-none"
                />
                <input
                  value={bioDraft}
                  onChange={(e) => setBioDraft(e.target.value)}
                  className="w-full rounded-[12px] px-3 py-1 text-[12px] glass-chip text-secondary outline-none"
                />
              </div>
            ) : (
              <>
                <h2 className="text-[20px] font-bold text-primary tracking-[-0.02em] truncate">
                  {profile.username}
                </h2>
                <p className="text-[12.5px] text-secondary truncate">{profile.bio}</p>
                <p className="text-[11px] font-bold text-accent mt-1">
                  Level {levelInfo.level} · {profile.stats.xp.toLocaleString()} Total XP
                </p>
              </>
            )}
          </div>
          <button
            type="button"
            onClick={() => (editing ? saveEdit() : setEditing(true))}
            className="glass-chip w-9 h-9 rounded-full flex items-center justify-center text-primary cursor-pointer shrink-0"
            aria-label={editing ? 'Save profile' : 'Edit profile'}
          >
            {editing ? <Check className="w-4 h-4 text-accent" /> : <Pencil className="w-4 h-4" />}
          </button>
        </div>

        {/* Avatar Picker when editing */}
        <AnimatePresence>
          {editing && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="grid grid-cols-6 gap-2 pt-1"
            >
              {AVATAR_CHOICES.map((em) => (
                <button
                  key={em}
                  type="button"
                  onClick={() => onUpdateProfile({ avatarEmoji: em })}
                  className="h-10 rounded-[12px] flex items-center justify-center text-[20px] cursor-pointer glass-chip"
                  style={{
                    borderColor: profile.avatarEmoji === em ? 'var(--accent-primary)' : undefined,
                  }}
                >
                  {em}
                </button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>

        {/* XP Bar */}
        <div className="space-y-1.5">
          <div className="flex justify-between text-[11.5px] font-medium text-secondary">
            <span>Progress to Lv. {levelInfo.level + 1}</span>
            <span className="tabular-nums">{levelInfo.progressPct}%</span>
          </div>
          <div className="h-2 w-full rounded-full overflow-hidden bg-black/10 dark:bg-white/10">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${Math.max(4, levelInfo.progressPct)}%` }}
              className="h-full rounded-full"
              style={{ background: 'var(--accent-gradient)' }}
            />
          </div>
        </div>
      </section>

      {/* Stats Grid */}
      <section className="grid grid-cols-2 gap-2.5">
        {[
          { label: 'Win Rate', value: `${winRate}%`, Icon: Target },
          { label: 'Total Wins', value: String(profile.stats.wins), Icon: Trophy },
          { label: 'Best Streak', value: String(profile.stats.bestStreak), Icon: Flame },
          {
            label: 'Fastest Win',
            value: profile.stats.fastestWinSec ? `${profile.stats.fastestWinSec}s` : '—',
            Icon: Clock,
          },
        ].map(({ label, value, Icon }) => (
          <div key={label} className="glass-card p-4 flex items-center gap-3">
            <div className="w-9 h-9 rounded-[12px] bg-accent-soft text-accent flex items-center justify-center shrink-0">
              <Icon className="w-4.5 h-4.5" />
            </div>
            <div>
              <p className="text-[19px] font-bold text-primary leading-tight tabular-nums">{value}</p>
              <p className="text-[11px] font-medium text-tertiary">{label}</p>
            </div>
          </div>
        ))}
      </section>

      {/* Sub-tabs: Achievements vs History */}
      <div className="grid grid-cols-2 gap-1 p-1 rounded-full glass-card">
        {(
          [
            { id: 'achievements', label: 'Achievements', Icon: Award },
            { id: 'history', label: 'Match History', Icon: History },
          ] as const
        ).map(({ id, label, Icon }) => {
          const active = subTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setSubTab(id)}
              className="relative py-2 rounded-full text-[12.5px] font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              style={{ color: active ? 'var(--text-on-accent)' : 'var(--text-secondary)' }}
            >
              {active && (
                <motion.span
                  layoutId="kiilitte-prof-tab"
                  transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                  className="absolute inset-0 rounded-full"
                  style={{ background: 'var(--accent-gradient)' }}
                />
              )}
              <Icon className="w-3.5 h-3.5 relative z-10" />
              <span className="relative z-10">{label}</span>
            </button>
          );
        })}
      </div>

      {/* Achievements List */}
      {subTab === 'achievements' && (
        <section className="space-y-2.5">
          {ACHIEVEMENTS.map((ach) => {
            const unlocked = profile.unlockedAchievements.includes(ach.id);
            return (
              <div
                key={ach.id}
                className="glass-card p-3.5 flex items-center gap-3.5 rounded-[22px]"
                style={{ opacity: unlocked ? 1 : 0.58 }}
              >
                <div
                  className="w-11 h-11 rounded-[14px] flex items-center justify-center shrink-0"
                  style={{
                    background: unlocked ? 'var(--accent-gradient)' : 'var(--glass-bg-subtle)',
                    color: unlocked ? 'var(--text-on-accent)' : 'var(--text-tertiary)',
                  }}
                >
                  <DynamicIcon name={ach.iconName} className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="text-[13.5px] font-bold text-primary truncate">{ach.title}</p>
                    <span className="text-[9.5px] font-bold uppercase px-1.5 py-0.5 rounded-full bg-accent-soft text-accent">
                      {ach.rarity}
                    </span>
                  </div>
                  <p className="text-[11.5px] text-secondary">{ach.description}</p>
                </div>
                <span className="text-[11.5px] font-bold text-accent shrink-0">
                  +{ach.xpReward}
                </span>
              </div>
            );
          })}
        </section>
      )}

      {/* Match History */}
      {subTab === 'history' && (
        <section className="space-y-2">
          {matchHistory.length === 0 ? (
            <div className="glass-card p-6 text-center text-[13px] text-secondary">
              No matches played yet. Jump into Play to record your first deduction!
            </div>
          ) : (
            matchHistory.map((m) => (
              <div key={m.id} className="glass-card px-4 py-3 flex items-center justify-between gap-3 rounded-[20px]">
                <div className="min-w-0">
                  <p className="text-[13.5px] font-bold text-primary truncate">{m.secretName}</p>
                  <p className="text-[11px] text-tertiary">
                    {m.categoryName} · {m.attemptsUsed} Qs · {m.durationSec}s · {m.opponentName}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <span
                    className="text-[10px] font-bold px-2 py-0.5 rounded-full"
                    style={{
                      background: m.won ? 'var(--yes-bg)' : 'var(--no-bg)',
                      color: m.won ? 'var(--yes-text)' : 'var(--no-text)',
                    }}
                  >
                    {m.won ? 'WIN' : 'LOSS'}
                  </span>
                  <p className="text-[11px] font-semibold text-secondary mt-0.5">+{m.xpEarned} XP</p>
                </div>
              </div>
            ))
          )}
        </section>
      )}
    </div>
  );
}
