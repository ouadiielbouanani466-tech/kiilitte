import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { MatchRecord, PlayerProfile } from '../types/game';

interface KiilitteDB extends DBSchema {
  profile: {
    key: string;
    value: PlayerProfile;
  };
  matches: {
    key: string;
    value: MatchRecord;
    indexes: { 'by-date': number };
  };
  meta: {
    key: string;
    value: unknown;
  };
}

const DB_NAME = 'kiilitte-db-v1';
const DB_VERSION = 1;
let dbPromise: Promise<IDBPDatabase<KiilitteDB>> | null = null;

function getDb(): Promise<IDBPDatabase<KiilitteDB>> {
  if (!dbPromise) {
    dbPromise = openDB<KiilitteDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('profile')) {
          db.createObjectStore('profile');
        }
        if (!db.objectStoreNames.contains('matches')) {
          const store = db.createObjectStore('matches', { keyPath: 'id' });
          store.createIndex('by-date', 'playedAt');
        }
        if (!db.objectStoreNames.contains('meta')) {
          db.createObjectStore('meta');
        }
      },
    });
  }
  return dbPromise;
}

export function createDefaultProfile(): PlayerProfile {
  return {
    id: `local_${Math.random().toString(36).slice(2, 10)}`,
    username: 'Strategist',
    avatarEmoji: '⚡',
    avatarHue: 'emerald',
    country: 'MA',
    bio: 'Think fast. Guess smart. Win.',
    isGuest: true,
    createdAt: Date.now(),
    unlockedAchievements: [],
    stats: {
      xp: 0,
      level: 1,
      gamesPlayed: 0,
      wins: 0,
      losses: 0,
      currentStreak: 0,
      bestStreak: 0,
      totalQuestionsAsked: 0,
      perfectWins: 0,
      onlineWins: 0,
      aiHardWins: 0,
      aiReverseWins: 0,
      hintsUsedTotal: 0,
      categoriesPlayed: [],
      dailyChallengesCompleted: [],
      fastestWinSec: null,
    },
    settings: {
      theme: 'system',
      soundEnabled: true,
      hapticsEnabled: true,
      notificationsEnabled: true,
      language: 'en',
      showRemainingCount: true,
      privacyPublicProfile: true,
      privacyOnlineStatus: true,
      defaultTimeLimitSec: 180,
      defaultMaxAttempts: 12,
    },
  };
}

export async function loadProfile(): Promise<PlayerProfile> {
  try {
    const db = await getDb();
    const saved = await db.get('profile', 'current');
    if (saved) {
      // Merge defaults for forward compatibility
      const def = createDefaultProfile();
      return {
        ...def,
        ...saved,
        stats: { ...def.stats, ...saved.stats },
        settings: { ...def.settings, ...saved.settings },
      };
    }
    const fresh = createDefaultProfile();
    await db.put('profile', fresh, 'current');
    return fresh;
  } catch {
    // Fallback to localStorage if IndexedDB is blocked
    const raw = localStorage.getItem('kiilitte_profile');
    if (raw) {
      try {
        return JSON.parse(raw) as PlayerProfile;
      } catch {
        // ignore
      }
    }
    const fresh = createDefaultProfile();
    localStorage.setItem('kiilitte_profile', JSON.stringify(fresh));
    return fresh;
  }
}

export async function saveProfile(profile: PlayerProfile): Promise<void> {
  try {
    const db = await getDb();
    await db.put('profile', profile, 'current');
  } catch {
    localStorage.setItem('kiilitte_profile', JSON.stringify(profile));
  }
}

export async function loadMatchHistory(): Promise<MatchRecord[]> {
  try {
    const db = await getDb();
    const all = await db.getAllFromIndex('matches', 'by-date');
    return all.sort((a, b) => b.playedAt - a.playedAt).slice(0, 100);
  } catch {
    const raw = localStorage.getItem('kiilitte_matches');
    if (!raw) return [];
    try {
      return (JSON.parse(raw) as MatchRecord[]).sort((a, b) => b.playedAt - a.playedAt);
    } catch {
      return [];
    }
  }
}

export async function saveMatchRecord(record: MatchRecord): Promise<void> {
  try {
    const db = await getDb();
    await db.put('matches', record);
  } catch {
    const existing = await loadMatchHistory();
    localStorage.setItem('kiilitte_matches', JSON.stringify([record, ...existing].slice(0, 100)));
  }
}

export async function clearAllLocalData(): Promise<PlayerProfile> {
  const fresh = createDefaultProfile();
  try {
    const db = await getDb();
    await db.clear('matches');
    await db.put('profile', fresh, 'current');
  } catch {
    localStorage.removeItem('kiilitte_matches');
    localStorage.setItem('kiilitte_profile', JSON.stringify(fresh));
  }
  return fresh;
}
