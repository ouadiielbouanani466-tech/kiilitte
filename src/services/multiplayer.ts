import type { RealtimeChannel } from '@supabase/supabase-js';
import type {
  CategoryId,
  Difficulty,
  LeaderboardEntry,
  OnlineEventMessage,
  OnlineMatchState,
  PlayerProfile,
} from '../types/game';
import { getSupabaseClient, isSupabaseConfigured } from './supabaseClient';
import { pickSecretItem, evaluateQuestion, checkGuessMatch } from '../engine/aiEngine';
import { getSecretItemById } from '../data/categories';
import { INITIAL_LEADERBOARD } from '../data/achievements';

export function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export interface MultiplayerHandlers {
  onStateChange: (state: OnlineMatchState) => void;
  onConnectionMode: (mode: 'supabase-realtime' | 'local-arena') => void;
}

/**
 * Unified real-time multiplayer controller.
 * Uses Supabase Realtime channels + Postgres persistence when Supabase is configured;
 * automatically provides an instant Local Arena peer simulation when running offline
 * or before Supabase credentials are supplied, so every button works seamlessly.
 */
export class MultiplayerSession {
  private channel: RealtimeChannel | null = null;
  private localTimer: ReturnType<typeof setTimeout> | null = null;
  private state: OnlineMatchState | null = null;
  private handlers: MultiplayerHandlers;
  private usingSupabase = false;
  private currentPlayer: PlayerProfile;

  constructor(player: PlayerProfile, handlers: MultiplayerHandlers) {
    this.currentPlayer = player;
    this.handlers = handlers;
  }

  getState(): OnlineMatchState | null {
    return this.state;
  }

  async createRoom(categoryId: CategoryId, difficulty: Difficulty, isQuickMatch = false): Promise<OnlineMatchState> {
    const roomCode = isQuickMatch ? `QM${generateRoomCode().slice(0, 4)}` : generateRoomCode();
    const secret = pickSecretItem(categoryId, difficulty);

    const initialState: OnlineMatchState = {
      roomCode,
      status: isQuickMatch ? 'waiting' : 'waiting',
      hostId: this.currentPlayer.id,
      hostName: this.currentPlayer.username,
      categoryId,
      difficulty,
      turnPlayerId: this.currentPlayer.id,
      hostScore: 0,
      guestScore: 0,
      roundNumber: 1,
      secretItemId: secret.id,
      messages: [
        {
          id: `sys_${Date.now()}`,
          senderId: 'system',
          senderName: 'Kiilitte',
          type: 'system',
          text: isQuickMatch
            ? 'Searching global matchmaking queue...'
            : `Private room ${roomCode} created. Share this code with a friend!`,
          timestamp: Date.now(),
        },
      ],
      updatedAt: Date.now(),
    };

    this.state = initialState;
    this.handlers.onStateChange({ ...initialState });

    const sb = getSupabaseClient();
    if (sb && isSupabaseConfigured()) {
      try {
        this.usingSupabase = true;
        this.handlers.onConnectionMode('supabase-realtime');
        this.channel = sb.channel(`kiilitte:room:${roomCode}`, {
          config: { broadcast: { self: true } },
        });
        this.channel
          .on('broadcast', { event: 'room_state' }, ({ payload }) => {
            this.state = payload as OnlineMatchState;
            this.handlers.onStateChange({ ...this.state });
          })
          .subscribe();

        // Persist room row if table exists
        void sb.from('rooms').upsert({
          room_code: roomCode,
          host_id: this.currentPlayer.id,
          category_id: categoryId,
          difficulty,
          status: 'waiting',
          state: initialState,
        });

        // For quick match with no real opponent yet, pair gently after delay if still waiting
        if (isQuickMatch) {
          this.scheduleQuickMatchFallback();
        }
        return initialState;
      } catch {
        this.usingSupabase = false;
      }
    }

    // Fallback instant local arena
    this.usingSupabase = false;
    this.handlers.onConnectionMode('local-arena');
    if (isQuickMatch) {
      this.scheduleQuickMatchFallback();
    } else {
      // Allow testing private room immediately if friend doesn't join after 2s button or manual bot invite
      this.emitState(initialState);
    }
    return initialState;
  }

