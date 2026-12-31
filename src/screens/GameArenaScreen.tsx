import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  Clock,
  Lightbulb,
  Send,
  Sparkles,
  RotateCcw,
  Check,
  X,
  HelpCircle,
  Copy,
  Trophy,
  Target,
  Users,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import type {
  MatchConfig,
  MatchRecord,
  OnlineMatchState,
  PlayerProfile,
  QARecord,
  SecretItem,
  YesNoAnswer,
} from '../types/game';
import {
  getCategoryById,
  getItemsForCategory,
  getQuestionsForItemCategory,
  getSecretItemById,
} from '../data/categories';
import {
  calculateMatchRewards,
  checkGuessMatch,
  evaluateQuestion,
  filterCandidates,
  pickSecretItem,
  selectNextAiQuestion,
} from '../engine/aiEngine';
import { MultiplayerSession } from '../services/multiplayer';
import { feedback } from '../services/feedback';
import { CelebrationBurst } from '../components/CelebrationBurst';

interface GameArenaScreenProps {
  config: MatchConfig;
  profile: PlayerProfile;
  isDark: boolean;
  dailySecretItemId?: string;
  onExit: () => void;
  onFinishMatch: (record: MatchRecord, unlockedBonusXp: number) => void;
}

type ArenaPhase = 'picking-secret' | 'playing' | 'won' | 'lost';

