import { useEffect, useMemo, useState, useCallback } from 'react';
import { MotionConfig, AnimatePresence, motion } from 'framer-motion';
import { Capacitor } from '@capacitor/core';
import { StatusBar, Style } from '@capacitor/status-bar';
import { SplashScreen } from '@capacitor/splash-screen';
import { App as CapApp } from '@capacitor/app';
import { Network } from '@capacitor/network';
import { Award } from 'lucide-react';
import type {
  CategoryId,
  Difficulty,
  LeaderboardEntry,
  MatchConfig,
  MatchRecord,
  PlayerProfile,
  PlayerSettings,
  TabId,
} from './types/game';
import {
  clearAllLocalData,
  loadMatchHistory,
  loadProfile,
  saveMatchRecord,
  saveProfile,
} from './services/storage';
import { fetchGlobalLeaderboard } from './services/multiplayer';
import { ACHIEVEMENTS, getTodayDailyChallenge } from './data/achievements';
import { getLevelFromXp } from './engine/aiEngine';
import { feedback } from './services/feedback';
import { FloatingNav } from './components/FloatingNav';
import { HomeScreen } from './screens/HomeScreen';
import { PlayScreen } from './screens/PlayScreen';
import { DiscoverScreen } from './screens/DiscoverScreen';
import { RankingsScreen } from './screens/RankingsScreen';
import { ProfileScreen } from './screens/ProfileScreen';
import { GameArenaScreen } from './screens/GameArenaScreen';
import { SettingsSheet } from './screens/SettingsSheet';
import kiilitteLogo from './assets/kiilitte-logo.png';