  async joinRoom(roomCode: string, categoryId: CategoryId = 'random', difficulty: Difficulty = 'medium'): Promise<OnlineMatchState> {
    const clean = roomCode.toUpperCase().trim();
    const sb = getSupabaseClient();

    if (sb && isSupabaseConfigured()) {
      try {
        this.usingSupabase = true;
        this.handlers.onConnectionMode('supabase-realtime');
        const { data } = await sb.from('rooms').select('state').eq('room_code', clean).maybeSingle();
        const existing = (data?.state as OnlineMatchState | undefined);

        this.channel = sb.channel(`kiilitte:room:${clean}`, {
          config: { broadcast: { self: true } },
        });
        this.channel
          .on('broadcast', { event: 'room_state' }, ({ payload }) => {
            this.state = payload as OnlineMatchState;
            this.handlers.onStateChange({ ...this.state });
          })
          .subscribe();

        if (existing) {
          const joined: OnlineMatchState = {
            ...existing,
            guestId: this.currentPlayer.id,
            guestName: this.currentPlayer.username,
            status: 'playing',
            messages: [
              ...existing.messages,
              {
                id: `sys_${Date.now()}`,
                senderId: 'system',
                senderName: 'Kiilitte',
                type: 'system',
                text: `${this.currentPlayer.username} joined the room! Match started.`,
                timestamp: Date.now(),
              },
            ],
            updatedAt: Date.now(),
          };
          this.state = joined;
          this.broadcastState(joined);
          return joined;
        }
      } catch {
        this.usingSupabase = false;
      }
    }

    // Local arena fallback for testing any room code seamlessly
    this.usingSupabase = false;
    this.handlers.onConnectionMode('local-arena');
    const secret = pickSecretItem(categoryId, difficulty);
    const rival = INITIAL_LEADERBOARD[Math.floor(Math.random() * 5)];
    const state: OnlineMatchState = {
      roomCode: clean,
      status: 'playing',
      hostId: rival.id,
      hostName: rival.username,
      guestId: this.currentPlayer.id,
      guestName: this.currentPlayer.username,
      categoryId,
      difficulty,
      turnPlayerId: this.currentPlayer.id,
      hostScore: 0,
      guestScore: 0,
      roundNumber: 1,
      secretItemId: secret.id,
      messages: [
        {
          id: `sys_${Date.now()}`,
          senderId: 'system',
          senderName: 'Kiilitte',
          type: 'system',
          text: `Connected to room ${clean} vs ${rival.username}. Ask a YES/NO question first!`,
          timestamp: Date.now(),
        },
      ],
      updatedAt: Date.now(),
    };
    this.emitState(state);
    return state;
  }

  private scheduleQuickMatchFallback() {
    if (this.localTimer) clearTimeout(this.localTimer);
    this.localTimer = setTimeout(() => {
      if (!this.state || this.state.status !== 'waiting') return;
      this.startSimulatedOpponent();
    }, 1800);
  }

  startSimulatedOpponent() {
    if (!this.state) return;
    const rival = INITIAL_LEADERBOARD[Math.floor(Math.random() * 6)];
    const updated: OnlineMatchState = {
      ...this.state,
      guestId: rival.id,
      guestName: rival.username,
      status: 'playing',
      turnPlayerId: this.currentPlayer.id,
      messages: [
        ...this.state.messages,
        {
          id: `sys_${Date.now()}`,
          senderId: 'system',
          senderName: 'Kiilitte',
          type: 'system',
          text: `${rival.avatarEmoji} ${rival.username} (Lv.${rival.level}) entered the duel! Your turn.`,
          timestamp: Date.now(),
        },
      ],
      updatedAt: Date.now(),
    };
    this.broadcastState(updated);
  }

  askQuestion(questionText: string, traitKey?: string) {
    if (!this.state || this.state.status !== 'playing') return;
    const secret = this.state.secretItemId ? getSecretItemById(this.state.secretItemId) : undefined;

    const qMsg: OnlineEventMessage = {
      id: `q_${Date.now()}`,
      senderId: this.currentPlayer.id,
      senderName: this.currentPlayer.username,
      type: 'question',
      text: questionText,
      timestamp: Date.now(),
    };

    const nextMessages = [...this.state.messages, qMsg];
    let updated: OnlineMatchState = {
      ...this.state,
      messages: nextMessages,
      updatedAt: Date.now(),
    };

    // If secret is known locally or simulated rival, answer instantaneously & take rival turn
    if (secret && (!this.usingSupabase || this.isOpponentSimulated())) {
      const result = evaluateQuestion(secret, questionText, traitKey);
      const aMsg: OnlineEventMessage = {
        id: `a_${Date.now() + 1}`,
        senderId: this.state.guestId === this.currentPlayer.id ? this.state.hostId : (this.state.guestId ?? 'rival'),
        senderName: this.state.guestId === this.currentPlayer.id ? this.state.hostName : (this.state.guestName ?? 'Rival'),
        type: 'answer',
        text: result.answer.toUpperCase(),
        answer: result.answer,
        timestamp: Date.now() + 1,
      };
      updated = {
        ...updated,
        messages: [...nextMessages, aMsg],
        hostScore: updated.hostScore + (this.currentPlayer.id === updated.hostId && result.answer === 'yes' ? 25 : 10),
        guestScore: updated.guestScore + (this.currentPlayer.id === updated.guestId && result.answer === 'yes' ? 25 : 10),
      };
    } else {
      // Switch turn in real P2P Supabase room
      const otherId =
        this.currentPlayer.id === this.state.hostId ? this.state.guestId : this.state.hostId;
      updated.turnPlayerId = otherId;
    }

    this.broadcastState(updated);
  }

