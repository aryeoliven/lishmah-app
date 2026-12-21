# CLAUDE.md

Kavius (קביעו׳ס): Hebrew RTL PWA for daily Shnayim Mikra v'Echad Targum.
React 18 + Vite + TypeScript + Tailwind 3, Supabase, texts from the Sefaria API.

## Structure

- `src/App.tsx`: app shell, screen routing and top-level state (no router library).
- `src/components/`: one file per screen or visual piece (`StudyScreen`, `QuizScreen`, `ChavuraScreen`, `AdminPanel`, ...).
- `src/services/`: all Supabase and Sefaria calls (`progressService`, `chavuraService`, `questionService`, `sefaria`). Components should not query Supabase directly.
- `src/lib/supabase.ts`: Supabase client. It is `null` when env vars are missing, so guard with `isSupabaseConfigured`.
- `src/i18n/he.ts`: all UI copy (`HE` object). Put text here, not inline in components.
- `src/utils/`: helpers (streak, Hebrew numerals and refs, quiz generation, sound, PWA install, silent auto-update in `appUpdate.ts`).
- `src/data/fallbackParasha.ts`: offline fallback text. `src/types.ts`: shared types.
- `public/`: `sw.js` (service worker), manifest, icons, `fonts/KeterYG-Medium.woff2`, `illustrations/`, `audio/`.
- `vite.config.ts` writes `version.json` with a build id on every build; `appUpdate.ts` compares against it to reload installed apps.

## Design tokens

- Defined as CSS variables in `src/styles/theme.css` (`:root`, `--kviyus-*`, `--color-*`, `--shadow-*`, `--text-*`, `--font-*`).
- Exposed to Tailwind in `tailwind.config.js` (`theme.extend`: colors, fontFamily `font-ui` / `font-torah`, boxShadow `shadow-tactile-*`, animations).
- A new token needs both: a variable in `theme.css` and a mapping in `tailwind.config.js`.
- Note: shadcn is not installed yet; components are hand-written Tailwind.

## Run and check

```bash
npm ci
cp .env.example .env   # fill VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY
npm run dev            # local dev server
npm run typecheck      # tsc --noEmit
npm run build          # tsc -b + vite build -> dist/
npm run preview        # serve the built app
```

- No test suite or linter. Before a PR: `npm run typecheck` and `npm run build` must pass, then check the screen in `npm run dev`.
- Netlify builds `main` with `npm run build`, publishes `dist`, see `netlify.toml` (SPA redirect, no-cache headers for `index.html`, `sw.js`, `version.json`). `vercel.json` is a leftover and unused.

## Supabase

No schema or migrations in the repo; the database is managed in the Supabase dashboard.

Tables:
- `profiles`: display name, `avatar_url`, `is_admin`, `pearls_balance`.
- `aliyah_progress`: per user, `parasha_key` + `aliyah_num`, `completed`.
- `parasha_questions`: curated quiz questions per parasha.
- `parasha_chests`: Shabbat chest per user per `parasha_key`.
- `chavurot`, `chavura_members`: study groups and membership.
- `chavura_interactions`: member-to-member nudges (`to_user_id`, `seen`). `chavura_chest_claims`: group chest.
- `shabbat_notes`, `shabbat_note_likes`, `shabbat_note_rewards`: Shabbat notes and their likes and rewards.
- `app_settings`: single row `id = 1`, global settings (pearl amounts) edited from `AdminPanel`.

RPCs: `create_chavura`, `join_chavura_by_code`, `leave_chavura`, `claim_chavura_chest`, `get_chavura_weekly_dashboard`.
Storage bucket: `avatars`.