export function App() {
  const [ready, setReady] = useState(false);
  const [profile, setProfile] = useState<PlayerProfile | null>(null);
  const [matchHistory, setMatchHistory] = useState<MatchRecord[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [activeTab, setActiveTab] = useState<TabId>('home');
  const [activeMatch, setActiveMatch] = useState<MatchConfig | null>(null);
  const [dailySecretId, setDailySecretId] = useState<string | undefined>(undefined);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [isOnline, setIsOnline] = useState(true);
  const [toast, setToast] = useState<{ title: string; subtitle: string } | null>(null);
  const [systemPrefersDark, setSystemPrefersDark] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(prefers-color-scheme: dark)').matches : false
  );

  const dailyChallenge = useMemo(() => getTodayDailyChallenge(), []);

  // Load IndexedDB state on startup
  useEffect(() => {
    let mounted = true;
    (async () => {
      const [prof, history] = await Promise.all([loadProfile(), loadMatchHistory()]);
      if (!mounted) return;
      setProfile(prof);
      setMatchHistory(history);
      const lb = await fetchGlobalLeaderboard(prof);
      if (mounted) setLeaderboard(lb);
      // Slight graceful reveal matching native splash
      setTimeout(() => {
        if (!mounted) return;
        setReady(true);
        if (Capacitor.isNativePlatform()) {
          SplashScreen.hide().catch(() => {});
        }
      }, 280);
    })();
    return () => {
      mounted = false;
    };
  }, []);

  // Track system theme preference
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = (e: MediaQueryListEvent) => setSystemPrefersDark(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  // Track network connectivity
  useEffect(() => {
    if (Capacitor.isNativePlatform()) {
      Network.getStatus().then((s) => setIsOnline(s.connected)).catch(() => {});
      const sub = Network.addListener('networkStatusChange', (s) => setIsOnline(s.connected));
      return () => {
        sub.then((h) => h.remove()).catch(() => {});
      };
    }
    const update = () => setIsOnline(navigator.onLine);
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    setIsOnline(navigator.onLine);
    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
    };
  }, []);

  const isDark = useMemo(() => {
    if (!profile) return true;
    if (profile.settings.theme === 'dark') return true;
    if (profile.settings.theme === 'light') return false;
    return systemPrefersDark;
  }, [profile, systemPrefersDark]);

  // Apply theme class & native Android status bar color
  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', isDark ? '#030304' : '#f4f7f5');

    if (Capacitor.isNativePlatform()) {
      StatusBar.setStyle({ style: isDark ? Style.Dark : Style.Light }).catch(() => {});
      StatusBar.setBackgroundColor({ color: isDark ? '#030304' : '#f4f7f5' }).catch(() => {});
    }
  }, [isDark]);

  // Android hardware back button handling
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    const sub = CapApp.addListener('backButton', () => {
      if (settingsOpen) {
        setSettingsOpen(false);
      } else if (activeMatch) {
        setActiveMatch(null);
        setDailySecretId(undefined);
      } else if (activeTab !== 'home') {
        setActiveTab('home');
      } else {
        CapApp.exitApp().catch(() => {});
      }
    });
    return () => {
      sub.then((h) => h.remove()).catch(() => {});
    };
  }, [activeMatch, activeTab, settingsOpen]);

  const showToast = useCallback((title: string, subtitle: string) => {
    setToast({ title, subtitle });
    setTimeout(() => setToast(null), 3200);
  }, []);

  const persistProfile = useCallback(async (next: PlayerProfile) => {
    setProfile(next);
    await saveProfile(next);
    const lb = await fetchGlobalLeaderboard(next);
    setLeaderboard(lb);
  }, []);

  const handleUpdateSettings = (patch: Partial<PlayerSettings>) => {
    if (!profile) return;
    feedback.tap(
      patch.soundEnabled ?? profile.settings.soundEnabled,
      patch.hapticsEnabled ?? profile.settings.hapticsEnabled
    );
    const next: PlayerProfile = {
      ...profile,
      settings: { ...profile.settings, ...patch },
    };
    void persistProfile(next);
  };

  const handleToggleTheme = () => {
    if (!profile) return;
    handleUpdateSettings({ theme: isDark ? 'light' : 'dark' });
  };

  const handleUpdateProfile = (patch: Partial<PlayerProfile>) => {
    if (!profile) return;
    feedback.tap(profile.settings.soundEnabled, profile.settings.hapticsEnabled);
    void persistProfile({ ...profile, ...patch });
  };

  const handleStartMatch = (cfg: MatchConfig, overrideSecretId?: string) => {
    if (!profile) return;
    feedback.tap(profile.settings.soundEnabled, profile.settings.hapticsEnabled);
    setDailySecretId(overrideSecretId);
    setActiveMatch(cfg);
  };

  const handleStartDaily = () => {
    handleStartMatch(
      {
        mode: 'offline-guess',
        categoryId: dailyChallenge.categoryId,
        difficulty: dailyChallenge.difficulty,
        timeLimitSec: dailyChallenge.timeLimitSec,
        maxAttempts: dailyChallenge.maxAttempts,
        isDailyChallenge: true,
        dailyChallengeId: dailyChallenge.id,
      },
      dailyChallenge.secretItemId
    );
  };

  const handleFinishMatch = async (record: MatchRecord, xpEarned: number) => {
    if (!profile) return;
    await saveMatchRecord(record);
    const nextHistory = [record, ...matchHistory].slice(0, 100);
    setMatchHistory(nextHistory);

    const prevStats = profile.stats;
    const newStreak = record.won ? prevStats.currentStreak + 1 : 0;
    const newCats = prevStats.categoriesPlayed.includes(record.categoryId)
      ? prevStats.categoriesPlayed
      : [...prevStats.categoriesPlayed, record.categoryId];
    const newDailies =
      record.won && record.isDailyChallenge && dailyChallenge.id
        ? Array.from(new Set([...prevStats.dailyChallengesCompleted, dailyChallenge.id]))
        : prevStats.dailyChallengesCompleted;

    let totalXp = prevStats.xp + xpEarned;
    const nextStats = {
      ...prevStats,
      xp: totalXp,
      gamesPlayed: prevStats.gamesPlayed + 1,
      wins: prevStats.wins + (record.won ? 1 : 0),
      losses: prevStats.losses + (record.won ? 0 : 1),
      currentStreak: newStreak,
      bestStreak: Math.max(prevStats.bestStreak, newStreak),
      totalQuestionsAsked: prevStats.totalQuestionsAsked + record.attemptsUsed,
      perfectWins: prevStats.perfectWins + (record.won && record.attemptsUsed <= 4 ? 1 : 0),
      onlineWins:
        prevStats.onlineWins + (record.won && record.mode.startsWith('online') ? 1 : 0),
      aiHardWins:
        prevStats.aiHardWins + (record.won && record.difficulty === 'hard' && !record.mode.startsWith('online') ? 1 : 0),
      aiReverseWins:
        prevStats.aiReverseWins + (record.won && record.mode === 'offline-reverse' ? 1 : 0),
      hintsUsedTotal: prevStats.hintsUsedTotal + record.hintsUsed,
      categoriesPlayed: newCats,
      dailyChallengesCompleted: newDailies,
      fastestWinSec:
        record.won
          ? prevStats.fastestWinSec === null
            ? record.durationSec
            : Math.min(prevStats.fastestWinSec, record.durationSec)
          : prevStats.fastestWinSec,
    };

    // Check newly unlocked achievements
    const newlyUnlocked: string[] = [];
    for (const ach of ACHIEVEMENTS) {
      if (!profile.unlockedAchievements.includes(ach.id) && ach.check(nextStats, nextHistory)) {
        newlyUnlocked.push(ach.id);
        totalXp += ach.xpReward;
      }
    }
    nextStats.xp = totalXp;
    nextStats.level = getLevelFromXp(totalXp).level;

    const updatedProfile: PlayerProfile = {
      ...profile,
      unlockedAchievements: [...profile.unlockedAchievements, ...newlyUnlocked],
      stats: nextStats,
    };

    await persistProfile(updatedProfile);

    if (newlyUnlocked.length > 0) {
      const firstAch = ACHIEVEMENTS.find((a) => a.id === newlyUnlocked[0]);
      if (firstAch) {
        showToast(`Unlocked: ${firstAch.title}`, `+${firstAch.xpReward} bonus XP`);
      }
    }
  };

  const handleResetData = async () => {
    const fresh = await clearAllLocalData();
    setProfile(fresh);
    setMatchHistory([]);
    const lb = await fetchGlobalLeaderboard(fresh);
    setLeaderboard(lb);
    setSettingsOpen(false);
    showToast('Progress Reset', 'Fresh local profile created.');
  };

  // Initial graceful splash loader
  if (!ready || !profile) {
    return (
      <div className="min-h-dvh flex flex-col items-center justify-center bg-[#030304] text-white gap-4">
        <motion.img
          src={kiilitteLogo}
          alt="Kiilitte"
          initial={{ scale: 0.84, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="w-20 h-20 rounded-[24px] shadow-2xl"
        />
        <p className="text-[12px] font-bold tracking-[0.22em] uppercase text-yellow-300/90">
          Kiilitte
        </p>
      </div>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      {/* Ambient Liquid Glass Refractive Backdrop */}
      <div className="liquid-backdrop" aria-hidden="true">
        <div className="liquid-orb liquid-orb-1" />
        <div className="liquid-orb liquid-orb-2" />
        <div className="liquid-orb liquid-orb-3" />
      </div>

      {/* Achievement / Notification Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -40, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -30, scale: 0.95 }}
            className="fixed top-4 inset-x-0 z-[60] flex justify-center px-4 pointer-events-none safe-top"
          >
            <div className="glass-card-strong rounded-full px-4 py-2.5 flex items-center gap-2.5 shadow-xl">
              <div className="w-7 h-7 rounded-full bg-accent-soft text-accent flex items-center justify-center">
                <Award className="w-4 h-4" />
              </div>
              <div>
                <p className="text-[12.5px] font-bold text-primary leading-tight">{toast.title}</p>
                <p className="text-[10.5px] text-accent font-semibold">{toast.subtitle}</p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <main className="relative z-10 min-h-dvh">
        {activeMatch ? (
          <GameArenaScreen
            config={activeMatch}
            profile={profile}
            isDark={isDark}
            dailySecretItemId={dailySecretId}
            onExit={() => {
              setActiveMatch(null);
              setDailySecretId(undefined);
            }}
            onFinishMatch={(rec, xp) => {
              void handleFinishMatch(rec, xp);
            }}
          />
        ) : (
          <>
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              >
                {activeTab === 'home' && (
                  <HomeScreen
                    profile={profile}
                    isDark={isDark}
                    isOnline={isOnline}
                    recentMatches={matchHistory}
                    leaderboard={leaderboard}
                    dailyChallenge={dailyChallenge}
                    onQuickPlay={(mode, catId) =>
                      handleStartMatch({
                        mode,
                        categoryId: catId ?? 'random',
                        difficulty: 'medium',
                        timeLimitSec: profile.settings.defaultTimeLimitSec,
                        maxAttempts: profile.settings.defaultMaxAttempts,
                      })
                    }
                    onStartDaily={handleStartDaily}
                    onNavigate={(tab) => {
                      feedback.tap(profile.settings.soundEnabled, profile.settings.hapticsEnabled);
                      setActiveTab(tab);
                    }}
                    onToggleTheme={handleToggleTheme}
                  />
                )}

                {activeTab === 'play' && (
                  <PlayScreen
                    isDark={isDark}
                    defaultCategory="random"
                    defaultTimeLimit={profile.settings.defaultTimeLimitSec}
                    defaultMaxAttempts={profile.settings.defaultMaxAttempts}
                    onStartMatch={(cfg) => handleStartMatch(cfg)}
                  />
                )}

                {activeTab === 'discover' && (
                  <DiscoverScreen
                    isDark={isDark}
                    dailyChallenge={dailyChallenge}
                    dailyCompleted={profile.stats.dailyChallengesCompleted.includes(dailyChallenge.id)}
                    onLaunchCategory={(categoryId: CategoryId, difficulty?: Difficulty) =>
                      handleStartMatch({
                        mode: 'offline-guess',
                        categoryId,
                        difficulty: difficulty ?? 'medium',
                        timeLimitSec: profile.settings.defaultTimeLimitSec,
                        maxAttempts: profile.settings.defaultMaxAttempts,
                      })
                    }
                    onStartDaily={handleStartDaily}
                  />
                )}

                {activeTab === 'rankings' && (
                  <RankingsScreen leaderboard={leaderboard} isDark={isDark} />
                )}

                {activeTab === 'profile' && (
                  <ProfileScreen
                    profile={profile}
                    matchHistory={matchHistory}
                    onUpdateProfile={handleUpdateProfile}
                    onOpenSettings={() => {
                      feedback.tap(profile.settings.soundEnabled, profile.settings.hapticsEnabled);
                      setSettingsOpen(true);
                    }}
                  />
                )}
              </motion.div>
            </AnimatePresence>

            <FloatingNav
              activeTab={activeTab}
              onSelect={(tab) => {
                feedback.tap(profile.settings.soundEnabled, profile.settings.hapticsEnabled);
                setActiveTab(tab);
              }}
            />
          </>
        )}
      </main>

      <SettingsSheet
        open={settingsOpen}
        settings={profile.settings}
        onUpdate={handleUpdateSettings}
        onClose={() => setSettingsOpen(false)}
        onResetData={() => void handleResetData()}
      />
    </MotionConfig>
  );
}

export default App;
