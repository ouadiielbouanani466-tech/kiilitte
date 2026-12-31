import type { AchievementDef, DailyChallengeDef, LeaderboardEntry } from '../types/game';
import { SECRET_ITEMS } from './categories';

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'first_blood',
    title: 'First Deduction',
    description: 'Win your very first Kiilitte match.',
    iconName: 'Sparkles',
    xpReward: 100,
    rarity: 'common',
    check: (s) => s.wins >= 1,
  },
  {
    id: 'sharp_mind',
    title: 'Razor Sharp',
    description: 'Guess the secret in 4 attempts or fewer.',
    iconName: 'Zap',
    xpReward: 200,
    rarity: 'rare',
    check: (s) => s.perfectWins >= 1,
  },
  {
    id: 'streak_3',
    title: 'On Fire',
    description: 'Reach a 3-match winning streak.',
    iconName: 'Flame',
    xpReward: 180,
    rarity: 'rare',
    check: (s) => s.bestStreak >= 3,
  },
  {
    id: 'streak_7',
    title: 'Unstoppable',
    description: 'Reach a 7-match winning streak.',
    iconName: 'Crown',
    xpReward: 400,
    rarity: 'legendary',
    check: (s) => s.bestStreak >= 7,
  },
  {
    id: 'hard_master',
    title: 'Grandmaster AI Slayer',
    description: 'Defeat the AI on Hard difficulty.',
    iconName: 'Brain',
    xpReward: 250,
    rarity: 'epic',
    check: (s) => s.aiHardWins >= 1,
  },
  {
    id: 'mind_bender',
    title: 'Reverse Psychologist',
    description: 'Outsmart the AI in Reverse mode.',
    iconName: 'Shuffle',
    xpReward: 220,
    rarity: 'rare',
    check: (s) => s.aiReverseWins >= 1,
  },
  {
    id: 'explorer',
    title: 'Polymath Explorer',
    description: 'Play matches across 5 different categories.',
    iconName: 'Compass',
    xpReward: 200,
    rarity: 'rare',
    check: (s) => s.categoriesPlayed.length >= 5,
  },
  {
    id: 'veteran_10',
    title: 'Tenacious Tactician',
    description: 'Win 10 total matches.',
    iconName: 'Shield',
    xpReward: 300,
    rarity: 'epic',
    check: (s) => s.wins >= 10,
  },
  {
    id: 'daily_champ',
    title: 'Daily Contender',
    description: 'Complete a Daily Challenge.',
    iconName: 'CalendarCheck2',
    xpReward: 160,
    rarity: 'common',
    check: (s) => s.dailyChallengesCompleted.length >= 1,
  },
  {
    id: 'online_gladiator',
    title: 'Arena Contender',
    description: 'Win an Online Multiplayer match.',
    iconName: 'Globe2',
    xpReward: 260,
    rarity: 'epic',
    check: (s) => s.onlineWins >= 1,
  },
];

export function getTodayDailyChallenge(): DailyChallengeDef {
  const now = new Date();
  const dateKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  // Deterministic daily index from date
  const seed = now.getFullYear() * 10000 + (now.getMonth() + 1) * 100 + now.getDate();
  const idx = seed % SECRET_ITEMS.length;
  const item = SECRET_ITEMS[idx];
  return {
    id: `daily_${dateKey}`,
    dateKey,
    title: 'Daily Mind Duel',
    description: `Deduce today’s mystery entry in the ${item.categoryId.toUpperCase()} vault in 10 questions or less.`,
    categoryId: item.categoryId,
    difficulty: 'medium',
    maxAttempts: 10,
    timeLimitSec: 180,
    xpBonus: 150,
    secretItemId: item.id,
  };
}

export const INITIAL_LEADERBOARD: LeaderboardEntry[] = [
  { id: 'lb_1', username: 'ZaydAtlas', avatarEmoji: '🦁', country: 'MA', xp: 14820, level: 16, wins: 112, winRate: 86, streak: 9, isFriend: true, status: 'online' },
  { id: 'lb_2', username: 'LinaNova', avatarEmoji: '⚡', country: 'FR', xp: 12940, level: 14, wins: 98, winRate: 83, streak: 6, isFriend: true, status: 'in-match' },
  { id: 'lb_3', username: 'KenjiLogic', avatarEmoji: '🦊', country: 'JP', xp: 11850, level: 13, wins: 89, winRate: 81, streak: 4, isFriend: false, status: 'online' },
  { id: 'lb_4', username: 'SofiaVega', avatarEmoji: '💎', country: 'ES', xp: 10410, level: 12, wins: 76, winRate: 79, streak: 3, isFriend: true, status: 'offline' },
  { id: 'lb_5', username: 'YoussefK', avatarEmoji: '🦅', country: 'MA', xp: 9280, level: 11, wins: 68, winRate: 77, streak: 5, isFriend: true, status: 'online' },
  { id: 'lb_6', username: 'NoahPulse', avatarEmoji: '🎯', country: 'GB', xp: 8120, level: 10, wins: 61, winRate: 74, streak: 2, isFriend: false, status: 'offline' },
  { id: 'lb_7', username: 'AminaLux', avatarEmoji: '🌙', country: 'AE', xp: 6950, level: 9, wins: 52, winRate: 72, streak: 4, isFriend: false, status: 'online' },
  { id: 'lb_8', username: 'MateoShift', avatarEmoji: '🔥', country: 'BR', xp: 5830, level: 8, wins: 44, winRate: 69, streak: 1, isFriend: false, status: 'offline' },
  { id: 'lb_9', username: 'HanaPrism', avatarEmoji: '🧊', country: 'KR', xp: 4720, level: 7, wins: 36, winRate: 67, streak: 2, isFriend: true, status: 'in-match' },
  { id: 'lb_10', username: 'OmarCipher', avatarEmoji: '👑', country: 'MA', xp: 3480, level: 6, wins: 27, winRate: 64, streak: 1, isFriend: false, status: 'online' },
];

export const AVATAR_CHOICES = [
  '⚡', '🦁', '🦅', '🦊', '💎', '👑', '🔥', '🌙', '🎯', '🧠', '🚀', '🧊',
];
