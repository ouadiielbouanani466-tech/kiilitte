export type ThemeMode = 'light' | 'dark' | 'system';
export type Difficulty = 'easy' | 'medium' | 'hard';
export type GameMode = 'offline-guess' | 'offline-reverse' | 'online-room' | 'online-quick';
export type TabId = 'home' | 'play' | 'discover' | 'rankings' | 'profile';
export type YesNoAnswer = 'yes' | 'no' | 'unsure';

export type CategoryId =
  | 'cars'
  | 'football'
  | 'famous'
  | 'animals'
  | 'anime'
  | 'games'
  | 'movies'
  | 'technology'
  | 'landmarks'
  | 'random';

export interface QuestionDef {
  id: string;
  text: string;
  traitKey: string;
  keywords: string[];
  categoryId: Exclude<CategoryId, 'random'>;
}

export interface SecretItem {
  id: string;
  name: string;
  subtitle: string;
  categoryId: Exclude<CategoryId, 'random'>;
  tier: 1 | 2 | 3; // 1 = popular (easy), 2 = medium, 3 = tricky (hard)
  traits: Record<string, boolean>;
  hints: [string, string, string];
  aliases?: string[];
  fact: string;
}

export interface CategoryDef {
  id: CategoryId;
  name: string;
  shortName: string;
  description: string;
  iconName: string;
  accentLight: string;
  accentDark: string;
  badgeText: string;
  trending?: boolean;
  recommended?: boolean;
}

export interface QARecord {
  id: string;
  asker: 'player' | 'ai' | 'opponent';
  question: string;
  traitKey?: string;
  answer: YesNoAnswer;
  timestamp: number;
  remainingAfter?: number;
}

export interface MatchConfig {
  mode: GameMode;
  categoryId: CategoryId;
  difficulty: Difficulty;
  timeLimitSec: number; // 0 = unlimited, 60, 120, 180, 300
  maxAttempts: number;  // 8, 12, 16, 20
  roomCode?: string;
  isDailyChallenge?: boolean;
  dailyChallengeId?: string;
}

export interface MatchRecord {
  id: string;
  mode: GameMode;
  categoryId: CategoryId;
  categoryName: string;
  difficulty: Difficulty;
  secretName: string;
  opponentName: string;
  won: boolean;
  attemptsUsed: number;
  maxAttempts: number;
  durationSec: number;
  xpEarned: number;
  score: number;
  hintsUsed: number;
  playedAt: number;
  isDailyChallenge?: boolean;
  roomCode?: string;
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  iconName: string;
  xpReward: number;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
  check: (stats: PlayerStats, history: MatchRecord[]) => boolean;
}

export interface PlayerStats {
  xp: number;
  level: number;
  gamesPlayed: number;
  wins: number;
  losses: number;
  currentStreak: number;
  bestStreak: number;
  totalQuestionsAsked: number;
  perfectWins: number; // won in <= 4 attempts
  onlineWins: number;
  aiHardWins: number;
  aiReverseWins: number;
  hintsUsedTotal: number;
  categoriesPlayed: string[];
  dailyChallengesCompleted: string[];
  fastestWinSec: number | null;
}

export interface PlayerSettings {
  theme: ThemeMode;
  soundEnabled: boolean;
  hapticsEnabled: boolean;
  notificationsEnabled: boolean;
  language: 'en' | 'fr' | 'ar' | 'es';
  showRemainingCount: boolean;
  privacyPublicProfile: boolean;
  privacyOnlineStatus: boolean;
  defaultTimeLimitSec: number;
  defaultMaxAttempts: number;
}

export interface PlayerProfile {
  id: string;
  username: string;
  avatarEmoji: string;
  avatarHue: string;
  country: string;
  bio: string;
  isGuest: boolean;
  email?: string;
  createdAt: number;
  unlockedAchievements: string[];
  stats: PlayerStats;
  settings: PlayerSettings;
}

export interface LeaderboardEntry {
  id: string;
  username: string;
  avatarEmoji: string;
  country: string;
  xp: number;
  level: number;
  wins: number;
  winRate: number;
  streak: number;
  isFriend?: boolean;
  isCurrentUser?: boolean;
  status?: 'online' | 'in-match' | 'offline';
}

export interface DailyChallengeDef {
  id: string;
  dateKey: string;
  title: string;
  description: string;
  categoryId: Exclude<CategoryId, 'random'>;
  difficulty: Difficulty;
  maxAttempts: number;
  timeLimitSec: number;
  xpBonus: number;
  secretItemId: string;
}

export interface OnlineMatchState {
  roomCode: string;
  status: 'waiting' | 'picking' | 'playing' | 'finished';
  hostId: string;
  hostName: string;
  guestId?: string;
  guestName?: string;
  categoryId: CategoryId;
  difficulty: Difficulty;
  turnPlayerId?: string;
  hostScore: number;
  guestScore: number;
  roundNumber: number;
  messages: OnlineEventMessage[];
  winnerId?: string;
  secretItemId?: string;
  updatedAt: number;
}

export interface OnlineEventMessage {
  id: string;
  senderId: string;
  senderName: string;
  type: 'question' | 'answer' | 'guess' | 'system' | 'rematch';
  text: string;
  answer?: YesNoAnswer;
  correct?: boolean;
  timestamp: number;
}