export function GameArenaScreen({
  config,
  profile,
  isDark,
  dailySecretItemId,
  onExit,
  onFinishMatch,
}: GameArenaScreenProps) {
  const isReverse = config.mode === 'offline-reverse';
  const isOnline = config.mode === 'online-room' || config.mode === 'online-quick';
  const soundOn = profile.settings.soundEnabled;
  const hapticsOn = profile.settings.hapticsEnabled;

  const categoryDef = getCategoryById(config.categoryId);
  const pool = useMemo(() => getItemsForCategory(config.categoryId), [config.categoryId]);

  const [secret, setSecret] = useState<SecretItem>(() => {
    if (dailySecretItemId) {
      return getSecretItemById(dailySecretItemId) ?? pickSecretItem(config.categoryId, config.difficulty);
    }
    return pickSecretItem(config.categoryId, config.difficulty);
  });

  const [phase, setPhase] = useState<ArenaPhase>(isReverse ? 'picking-secret' : 'playing');
  const [qaHistory, setQaHistory] = useState<QARecord[]>([]);
  const [customInput, setCustomInput] = useState('');
  const [guessInput, setGuessInput] = useState('');
  const [showGuessSheet, setShowGuessSheet] = useState(false);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [timeLeft, setTimeLeft] = useState(config.timeLimitSec);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [lastFeedback, setLastFeedback] = useState<string | null>(null);
  const [finishedRecord, setFinishedRecord] = useState<MatchRecord | null>(null);

  // Reverse AI mode state
  const [aiCandidates, setAiCandidates] = useState<SecretItem[]>(pool);
  const [askedTraits, setAskedTraits] = useState<Set<string>>(new Set());
  const [aiCurrentQuestion, setAiCurrentQuestion] = useState<{ text: string; traitKey?: string; isFinalGuess?: boolean; guessItem?: SecretItem } | null>(null);
  const [playerPickedItem, setPlayerPickedItem] = useState<SecretItem | null>(null);

  // Online mode state
  const sessionRef = useRef<MultiplayerSession | null>(null);
  const [onlineState, setOnlineState] = useState<OnlineMatchState | null>(null);
  const [connMode, setConnMode] = useState<'supabase-realtime' | 'local-arena'>('local-arena');
  const [copiedCode, setCopiedCode] = useState(false);

  const feedEndRef = useRef<HTMLDivElement | null>(null);
  const recordedRef = useRef(false);

  const attemptsUsed = qaHistory.filter((q) => q.asker === (isReverse ? 'ai' : 'player')).length;
  const attemptsRemaining = Math.max(0, config.maxAttempts - attemptsUsed);

  // Structured questions available for current secret category
  const availableQuestions = useMemo(() => {
    const usedTraits = new Set(qaHistory.map((q) => q.traitKey).filter(Boolean));
    const list = getQuestionsForItemCategory(secret.categoryId);
    return list.filter((q) => !usedTraits.has(q.traitKey));
  }, [secret.categoryId, qaHistory]);

  // Remaining matching candidates for offline-guess helper badge
  const playerRemainingCount = useMemo(() => {
    if (isReverse) return aiCandidates.length;
    const catPool = getItemsForCategory(secret.categoryId);
    return filterCandidates(catPool, qaHistory).length;
  }, [isReverse, aiCandidates.length, secret.categoryId, qaHistory]);

  // Scroll Q&A feed automatically
  useEffect(() => {
    feedEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [qaHistory.length, onlineState?.messages.length, aiCurrentQuestion]);

  // Timer loop
  useEffect(() => {
    if (phase !== 'playing') return;
    const iv = setInterval(() => {
      setElapsedSec((prev) => prev + 1);
      if (config.timeLimitSec > 0) {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            clearInterval(iv);
            finalizeMatch(false, attemptsUsed);
            return 0;
          }
          return prev - 1;
        });
      }
    }, 1000);
    return () => clearInterval(iv);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, config.timeLimitSec, attemptsUsed]);

  // Setup Online Multiplayer Session
  useEffect(() => {
    if (!isOnline) return;
    const sess = new MultiplayerSession(profile, {
      onStateChange: (next) => {
        setOnlineState(next);
        if (next.secretItemId) {
          const found = getSecretItemById(next.secretItemId);
          if (found) setSecret(found);
        }
        if (next.status === 'finished' && !recordedRef.current) {
          const didWin = next.winnerId === profile.id;
          finalizeMatch(didWin, Math.max(1, next.messages.filter((m) => m.type === 'question').length), next.roomCode);
        }
      },
      onConnectionMode: setConnMode,
    });
    sessionRef.current = sess;

    if (config.mode === 'online-room' && config.roomCode) {
      void sess.joinRoom(config.roomCode, config.categoryId, config.difficulty);
    } else if (config.mode === 'online-room') {
      void sess.createRoom(config.categoryId, config.difficulty, false);
    } else {
      void sess.createRoom(config.categoryId, config.difficulty, true);
    }

    return () => {
      sess.destroy();
      sessionRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOnline]);

  // Initialize Reverse AI first question
  const startReverseWithSecret = (item?: SecretItem) => {
    feedback.tap(soundOn, hapticsOn);
    setPlayerPickedItem(item ?? null);
    const initialPool = item ? getItemsForCategory(item.categoryId) : pool;
    setAiCandidates(initialPool);
    const nextQ = selectNextAiQuestion(initialPool, new Set(), config.difficulty);
    if (nextQ) {
      setAiCurrentQuestion({ text: nextQ.text, traitKey: nextQ.traitKey });
    } else if (initialPool[0]) {
      setAiCurrentQuestion({ text: `Is it ${initialPool[0].name}?`, isFinalGuess: true, guessItem: initialPool[0] });
    }
    setPhase('playing');
  };

  const finalizeMatch = (won: boolean, finalAttempts: number, overrideRoomCode?: string) => {
    if (recordedRef.current) return;
    recordedRef.current = true;

    const rewards = calculateMatchRewards({
      won,
      difficulty: config.difficulty,
      attemptsUsed: Math.max(1, finalAttempts),
      maxAttempts: config.maxAttempts,
      durationSec: elapsedSec,
      hintsUsed,
      currentStreak: profile.stats.currentStreak,
      isDailyChallenge: config.isDailyChallenge,
      isOnline,
    });

    const record: MatchRecord = {
      id: `m_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      mode: config.mode,
      categoryId: config.categoryId,
      categoryName: categoryDef.shortName,
      difficulty: config.difficulty,
      secretName: isReverse && playerPickedItem ? playerPickedItem.name : secret.name,
      opponentName: isOnline
        ? (onlineState?.guestName && onlineState.guestId !== profile.id
            ? onlineState.guestName
            : onlineState?.hostName ?? 'Online Rival')
        : `Kiilitte AI (${config.difficulty})`,
      won,
      attemptsUsed: Math.max(1, finalAttempts),
      maxAttempts: config.maxAttempts,
      durationSec: elapsedSec,
      xpEarned: rewards.xpEarned,
      score: rewards.score,
      hintsUsed,
      playedAt: Date.now(),
      isDailyChallenge: config.isDailyChallenge,
      roomCode: overrideRoomCode ?? onlineState?.roomCode,
    };

    if (won) feedback.victory(soundOn, hapticsOn);
    else feedback.defeat(soundOn, hapticsOn);

    setFinishedRecord(record);
    setPhase(won ? 'won' : 'lost');
    onFinishMatch(record, rewards.xpEarned);
  };

  const handleAskQuestion = (text: string, traitKey?: string) => {
    const clean = text.trim();
    if (!clean || phase !== 'playing') return;

    if (isOnline && sessionRef.current) {
      feedback.tap(soundOn, hapticsOn);
      sessionRef.current.askQuestion(clean, traitKey);
      setCustomInput('');
      return;
    }

    if (attemptsRemaining <= 0) return;

    const evalRes = evaluateQuestion(secret, clean, traitKey);
    if (evalRes.answer === 'yes') feedback.yes(soundOn, hapticsOn);
    else feedback.no(soundOn, hapticsOn);

    const newRec: QARecord = {
      id: `qa_${Date.now()}`,
      asker: 'player',
      question: clean,
      traitKey: evalRes.matchedTraitKey ?? traitKey,
      answer: evalRes.answer,
      timestamp: Date.now(),
    };

    const updatedHistory = [...qaHistory, newRec];
    const catPool = getItemsForCategory(secret.categoryId);
    newRec.remainingAfter = filterCandidates(catPool, updatedHistory).length;

    setQaHistory(updatedHistory);
    setCustomInput('');
    setLastFeedback(evalRes.explanation ?? null);

    if (updatedHistory.length >= config.maxAttempts) {
      setShowGuessSheet(true);
    }
  };

  const handleSubmitGuess = (e?: React.FormEvent) => {
    e?.preventDefault();
    const clean = guessInput.trim();
    if (!clean) return;

    if (isOnline && sessionRef.current) {
      const ok = sessionRef.current.submitGuess(clean);
      setGuessInput('');
      setShowGuessSheet(false);
      if (!ok) {
        feedback.no(soundOn, hapticsOn);
        setLastFeedback(`"${clean}" isn't it — keep narrowing down!`);
      }
      return;
    }

    const correct = checkGuessMatch(secret, clean);
    setGuessInput('');
    setShowGuessSheet(false);

    if (correct) {
      finalizeMatch(true, attemptsUsed + 1);
    } else {
      feedback.no(soundOn, hapticsOn);
      const wrongRec: QARecord = {
        id: `g_${Date.now()}`,
        asker: 'player',
        question: `Guess: "${clean}"?`,
        answer: 'no',
        timestamp: Date.now(),
      };
      const next = [...qaHistory, wrongRec];
      setQaHistory(next);
      setLastFeedback(`Not "${clean}". Try another clue or question!`);
      if (next.length >= config.maxAttempts) {
        finalizeMatch(false, next.length);
      }
    }
  };

  const handleReverseReply = (ans: YesNoAnswer) => {
    if (!aiCurrentQuestion) return;
    if (ans === 'yes') feedback.yes(soundOn, hapticsOn);
    else feedback.no(soundOn, hapticsOn);

    // If AI made a final guess
    if (aiCurrentQuestion.isFinalGuess) {
      if (ans === 'yes') {
        // AI guessed right => player defeated (AI wins!)
        if (aiCurrentQuestion.guessItem) setSecret(aiCurrentQuestion.guessItem);
        finalizeMatch(false, attemptsUsed + 1);
      } else {
        // AI missed! Eliminate it and continue
        const remaining = aiCandidates.filter((c) => c.id !== aiCurrentQuestion.guessItem?.id);
        setAiCandidates(remaining);
        const rec: QARecord = {
          id: `rev_${Date.now()}`,
          asker: 'ai',
          question: aiCurrentQuestion.text,
          answer: ans,
          timestamp: Date.now(),
        };
        setQaHistory((h) => [...h, rec]);
        if (remaining.length === 0 || attemptsUsed + 1 >= config.maxAttempts) {
          // Player outsmarted the AI!
          finalizeMatch(true, attemptsUsed + 1);
          return;
        }
        const nextQ = selectNextAiQuestion(remaining, askedTraits, config.difficulty);
        if (nextQ) setAiCurrentQuestion({ text: nextQ.text, traitKey: nextQ.traitKey });
        else setAiCurrentQuestion({ text: `Is it ${remaining[0].name}?`, isFinalGuess: true, guessItem: remaining[0] });
      }
      return;
    }

    const rec: QARecord = {
      id: `rev_${Date.now()}`,
      asker: 'ai',
      question: aiCurrentQuestion.text,
      traitKey: aiCurrentQuestion.traitKey,
      answer: ans,
      timestamp: Date.now(),
    };
    const nextHist = [...qaHistory, rec];
    setQaHistory(nextHist);

    const nextAsked = new Set(askedTraits);
    if (aiCurrentQuestion.traitKey) nextAsked.add(aiCurrentQuestion.traitKey);
    setAskedTraits(nextAsked);

    const narrowed =
      ans === 'unsure' || !aiCurrentQuestion.traitKey
        ? aiCandidates
        : aiCandidates.filter((c) => Boolean(c.traits[aiCurrentQuestion.traitKey!]) === (ans === 'yes'));

    const safePool = narrowed.length > 0 ? narrowed : aiCandidates;
    setAiCandidates(safePool);

    if (nextHist.length >= config.maxAttempts) {
      finalizeMatch(true, nextHist.length);
      return;
    }

    if (safePool.length === 1) {
      setAiCurrentQuestion({
        text: `Aha! Are you thinking of ${safePool[0].name}?`,
        isFinalGuess: true,
        guessItem: safePool[0],
      });
      return;
    }

    const nextQ = selectNextAiQuestion(safePool, nextAsked, config.difficulty);
    if (nextQ) {
      setAiCurrentQuestion({ text: nextQ.text, traitKey: nextQ.traitKey });
    } else if (safePool[0]) {
      setAiCurrentQuestion({
        text: `Final deduction: Is it ${safePool[0].name}?`,
        isFinalGuess: true,
        guessItem: safePool[0],
      });
    } else {
      finalizeMatch(true, nextHist.length);
    }
  };

  const handleRevealHint = () => {
    if (hintsUsed >= 3 || phase !== 'playing' || isReverse) return;
    feedback.hint(soundOn, hapticsOn);
    setHintsUsed((h) => h + 1);
  };

  const handleRematch = () => {
    feedback.tap(soundOn, hapticsOn);
    recordedRef.current = false;
    setFinishedRecord(null);
    setQaHistory([]);
    setHintsUsed(0);
    setTimeLeft(config.timeLimitSec);
    setElapsedSec(0);
    setCustomInput('');
    setGuessInput('');
    setShowGuessSheet(false);
    setLastFeedback(null);
    setAskedTraits(new Set());

    if (isOnline && sessionRef.current) {
      sessionRef.current.requestRematch();
      setPhase('playing');
      return;
    }

    const nextSecret = pickSecretItem(config.categoryId, config.difficulty, [secret.id]);
    setSecret(nextSecret);
    if (isReverse) {
      setAiCandidates(pool);
      setPlayerPickedItem(null);
      setPhase('picking-secret');
    } else {
      setPhase('playing');
    }
  };

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  };

  const copyRoomCode = () => {
    if (!onlineState?.roomCode) return;
    navigator.clipboard?.writeText(onlineState.roomCode).catch(() => {});
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 1800);
  };

  return (
    <div className="min-h-dvh flex flex-col max-w-[460px] mx-auto px-4 pb-6 safe-top relative z-10">
      <CelebrationBurst active={phase === 'won'} isDark={isDark} />

      {/* Arena Top Bar */}
      <header className="flex items-center justify-between gap-2 pb-3">
        <motion.button
          type="button"
          whileTap={{ scale: 0.9 }}
          onClick={onExit}
          aria-label="Exit match"
          className="glass-chip w-10 h-10 rounded-full flex items-center justify-center text-primary cursor-pointer shrink-0"
        >
          <ArrowLeft className="w-5 h-5" />
        </motion.button>

        <div className="text-center min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-accent truncate">
            {isOnline ? `Room ${onlineState?.roomCode ?? '...'}` : categoryDef.shortName}
          </p>
          <p className="text-[12px] font-semibold text-secondary capitalize">
            {isReverse ? 'AI Guesses You' : isOnline ? (connMode === 'supabase-realtime' ? 'Realtime Duel' : 'Arena Duel') : `${config.difficulty} AI`}
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {config.timeLimitSec > 0 && phase === 'playing' && (
            <div
              className="glass-chip rounded-full px-2.5 py-1.5 flex items-center gap-1 text-[12px] font-bold tabular-nums"
              style={{ color: timeLeft <= 20 ? '#ef4444' : 'var(--text-primary)' }}
            >
              <Clock className="w-3.5 h-3.5" />
              {formatTime(timeLeft)}
            </div>
          )}
          <div className="glass-chip rounded-full px-2.5 py-1.5 flex items-center gap-1 text-[12px] font-bold tabular-nums text-accent">
            <Target className="w-3.5 h-3.5" />
            {attemptsRemaining}
          </div>
        </div>
      </header>

      {/* Online Scoreboard Strip */}
      {isOnline && onlineState && (
        <div className="glass-card p-3 mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-[18px]">{profile.avatarEmoji}</span>
            <div className="min-w-0">
              <p className="text-[12px] font-bold text-primary truncate">{profile.username}</p>
              <p className="text-[11px] font-bold text-accent tabular-nums">
                {profile.id === onlineState.hostId ? onlineState.hostScore : onlineState.guestScore} pts
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={copyRoomCode}
            className="glass-chip rounded-full px-2.5 py-1 flex items-center gap-1 text-[11px] font-bold tracking-[0.08em] text-primary cursor-pointer"
          >
            {copiedCode ? <Check className="w-3 h-3 text-accent" /> : <Copy className="w-3 h-3" />}
            {onlineState.roomCode}
          </button>

          <div className="flex items-center gap-2 text-right min-w-0">
            <div className="min-w-0">
              <p className="text-[12px] font-bold text-primary truncate">
                {onlineState.guestId === profile.id ? onlineState.hostName : (onlineState.guestName ?? 'Waiting...')}
              </p>
              <p className="text-[11px] font-bold text-secondary tabular-nums">
                {profile.id === onlineState.hostId ? onlineState.guestScore : onlineState.hostScore} pts
              </p>
            </div>
            <Users className="w-4 h-4 text-accent shrink-0" />
          </div>
        </div>
      )}

      {/* ============ REVERSE MODE: PICK SECRET ============ */}
      {phase === 'picking-secret' && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex-1 flex flex-col gap-3"
        >
          <div className="glass-card-strong p-5 text-center space-y-2">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-accent">
              Reverse Challenge
            </p>
            <h2 className="text-[21px] font-bold text-primary tracking-[-0.02em]">
              Secretly lock in an entry
            </h2>
            <p className="text-[12.5px] text-secondary">
              Pick one below — Kiilitte AI will try to deduce it using logical YES/NO questions.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2.5 overflow-y-auto no-scrollbar pb-4">
            {pool.slice(0, 12).map((item) => (
              <motion.button
                key={item.id}
                type="button"
                whileTap={{ scale: 0.95 }}
                onClick={() => startReverseWithSecret(item)}
                className="glass-card p-3.5 text-left cursor-pointer rounded-[20px]"
              >
                <p className="font-bold text-[13.5px] text-primary leading-snug">{item.name}</p>
                <p className="text-[11px] text-tertiary mt-0.5 line-clamp-1">{item.subtitle}</p>
              </motion.button>
            ))}
          </div>
        </motion.div>
      )}

      {/* ============ ONLINE WAITING ROOM ============ */}
      {isOnline && onlineState?.status === 'waiting' && phase === 'playing' && (
        <div className="flex-1 flex flex-col items-center justify-center text-center px-4 gap-5">
          <div className="w-20 h-20 rounded-full glass-card flex items-center justify-center">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ repeat: Infinity, duration: 2.2, ease: 'linear' }}
              className="w-10 h-10 rounded-full border-2 border-t-transparent"
              style={{ borderColor: 'var(--accent-primary)', borderTopColor: 'transparent' }}
            />
          </div>
          <div>
            <h2 className="text-[21px] font-bold text-primary tracking-[-0.02em]">
              {config.mode === 'online-quick' ? 'Finding a worthy rival...' : 'Waiting for opponent'}
            </h2>
            <p className="text-[13px] text-secondary mt-1">
              Share code <span className="font-bold text-accent tracking-[0.1em]">{onlineState.roomCode}</span> with a friend to duel.
            </p>
          </div>
          {config.mode === 'online-room' && (
            <button
              type="button"
              onClick={() => sessionRef.current?.startSimulatedOpponent()}
              className="glass-btn-accent rounded-full px-6 py-3 text-[14px] font-bold cursor-pointer"
            >
              Play Arena Rival Now
            </button>
          )}
        </div>
      )}

      {/* ============ ACTIVE GAMEPLAY ============ */}
      {phase === 'playing' && (!isOnline || onlineState?.status === 'playing') && (
        <div className="flex-1 flex flex-col gap-3 min-h-0">
          {/* Status / Remaining Strip */}
          {!isOnline && profile.settings.showRemainingCount && (
            <div className="flex items-center justify-between px-1 text-[12px]">
              <span className="font-medium text-secondary">
                {isReverse
                  ? `Thinking of: ${playerPickedItem?.name ?? 'Your Secret'}`
                  : `Category: ${getCategoryById(secret.categoryId).shortName}`}
              </span>
              <span className="font-semibold text-accent tabular-nums">
                {playerRemainingCount} possible left
              </span>
            </div>
          )}

          {/* Hints Banner (when revealed) */}
          <AnimatePresence>
            {hintsUsed > 0 && !isReverse && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="glass-card p-3 space-y-1.5"
              >
                {secret.hints.slice(0, hintsUsed).map((h, i) => (
                  <div key={i} className="flex items-start gap-2 text-[12px] text-primary">
                    <Lightbulb className="w-3.5 h-3.5 text-accent shrink-0 mt-0.5" />
                    <span>{h}</span>
                  </div>
                ))}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Q&A Transcript Feed */}
          <div className="flex-1 overflow-y-auto no-scrollbar space-y-2.5 py-1 min-h-[180px] max-h-[42dvh]">
            {!isOnline && qaHistory.length === 0 && !isReverse && (
              <div className="glass-card p-5 text-center space-y-2 my-4">
                <Sparkles className="w-6 h-6 text-accent mx-auto" />
                <p className="text-[14px] font-bold text-primary">A secret is locked inside.</p>
                <p className="text-[12px] text-secondary leading-relaxed">
                  Tap a smart YES/NO question below, or type your own question to narrow down the answer.
                </p>
              </div>
            )}

            {isOnline && onlineState?.messages.map((m) => (
              <motion.div
                key={m.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                className={`flex ${m.type === 'system' || m.type === 'rematch' ? 'justify-center' : m.senderId === profile.id ? 'justify-end' : 'justify-start'}`}
              >
                {m.type === 'system' || m.type === 'rematch' ? (
                  <span className="text-[11px] font-medium px-3 py-1 rounded-full glass-chip text-secondary">
                    {m.text}
                  </span>
                ) : (
                  <div
                    className="max-w-[82%] rounded-[18px] px-3.5 py-2.5 text-[13px] glass-card"
                    style={
                      m.type === 'answer'
                        ? {
                            background: m.answer === 'yes' ? 'var(--yes-bg)' : 'var(--no-bg)',
                            color: m.answer === 'yes' ? 'var(--yes-text)' : 'var(--no-text)',
                            borderColor: m.answer === 'yes' ? 'var(--yes-border)' : 'var(--no-border)',
                          }
                        : undefined
                    }
                  >
                    <p className="text-[10px] font-bold uppercase tracking-[0.08em] opacity-70 mb-0.5">
                      {m.senderName}
                    </p>
                    <p className="font-semibold">{m.text}</p>
                  </div>
                )}
              </motion.div>
            ))}

            {!isOnline && qaHistory.map((qa) => (
              <motion.div
                key={qa.id}
                initial={{ opacity: 0, y: 8, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                className="glass-card px-4 py-3 flex items-center justify-between gap-3 rounded-[20px]"
              >
                <p className="text-[13.5px] font-medium text-primary leading-snug flex-1">
                  {qa.question}
                </p>
                <span
                  className="text-[11px] font-extrabold uppercase tracking-[0.08em] px-2.5 py-1 rounded-full border shrink-0"
                  style={{
                    background:
                      qa.answer === 'yes'
                        ? 'var(--yes-bg)'
                        : qa.answer === 'no'
                        ? 'var(--no-bg)'
                        : 'var(--warn-bg)',
                    color:
                      qa.answer === 'yes'
                        ? 'var(--yes-text)'
                        : qa.answer === 'no'
                        ? 'var(--no-text)'
                        : 'var(--warn-text)',
                    borderColor:
                      qa.answer === 'yes'
                        ? 'var(--yes-border)'
                        : qa.answer === 'no'
                        ? 'var(--no-border)'
                        : 'transparent',
                  }}
                >
                  {qa.answer}
                </span>
              </motion.div>
            ))}
            <div ref={feedEndRef} />
          </div>

          {lastFeedback && !isReverse && (
            <p className="text-[11.5px] text-tertiary text-center px-2">{lastFeedback}</p>
          )}

          {/* REVERSE MODE AI QUESTION PANEL */}
          {isReverse && aiCurrentQuestion && (
            <motion.div
              key={aiCurrentQuestion.text}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="glass-card-strong p-5 space-y-4 mt-auto"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-accent">
                  {aiCurrentQuestion.isFinalGuess ? 'AI Final Guess' : `AI Question #${attemptsUsed + 1}`}
                </span>
                <span className="text-[11px] font-semibold text-tertiary">
                  {aiCandidates.length} candidates
                </span>
              </div>
              <p className="text-[19px] font-bold text-primary leading-snug tracking-[-0.02em]">
                {aiCurrentQuestion.text}
              </p>
              <div className="grid grid-cols-3 gap-2">
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.94 }}
                  onClick={() => handleReverseReply('yes')}
                  className="py-3.5 rounded-[18px] font-bold text-[14px] flex items-center justify-center gap-1.5 border cursor-pointer"
                  style={{ background: 'var(--yes-bg)', color: 'var(--yes-text)', borderColor: 'var(--yes-border)' }}
                >
                  <Check className="w-4 h-4" /> YES
                </motion.button>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.94 }}
                  onClick={() => handleReverseReply('no')}
                  className="py-3.5 rounded-[18px] font-bold text-[14px] flex items-center justify-center gap-1.5 border cursor-pointer"
                  style={{ background: 'var(--no-bg)', color: 'var(--no-text)', borderColor: 'var(--no-border)' }}
                >
                  <X className="w-4 h-4" /> NO
                </motion.button>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.94 }}
                  onClick={() => handleReverseReply('unsure')}
                  className="py-3.5 rounded-[18px] font-semibold text-[13px] flex items-center justify-center gap-1 glass-chip text-secondary cursor-pointer"
                >
                  <HelpCircle className="w-4 h-4" /> Skip
                </motion.button>
              </div>
            </motion.div>
          )}

          {/* PLAYER ASKS YES/NO CONTROLS (Offline Guess & Online) */}
          {!isReverse && (
            <div className="space-y-2.5 mt-auto">
              {/* Quick Logical Question Chips */}
              {availableQuestions.length > 0 && (
                <div className="flex gap-2 overflow-x-auto no-scrollbar pb-0.5">
                  {availableQuestions.slice(0, 5).map((q) => (
                    <motion.button
                      key={q.id}
                      type="button"
                      whileTap={{ scale: 0.95 }}
                      onClick={() => handleAskQuestion(q.text, q.traitKey)}
                      className="glass-chip rounded-full px-3.5 py-2 text-[12px] font-semibold text-primary whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {q.text}
                    </motion.button>
                  ))}
                </div>
              )}

              {/* Custom YES/NO Question Input */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleAskQuestion(customInput);
                }}
                className="flex items-center gap-2"
              >
                <input
                  id="input-custom-question"
                  type="text"
                  value={customInput}
                  onChange={(e) => setCustomInput(e.target.value)}
                  placeholder="Ask a YES / NO question..."
                  className="flex-1 glass-card rounded-full px-4 py-3 text-[13.5px] text-primary placeholder:text-tertiary outline-none"
                />
                <motion.button
                  id="btn-send-question"
                  type="submit"
                  whileTap={{ scale: 0.92 }}
                  disabled={!customInput.trim()}
                  aria-label="Send question"
                  className="glass-btn-accent w-11 h-11 rounded-full flex items-center justify-center cursor-pointer disabled:opacity-45 shrink-0"
                >
                  <Send className="w-4 h-4" />
                </motion.button>
              </form>

              {/* Hint + Guess Action Row */}
              <div className="flex gap-2.5">
                {!isOnline && (
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.95 }}
                    onClick={handleRevealHint}
                    disabled={hintsUsed >= 3}
                    className="glass-chip rounded-full px-4 py-3 text-[13px] font-bold text-primary flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40"
                  >
                    <Lightbulb className="w-4 h-4 text-accent" />
                    Hint ({3 - hintsUsed})
                  </motion.button>
                )}
                <motion.button
                  id="btn-open-guess"
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  onClick={() => setShowGuessSheet(true)}
                  className="glass-btn-accent flex-1 rounded-full py-3 text-[14px] font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  I Know It — Guess!
                </motion.button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ============ FINAL GUESS SHEET ============ */}
      <AnimatePresence>
        {showGuessSheet && phase === 'playing' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/55 backdrop-blur-md flex items-end sm:items-center justify-center p-4"
            onClick={() => setShowGuessSheet(false)}
          >
            <motion.form
              initial={{ y: 50, scale: 0.96 }}
              animate={{ y: 0, scale: 1 }}
              exit={{ y: 50, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              onSubmit={handleSubmitGuess}
              className="glass-card-strong w-full max-w-[410px] p-5 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-[18px] font-bold text-primary">Lock In Your Guess</h3>
                <button
                  type="button"
                  onClick={() => setShowGuessSheet(false)}
                  className="w-8 h-8 rounded-full glass-chip flex items-center justify-center text-secondary cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <input
                id="input-final-guess"
                type="text"
                autoFocus
                value={guessInput}
                onChange={(e) => setGuessInput(e.target.value)}
                placeholder="Type the exact name..."
                className="w-full rounded-[18px] px-4 py-3.5 text-[15px] font-semibold outline-none glass-chip text-primary placeholder:text-tertiary"
              />
              {/* Smart quick suggestion chips from matching candidates */}
              <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto no-scrollbar">
                {getItemsForCategory(secret.categoryId)
                  .filter((i) => !guessInput.trim() || i.name.toLowerCase().includes(guessInput.toLowerCase()))
                  .slice(0, 6)
                  .map((i) => (
                    <button
                      key={i.id}
                      type="button"
                      onClick={() => setGuessInput(i.name)}
                      className="text-[11.5px] font-semibold px-2.5 py-1 rounded-full glass-chip text-secondary cursor-pointer"
                    >
                      {i.name}
                    </button>
                  ))}
              </div>
              <button
                id="btn-submit-guess"
                type="submit"
                className="glass-btn-accent w-full rounded-full py-3.5 text-[15px] font-bold cursor-pointer"
              >
                Submit Final Guess
              </button>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ============ VICTORY / DEFEAT RESULT SCREEN ============ */}
      {(phase === 'won' || phase === 'lost') && finishedRecord && (
        <motion.div
          initial={{ opacity: 0, scale: 0.94, y: 18 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 320, damping: 26 }}
          className="flex-1 flex flex-col justify-center gap-4"
        >
          <div className="glass-card-strong p-6 text-center space-y-4">
            <div
              className="w-16 h-16 rounded-[22px] mx-auto flex items-center justify-center"
              style={{
                background: phase === 'won' ? 'var(--accent-gradient)' : 'var(--no-bg)',
                color: phase === 'won' ? 'var(--text-on-accent)' : 'var(--no-text)',
                boxShadow: phase === 'won' ? 'var(--accent-glow)' : undefined,
              }}
            >
              {phase === 'won' ? <Trophy className="w-8 h-8" /> : <XCircle className="w-8 h-8" />}
            </div>

            <div>
              <p className="text-[11.5px] font-bold uppercase tracking-[0.14em] text-accent">
                {phase === 'won' ? 'Brilliant Deduction' : 'Match Complete'}
              </p>
              <h2 className="text-[28px] font-bold text-primary tracking-[-0.03em] mt-1">
                {phase === 'won' ? 'Victory!' : 'Outsmarted'}
              </h2>
              <p className="text-[14px] text-secondary mt-1">
                The secret was <span className="font-bold text-primary">{finishedRecord.secretName}</span>
              </p>
            </div>

            <div className="glass-card p-3.5 text-left rounded-[18px]">
              <p className="text-[11.5px] font-semibold text-accent flex items-center gap-1 mb-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> Did you know?
              </p>
              <p className="text-[12.5px] text-secondary leading-relaxed">{secret.fact}</p>
            </div>

            <div className="grid grid-cols-3 gap-2 pt-1">
              <div className="glass-chip rounded-[18px] py-3">
                <p className="text-[18px] font-bold text-accent tabular-nums">+{finishedRecord.xpEarned}</p>
                <p className="text-[10.5px] text-tertiary font-semibold">XP Earned</p>
              </div>
              <div className="glass-chip rounded-[18px] py-3">
                <p className="text-[18px] font-bold text-primary tabular-nums">{finishedRecord.attemptsUsed}</p>
                <p className="text-[10.5px] text-tertiary font-semibold">Questions</p>
              </div>
              <div className="glass-chip rounded-[18px] py-3">
                <p className="text-[18px] font-bold text-primary tabular-nums">{formatTime(finishedRecord.durationSec)}</p>
                <p className="text-[10.5px] text-tertiary font-semibold">Time</p>
              </div>
            </div>

            <div className="flex gap-2.5 pt-2">
              <button
                type="button"
                onClick={onExit}
                className="glass-chip flex-1 rounded-full py-3.5 text-[14px] font-bold text-primary cursor-pointer"
              >
                Home
              </button>
              <motion.button
                id="btn-rematch"
                type="button"
                whileTap={{ scale: 0.95 }}
                onClick={handleRematch}
                className="glass-btn-accent flex-1 rounded-full py-3.5 text-[14px] font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Rematch
              </motion.button>
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
}
