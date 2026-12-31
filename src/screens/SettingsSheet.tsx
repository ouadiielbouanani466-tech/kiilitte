import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Sun,
  Moon,
  Monitor,
  Volume2,
  Vibrate,
  Bell,
  Globe,
  Shield,
  Database,
  Trash2,
  Check,
} from 'lucide-react';
import type { PlayerSettings, ThemeMode } from '../types/game';
import {
  getStoredSupabaseConfig,
  saveSupabaseConfig,
} from '../services/supabaseClient';

interface SettingsSheetProps {
  open: boolean;
  settings: PlayerSettings;
  onUpdate: (patch: Partial<PlayerSettings>) => void;
  onClose: () => void;
  onResetData: () => void;
}

const LANGUAGES: { id: PlayerSettings['language']; label: string }[] = [
  { id: 'en', label: 'English' },
  { id: 'fr', label: 'Français' },
  { id: 'ar', label: 'العربية' },
  { id: 'es', label: 'Español' },
];

export function SettingsSheet({
  open,
  settings,
  onUpdate,
  onClose,
  onResetData,
}: SettingsSheetProps) {
  const existing = getStoredSupabaseConfig();
  const [sbUrl, setSbUrl] = useState(existing?.url ?? '');
  const [sbKey, setSbKey] = useState(existing?.anonKey ?? '');
  const [sbSaved, setSbSaved] = useState(false);

  const handleSaveSupabase = () => {
    saveSupabaseConfig(sbUrl, sbKey);
    setSbSaved(true);
    setTimeout(() => setSbSaved(false), 2000);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', stiffness: 360, damping: 32 }}
            onClick={(e) => e.stopPropagation()}
            className="glass-card-strong w-full max-w-[440px] max-h-[86dvh] overflow-y-auto no-scrollbar rounded-t-[32px] sm:rounded-[30px] p-5 space-y-5"
          >
            <div className="flex items-center justify-between sticky top-0 z-10 pb-2">
              <h2 className="text-[20px] font-bold text-primary tracking-[-0.02em]">Settings</h2>
              <button
                type="button"
                onClick={onClose}
                className="w-9 h-9 rounded-full glass-chip flex items-center justify-center text-primary cursor-pointer"
                aria-label="Close settings"
              >
                <X className="w-4.5 h-4.5" />
              </button>
            </div>

            {/* Theme Switcher */}
            <div className="space-y-2">
              <p className="text-[12px] font-bold uppercase tracking-[0.08em] text-tertiary">
                Appearance
              </p>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'light', label: 'Light', Icon: Sun },
                    { id: 'dark', label: 'Dark', Icon: Moon },
                    { id: 'system', label: 'System', Icon: Monitor },
                  ] as { id: ThemeMode; label: string; Icon: typeof Sun }[]
                ).map(({ id, label, Icon }) => {
                  const active = settings.theme === id;
                  return (
                    <button
                      key={id}
                      id={`theme-opt-${id}`}
                      type="button"
                      onClick={() => onUpdate({ theme: id })}
                      className="py-3 rounded-[18px] flex flex-col items-center gap-1.5 text-[12px] font-bold cursor-pointer border transition-all"
                      style={{
                        background: active ? 'var(--accent-gradient)' : 'var(--glass-bg-subtle)',
                        color: active ? 'var(--text-on-accent)' : 'var(--text-primary)',
                        borderColor: active ? 'transparent' : 'var(--glass-border)',
                        boxShadow: active ? 'var(--accent-glow)' : undefined,
                      }}
                    >
                      <Icon className="w-4.5 h-4.5" />
                      {label}
                    </button>
                  );
                })}
              </div>
              <p className="text-[11px] text-tertiary px-1">
                Light Mode: Emerald & White · Dark Mode: Yellow & Black
              </p>
            </div>

            {/* Controls & Preferences */}
            <div className="space-y-2.5">
              <p className="text-[12px] font-bold uppercase tracking-[0.08em] text-tertiary">
                Experience
              </p>
              {[
                { key: 'soundEnabled' as const, label: 'Sound Effects', Icon: Volume2 },
                { key: 'hapticsEnabled' as const, label: 'Haptic Feedback', Icon: Vibrate },
                { key: 'notificationsEnabled' as const, label: 'Daily Challenge Alerts', Icon: Bell },
                { key: 'showRemainingCount' as const, label: 'Show Possible Matches Helper', Icon: Shield },
              ].map(({ key, label, Icon }) => {
                const enabled = settings[key];
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => onUpdate({ [key]: !enabled })}
                    className="glass-card w-full px-4 py-3 flex items-center justify-between rounded-[18px] cursor-pointer"
                  >
                    <span className="flex items-center gap-3 text-[13.5px] font-semibold text-primary">
                      <Icon className="w-4 h-4 text-accent" />
                      {label}
                    </span>
                    <span
                      className="w-11 h-6 rounded-full p-0.5 transition-colors flex items-center"
                      style={{
                        background: enabled ? 'var(--accent-primary)' : 'rgba(148,163,184,0.35)',
                        justifyContent: enabled ? 'flex-end' : 'flex-start',
                      }}
                    >
                      <span className="w-5 h-5 rounded-full bg-white shadow-sm" />
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Language */}
            <div className="space-y-2">
              <p className="text-[12px] font-bold uppercase tracking-[0.08em] text-tertiary flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5 text-accent" /> Language
              </p>
              <div className="grid grid-cols-2 gap-2">
                {LANGUAGES.map((lang) => {
                  const active = settings.language === lang.id;
                  return (
                    <button
                      key={lang.id}
                      type="button"
                      onClick={() => onUpdate({ language: lang.id })}
                      className="py-2 rounded-[14px] text-[12.5px] font-semibold cursor-pointer border"
                      style={{
                        background: active ? 'var(--accent-soft-strong)' : 'transparent',
                        color: active ? 'var(--accent-primary)' : 'var(--text-secondary)',
                        borderColor: active ? 'var(--accent-primary)' : 'var(--glass-border-outer)',
                      }}
                    >
                      {lang.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Supabase Cloud Backend Connection */}
            <div className="glass-card p-4 space-y-2.5 rounded-[20px]">
              <p className="text-[12.5px] font-bold text-primary flex items-center gap-1.5">
                <Database className="w-4 h-4 text-accent" />
                Supabase Cloud Sync (Optional)
              </p>
              <p className="text-[11px] text-secondary leading-relaxed">
                Connect your Supabase project URL & anon key for cross-device Realtime rooms and global auth. Leave blank for offline-first local mode.
              </p>
              <input
                type="url"
                value={sbUrl}
                onChange={(e) => setSbUrl(e.target.value)}
                placeholder="https://xyz.supabase.co"
                className="w-full rounded-[12px] px-3 py-2 text-[12px] glass-chip text-primary outline-none"
              />
              <input
                type="text"
                value={sbKey}
                onChange={(e) => setSbKey(e.target.value)}
                placeholder="Supabase anon public key"
                className="w-full rounded-[12px] px-3 py-2 text-[12px] glass-chip text-primary outline-none"
              />
              <button
                type="button"
                onClick={handleSaveSupabase}
                className="glass-btn-accent rounded-full px-4 py-2 text-[12px] font-bold flex items-center gap-1.5 cursor-pointer"
              >
                {sbSaved ? <Check className="w-3.5 h-3.5" /> : null}
                {sbSaved ? 'Saved' : 'Save Connection'}
              </button>
            </div>

            {/* Reset Data */}
            <button
              type="button"
              onClick={onResetData}
              className="w-full py-3 rounded-full text-[13px] font-bold flex items-center justify-center gap-2 cursor-pointer border"
              style={{
                background: 'var(--no-bg)',
                color: 'var(--no-text)',
                borderColor: 'var(--no-border)',
              }}
            >
              <Trash2 className="w-4 h-4" />
              Reset Local Progress
            </button>

            <p className="text-center text-[11px] text-tertiary pb-2">
              Kiilitte v1.0.0 · com.kiilitte.game · No ads, no pay-to-win
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