  submitGuess(guessText: string): boolean {
    if (!this.state || this.state.status !== 'playing') return false;
    const secret = this.state.secretItemId ? getSecretItemById(this.state.secretItemId) : undefined;
    const correct = secret ? checkGuessMatch(secret, guessText) : false;

    const msg: OnlineEventMessage = {
      id: `g_${Date.now()}`,
      senderId: this.currentPlayer.id,
      senderName: this.currentPlayer.username,
      type: 'guess',
      text: `Final guess: ${guessText}`,
      correct,
      timestamp: Date.now(),
    };

    const isHost = this.currentPlayer.id === this.state.hostId;
    const updated: OnlineMatchState = {
      ...this.state,
      messages: [...this.state.messages, msg],
      hostScore: this.state.hostScore + (isHost && correct ? 250 : 0),
      guestScore: this.state.guestScore + (!isHost && correct ? 250 : 0),
      status: correct ? 'finished' : 'playing',
      winnerId: correct ? this.currentPlayer.id : undefined,
      updatedAt: Date.now(),
    };

    if (correct && secret) {
      updated.messages.push({
        id: `win_${Date.now() + 2}`,
        senderId: 'system',
        senderName: 'Kiilitte',
        type: 'system',
        text: `${this.currentPlayer.username} guessed "${secret.name}" and won the duel!`,
        timestamp: Date.now() + 2,
      });
    } else {
      updated.messages.push({
        id: `miss_${Date.now() + 2}`,
        senderId: 'system',
        senderName: 'Kiilitte',
        type: 'system',
        text: `Not "${guessText}"! Keep deducing.`,
        timestamp: Date.now() + 2,
      });
    }

    this.broadcastState(updated);
    return correct;
  }

  requestRematch() {
    if (!this.state) return;
    const nextSecret = pickSecretItem(this.state.categoryId, this.state.difficulty, [this.state.secretItemId ?? '']);
    const updated: OnlineMatchState = {
      ...this.state,
      status: 'playing',
      roundNumber: this.state.roundNumber + 1,
      winnerId: undefined,
      secretItemId: nextSecret.id,
      turnPlayerId: this.currentPlayer.id,
      messages: [
        {
          id: `rem_${Date.now()}`,
          senderId: 'system',
          senderName: 'Kiilitte',
          type: 'rematch',
          text: `Round ${this.state.roundNumber + 1} started! New secret locked in.`,
          timestamp: Date.now(),
        },
      ],
      updatedAt: Date.now(),
    };
    this.broadcastState(updated);
  }

  private isOpponentSimulated(): boolean {
    if (!this.state) return true;
    const otherId = this.currentPlayer.id === this.state.hostId ? this.state.guestId : this.state.hostId;
    return !otherId || otherId.startsWith('lb_');
  }

  private emitState(next: OnlineMatchState) {
    this.state = next;
    this.handlers.onStateChange({ ...next });
  }

  private broadcastState(next: OnlineMatchState) {
    this.emitState(next);
    if (this.channel && this.usingSupabase) {
      this.channel.send({
        type: 'broadcast',
        event: 'room_state',
        payload: next,
      }).catch(() => {});
    }
  }

  destroy() {
    if (this.localTimer) {
      clearTimeout(this.localTimer);
      this.localTimer = null;
    }
    if (this.channel) {
      this.channel.unsubscribe().catch(() => {});
      this.channel = null;
    }
  }
}

export async function fetchGlobalLeaderboard(currentUser: PlayerProfile): Promise<LeaderboardEntry[]> {
  const sb = getSupabaseClient();
  let remote: LeaderboardEntry[] = [];

  if (sb && isSupabaseConfigured()) {
    try {
      const { data } = await sb
        .from('profiles')
        .select('id, username, avatar_emoji, country, xp, level, wins, games_played, best_streak')
        .order('xp', { ascending: false })
        .limit(25);
      if (data && data.length > 0) {
        remote = data.map((row) => ({
          id: row.id as string,
          username: (row.username as string) || 'Player',
          avatarEmoji: (row.avatar_emoji as string) || '⚡',
          country: (row.country as string) || 'MA',
          xp: Number(row.xp || 0),
          level: Number(row.level || 1),
          wins: Number(row.wins || 0),
          winRate: row.games_played ? Math.round((Number(row.wins || 0) / Number(row.games_played)) * 100) : 0,
          streak: Number(row.best_streak || 0),
          status: 'online' as const,
        }));
      }
    } catch {
      // silent fallback
    }
  }

  const base = remote.length > 0 ? remote : [...INITIAL_LEADERBOARD];
  const userRate = currentUser.stats.gamesPlayed > 0
    ? Math.round((currentUser.stats.wins / currentUser.stats.gamesPlayed) * 100)
    : 0;

  const withoutSelf = base.filter((e) => e.id !== currentUser.id);
  const selfEntry: LeaderboardEntry = {
    id: currentUser.id,
    username: currentUser.username,
    avatarEmoji: currentUser.avatarEmoji,
    country: currentUser.country,
    xp: currentUser.stats.xp,
    level: currentUser.stats.level,
    wins: currentUser.stats.wins,
    winRate: userRate,
    streak: currentUser.stats.currentStreak,
    isFriend: true,
    isCurrentUser: true,
    status: 'online',
  };

  return [...withoutSelf, selfEntry].sort((a, b) => b.xp - a.xp);
}
