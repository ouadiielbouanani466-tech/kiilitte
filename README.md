# Kiilitte

**Think Fast. Guess Smart. Win.**

A competitive YES/NO deduction game built with **React**, **TypeScript**, **Tailwind CSS**, **Framer Motion**, **IndexedDB**, **Supabase Realtime**, and **Capacitor 8** for Android (`com.kiilitte.game`).

## Highlights
- **Offline AI Mode**: Play anywhere with zero internet — ask structured or free-text YES/NO questions, or flip the table in **AI Guesses You** (Reverse mode) powered by an entropy-maximizing question engine (3.39 avg questions to isolate any secret).
- **Online Multiplayer**: Private room codes, Quick Match, turn-based scoreboard sync, and rematch flow via Supabase Realtime (with instant local arena fallback when offline or unconfigured).
- **10 Categories / 96 Entries**: Cars & Automotive, Football Players, Famous People, Animals, Anime Characters, Video Game Characters, Movies & Series, Technology, Countries & Landmarks, and Random Mix.
- **Premium iOS Liquid Glass UI**: Real `backdrop-filter: blur(...)` frosted panels, specular reflections, floating capsule bottom navigation bar, Emerald Green + White **Light Mode**, and Yellow + Black **Dark Mode**.
- **Progression**: XP, escalating levels, daily challenges, 10 achievements, global & friends leaderboards, win streaks, and full IndexedDB match history.

## Project Structure
- `src/data/categories.ts` — 10-category structured database with 96 tagged entries & traits.
- `src/engine/aiEngine.ts` — Entropy AI selector, free-text YES/NO evaluator, fuzzy guess matcher, XP curves.
- `src/services/storage.ts` — IndexedDB offline-first persistence.
- `src/services/multiplayer.ts` — Supabase Realtime + Local Arena session controller.
- `supabase/schema.sql` — Ready-to-run Supabase tables, RLS policies, and Realtime publication.
- `android/` — Full native Capacitor Android project (`com.kiilitte.game`).

## Enable Live Supabase Cloud Multiplayer (Optional)
1. Create a free Supabase project and run [`supabase/schema.sql`](supabase/schema.sql) in the SQL Editor.
2. Open **Profile → Settings → Supabase Cloud Sync** inside the app (or set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in `.env` before building).

## Rebuild Android APKs
```bash
npm run build
npx cap sync android
cd android && ./gradlew assembleDebug assembleRelease
```
- Debug APK: `android/app/build/outputs/apk/debug/app-debug.apk`
- Signed Release APK: `android/app/build/outputs/apk/release/app-release.apk`
