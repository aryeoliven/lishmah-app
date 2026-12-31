# CLAUDE.md

Lishmah (לשמה): Hebrew RTL PWA for daily Shnayim Mikra v'Echad Targum.
React 18 + Vite + TypeScript + Tailwind 3, Supabase, texts from the Sefaria API.

## Structure

- `src/App.tsx`: app shell, screen routing and top-level state (no router library).
- `src/components/`: one file per screen or visual piece (`StudyScreen`, `QuizScreen`, `ChavuraScreen`, `AdminPanel`, ...).
- `src/components/ui/`: the shared pieces every screen is built from: buttons, fields, tabs, modals, the logo and more. The full list is the tables in `docs/design.md`, "רכיבים". Use them; do not draw a button or a modal again.
- `src/services/`: all Supabase and Sefaria calls (`progressService`, `chavuraService`, `questionService`, `feedbackService`, `inviteService`, `usageService`, `reminderService`, `handoffService`, `authService`, `onboardingService`, `sefaria`). Components should not query Supabase directly.
  `sefaria.ts` also saves the open parasha and next week's on the device (`saveParashaForOffline`), so they open without a connection. `fetchStepVerses` throws when a text cannot be loaded: show the error, never the text of another parasha.
- `src/lib/supabase.ts`: Supabase client. It is `null` when env vars are missing, so guard with `isSupabaseConfigured`. `readStoredSession` tells who is signed in when there is no connection to renew the sign-in.
- `src/i18n/he.ts`: all UI copy (`HE` object). Put text here, not inline in components.
- `src/i18n/editableTexts.ts`: the texts admins can edit in the panel's texts tab, by screen. `textEdits.ts` puts their edits inside `HE` at runtime, so read `HE.x.y` while rendering, never copy a text into a module-level constant (an object such as `HE.shop.notify` is fine). `textService.ts` loads and saves the edits.
- `src/mountain/`: the 3D Mount Sinai of the path screen (three.js). `loadMountain.ts` loads it once, its code in its own chunk together with `files/`, and `main.tsx` starts that as soon as the app opens; `opening.ts` and `opening/` are the opening shown until the scene is ready: a film on the first visit, a still picture after it (`MountainOpening.tsx` draws it); `MountainScene.ts` is the scene and its touch handling; `framing.ts` is the camera and positions, without three.js; `climber.ts` is the figure that climbs, `celebration.ts` the storm of a completed aliyah. `SteppingPath.tsx` gives it the week and puts the HTML on top. `manifest.json`, `files/` and `opening/` are generated.
- `src/utils/`: helpers (streak, Hebrew numerals and refs, quiz generation, sound, PWA install, silent auto-update in `appUpdate.ts`).
  `studyPlace.ts` keeps on the device where the user stopped in each aliyah (verse, or quiz question). An aliyah is recorded when its second reading ends (`handleFinishRounds`); the quiz only improves that record.
  `onboarding.ts` is the state of the onboarding on this phone: which version of the A/B test, the answers, and a random number that says nothing about who it is. `?onboarding=short` or `long` shows a version without counting it.
  `guest.ts` is using the app without an account: progress is saved under its own key, and `adoptGuest` moves it to the account at sign-in, before the account's progress is loaded. In `App.tsx`, `isGuestInApp` is such a user, and `isAppHidden` means the sign-in screen or the onboarding is shown. Anything that needs an account opens `SignUpGate`.
  `noteDraft.ts` keeps the idea on the parasha on the device until it is published.
  `backGesture.ts` makes the phone's back gesture close what was opened last. `useDialog` uses it for every modal, drawer and full page; a new screen calls `useBackGesture` itself.
- `src/data/fallbackParasha.ts`: offline fallback text. `src/data/shopPrizes.ts`: the prizes and prices of the temporary shop (display only, no purchases). `src/types.ts`: shared types.
- `public/`: `_headers` (security headers, read by Cloudflare), `sw.js` (service worker: stored copy first for the hashed `/assets/`, network first for the rest, and the stored copy after 3 seconds of waiting), manifest, icons, `fonts/` (Secular One and Noto Serif Hebrew Black, with their licenses), `illustrations/`, `audio/`.
- `scripts/design-check.mjs` and `scripts/design-check/`: the design check (see "Design check"). `.github/workflows/design-check.yml` runs it on every PR and on `main`, and `vite.config.ts` runs it in every build. `.claude/settings.json` runs it when Claude is about to finish.
- `scripts/mountain/`: builds the mountain's model, textures and `manifest.json` (Blender, run by hand; see its README). Never edit the generated files.
- `supabase/migrations/`: SQL for schema changes from fix 9 on. No build runs it; apply it to Supabase separately.
- `supabase/functions/`: edge functions, deployed by hand (see its README): `send-reminders` sends the daily reminders, `app-handoff` signs in the iPhone home screen app once.
- `docs/`: `design.md` (design language), `design/` (pictures of the screens and characters), `fixes.md` (fix list and status).
- `vite.config.ts` writes `version.json` with a build id on every build; `appUpdate.ts` compares against it to reload installed apps.

## Design tokens

- Defined as CSS variables in `src/styles/theme.css` (`:root`: `--color-*`, `--text-*`, `--font-*`, `--radius-*`, `--shadow-soft`).
- `tailwind.config.js` replaces Tailwind's own colors, sizes, radii and shadows with them, so `text-gray-500` or `rounded-xl` do not exist. Text sizes are named by their pixels: `text-20`.
- A new token needs both: a variable in `theme.css` and a mapping in `tailwind.config.js`.
- No shadcn. Components are hand-written Tailwind using existing tokens. Do not install shadcn. When a value is missing, add it yourself as described in "When a design value is missing".

Design language: `docs/design.md` (screens and references in `docs/design/`). Every design change updates it in the same PR.

### Every change follows the design

For every new screen, feature or fix that touches what users see, without being asked:

1. Read `docs/design.md` first, and start from the existing screen that is most similar.
2. Build only from `src/components/ui`. Do not draw a button, field, icon or dialog in a screen.
3. If a value or a component is missing, add it yourself (the two sections below). Do not ask and do not wait.
4. If the request itself does not match the design, build the version that does, and say what you changed.
5. Run `npm run check:design`, and look at the screen at 320, 390 and 430 pixels wide.
6. When you finish, tell the person who asked (Shira or Arye), in simple Hebrew: that the design was checked, what you corrected to match it, and every new component, value or exception, with where to see it and a picture. Ask them to look whether it fits the design as a whole. This is not a request for approval: the work goes on.

### Design check

`npm run check:design` fails when a branch adds a color, font, text size, weight, line height, radius, spacing, shadow, border width, blur, icon stroke or motion time that `docs/design.md` does not allow, or draws by hand something that has a shared component. It runs:

- When Claude is about to finish (a hook in `.claude/settings.json`): problems send it back to fix them.
- On every PR, compared with `main`. A comment on the PR lists the new components, values and exceptions.
- On every release: the Cloudflare build of `main` stops on a value or a component that is not in the document, or on a control drawn by hand, and is not published. Fix the problem in a new PR. Other builds only warn.

How it works:

- The allowed values are read from the tables in `docs/design.md` that follow a `<!-- design-tokens: ... -->` line. To change the design, edit those tables and `theme.css`; never put values in the check itself.
- Tokens are followed to their final value, so using an existing token whose value is not in the document also fails.
- Violations that were there before the branch do not fail. Nothing is stored: the branch is compared with the commit it started from. `npm run check:design -- --all` lists everything left to fix.
- Do not weaken the check to make a PR pass.

### When a component is missing

Decide yourself, as with values. Follow `docs/design.md`, "כשחסר רכיב": prefer an addition to an existing component. Otherwise build it in `src/components/ui` with every state, export it from `index.ts`, and add its row to the "רכיבים שנוספו" table in the same PR. The check fails for a component without a row. The admin panel (`Admin*` files) may keep its own plain controls.

### When a design value is missing

Decide yourself. Do not ask Shira or the person you work with, and do not stop to wait for approval (Shira's decision, 27.12.2026).

1. Reuse the existing value whose role fits. The check prints the closest one, but choose by role, not only by number.
2. Only if none fits, derive a new value with the rules in `docs/design.md`, "כשחסר ערך".
3. Add one row for it to the "ערכים שנוספו" table there, in the same PR: kind, value, name and place, why an existing value was not enough, date. Write it in simple Hebrew, because Shira reads this list. The check accepts the value from then on.
4. A new color, text size or radius also becomes a token in `theme.css` and `tailwind.config.js`.
5. List the values and components you added in the PR description.

New values go only into that table, never into the other tables. Do not change or remove an existing value to solve one screen. The "עקרונות נעולים" table (no green, two fonts, one shadow, and so on) is not yours to change: the check rejects values and `design-exception: <reason>` comments that break it, and only a PR opened by Shira may edit it. If a request needs a locked principle broken, build the closest version that keeps it and say so in the PR.

## Run and check

```bash
npm ci
cp .env.example .env   # fill VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY
npm run dev            # local dev server
npm run typecheck      # tsc -b (the only type check; the build does not check types)
npm run check:design   # only design values from docs/design.md (compares with origin/main)
npm run test:design    # tests of the design check itself
npm run test:reminders # when reminders are sent and which text: hours, Shabbat, holidays, quiet days (needs Node 22.18+)
npm run test:texts     # every text users see can be edited in the admin panel
npm run build          # vite build -> dist/
npm run preview        # serve the built app
```

- No test suite or linter for the app. Before a PR: `npm run typecheck`, `npm run check:design` and `npm run build` must pass, then check the screen in `npm run dev`.
- The app is hosted on Cloudflare Workers (`lishmah-app`), which builds and publishes `main` on every merge, and builds a test version of every other branch. `wrangler.jsonc` tells it to serve `dist` as a single-page app. Cloudflare redirects `/index.html` to `/`, so `sw.js` stores the app page only under `/`. Netlify is no longer used; `netlify.toml` is left over.
- The app's address is written once, in `src/data/appAddress.ts`. `vite.config.ts` puts it in `index.html` (the picture and link shown when the app is shared). The address is `https://lishma.app`. The previous one, `https://lishmah-app.aryeoliven.workers.dev`, stays open and is not redirected: home screen apps, reminders and study without an account belong to the address where they were made.
- `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` and `VITE_PUSH_PUBLIC_KEY` (empty: no reminders in the app) are read at build time from `.env.production` (public values only, never a secret). A build variable with the same name in Cloudflare wins over the file. The Cloudflare address of a branch is `<branch>-lishmah-app.aryeoliven.workers.dev`, with `-` instead of `/`.

## Rules

- Fonts: Noto Serif Hebrew Black (`torah-text`) for biblical text only (verses, Onkelos), Secular One for everything else.
- Icons: the solid set in `src/components/ui/iconPaths.ts`. lucide is for the admin panel only.
- No green anywhere, except on the mountain of the path screen.
- Yellow (`today`, `Button variant="today"`) belongs to one button only: the one on the home screen that enters the study. Never use it for another button or screen; every other main button is blue.
- Copy lives only in `src/i18n/he.ts`; follow "Tone" below. Do not change copy without approval. A new text that users see also gets a row in `editableTexts.ts`, so Shira can edit it in the admin panel without asking (her rule, 31.12.2026); `npm run test:texts` fails on every PR without it. The live wording may differ from the code: admins' edits are in the `app_texts` table.
- Every change goes through a PR. Merge to `main` only with Shira's approval; Shira can merge and publish without Arye.
- Supabase schema or RLS changes only with explicit approval, documented in the PR.
- The privacy policy, terms and accessibility statement are `HE.legal` in `he.ts`. A change in what is stored about users, who sees it, or which outside services are used updates the privacy policy (and `HE.legal.updatedDate`) in the same PR. For every new feature, check all three documents: if it matters for any of them, add it there in the same PR and tell Shira what was added.
- Admins also edit these documents in the texts tab, and each edit moves `legal.updatedDate`. The edits are stored by position (`legal.docs.terms.sections.0.body.1`), so before changing `HE.legal` in code, read the `legal.*` rows in `app_texts`, move their wording into `he.ts`, and with Shira's approval delete those rows once the PR is live.
- Every new feature worth tracking is also measured: record its data and show its statistics in the admin panel (`get_admin_usage` and the `AdminPanel` feedback tab), in the same PR.
- Fix list: `docs/fixes.md`. After each fix, update its status there in the same PR.
- If a change affects anything described in this file (structure, commands, tables), update CLAUDE.md in the same PR.
- End every PR description with one line naming which docs were updated (CLAUDE.md / design.md / fixes.md), or "No docs update needed".

## Tone

Approved by Shira, 22.12.2026.

**לשמה מדברת כמו חברותא טובה: אישית, חמה ופשוטה, לכל אחת ואחד. קודם ברור, ורק אחר כך קורץ.**

- **פנייה:** ישירה ואישית, במילים שמתאימות לנשים ולגברים: ״יש לך״, ״בא לך״, ״סיימת״. בלי ציווי בזכר (״לחץ״, ״כתוב״) ובלי לוכסנים (״מאשר/ת״). מסמכים משפטיים הם יוצאי דופן.
- **כפתורים:** אומרים בדיוק מה יקרה בלחיצה. בלי חוכמות.
- **קריצה מהמקורות:** רק ברגעים של חוויה, כמו סיום, אוצר, חבורה או המתנה. אחת לכל היותר במסך, וכל ציטוט נבדק מול המקור.
- **שגיאות, התחברות והגדרות:** מה קרה ומה עושים עכשיו, בלי להאשים ובלי בדיחות.
- **בלי מילים של מחשבים:** לא ״מבצע פעולה״, ״ממשק״, ״מצב מקומי״ או ״נא להזין״.
- **קצר:** משפטים קצרים, בלי קו מפריד ארוך.
- **התראות:** יש להן כללים משלהן, ב״התראות״ למטה.
- **מילים קבועות:** חידון (לא בוחן), רעיון על הפרשה (לא פתק), מרגלית אחת (לא מרגליה), פרשות קודמות (לא ארכיון).

### התראות

לפי מה ששירה ביקשה ואישרה, 31.12.2026. חל על כל התראה חדשה וכל שינוי בהתראה. הנוסחים ב-`src/i18n/reminderTexts.ts`.

**התראה היא הודעה מחבר טוב, לא ממערכת. היא מעלה חיוך, ואז מזמינה לכמה דקות של לימוד.**

- **כותרת:** מילה או שתיים, עד 10 אותיות כולל רווחים וסימנים (`npm run test:reminders` בודק). באנדרואיד חדש רואים רק 8 עד 10. בלי פרטים שמשתנים, כמו שם הפרשה.
- **טקסט:** משפט עד שלושה קצרים, רצוי עד 60 אותיות. העיקר בהתחלה, כי גם הטקסט נחתך. ציטוט או בדיחה נמצאים כאן ולא בכותרת.
- **ביחד:** הכותרת מסקרנת והטקסט משלים אותה. הטקסט מובן גם כשהכותרת נחתכת.
- **עברית של אנשים:** יומיומית, קצת סלנג, כמו הודעה בוואטסאפ. לקרוא בקול. אם זה נשמע כמו פרסומת, תרגום או בדיחה של מחשב, לכתוב מחדש.
- **למי שלומדים:** חם ומעודד. למי שהפסיקו: מצפון של אמא פולנייה עם חיוך (״לא חשוב. סתם רצינו להגיד שאתמול חיכינו לך״), לפעמים עם פסוק. אף פעם לא איום, האשמה אמיתית או עלבון.
- **פסוקים ומאמרים:** עד אחד בהתראה, קצר ומוכר, מדויק מול המקור, והמשפט שאחריו מוריד אותו לקרקע. לא בכל התראה.
- **רק מה שנכון:** לא לכתוב מה שלא בטוח לגבי מי שמקבלים, כמו מספר ימים או מה החבורה עשתה. פרטים כאלה מגיעים מהנתונים, ב-`{סוגריים}`.
- **פנייה:** מתאימה לנשים ולגברים, כמו בכל האפליקציה. בלי יחס מיוחד לשישי ושבת בנוסח.
- **מגוון:** לכל מצב כמה נוסחים, והם מתחלפים. נוסח חדש אומר משהו אחר, לא אותו רעיון במילים אחרות.
- **לא להציק:** התראה אחת ביום לכל היותר. מי שלא מגיבים מקבלים פחות, ואחרי חודש מפסיקים. לא שולחים בשבת ובחג, ולא למי שכבר למדו היום.
- **נוסח חדש:** גם שורה ב-`editableTexts.ts`, והנתונים שלו מופיעים בכרטיס התזכורות באזור הניהול.

## Supabase

The database is managed in the Supabase dashboard. Only changes from fix 9 on are recorded in `supabase/migrations/`; the earlier schema is not in the repo.

Tables:
- `profiles`: display name, `avatar_url`, `is_admin`, `pearls_balance`.
- `aliyah_progress`: per user, `parasha_key` + `aliyah_num`, `completed`.
- `pearl_awards`: what each user already received pearls for (`source`, `ref`), so nothing is given twice. Not readable by clients. See "Pearls" below.
- `parasha_questions`: curated quiz questions per parasha.
- `parasha_chests`: Shabbat chest per user per `parasha_key`.
- `chavurot`, `chavura_members`: study groups and membership.
- `chavura_interactions`: shkoyach sent between members, no limit (`to_user_id`, `seen`). `chavura_chest_claims`: group chest.
- `shabbat_notes`, `shabbat_note_likes`, `shabbat_note_rewards`: Shabbat notes and their likes and rewards.
- `feedback`: in-app feedback (`user_id`, `screen`, `message`, `created_at`, `context`, and `liked` for the question after the first study; `learning_way` was asked until 31.12.2026, and its answers stay). `message` begins with its kind (הערה, בקשה or תלונה), with ״אחרי הלימוד הראשון״ for the one-time questions (`FirstStudyModal`; `src/utils/firstStudy.ts` decides when they open: after the second study, because the first is followed by the offer of reminders), or with ״למה כיבו התראות״ (`NotificationsWhy`). A trigger fills `context` with a snapshot of the author's usage. Users can only insert their own; only admins can read, in the `AdminPanel` feedback tab.
- `user_visits`: one row per user per day the app was opened (`visits`, `device`, `installed`). `user_origins`: how each user first arrived (`source`, `inviter_id`; `inferred` marks a guess). Neither is readable by clients: written by `log_visit`, read through `get_admin_usage`.
- `about_opens`: one row each time a user opens the About screen. Clients can only insert their own; read through `get_admin_about_usage`.
- `shop_views`: how often each user opened the shop, a prize or a filter, per day. Not readable by clients: written by `log_shop_view`, read through `get_admin_shop`.
- `invite_shares`: one row per invite a user opened in WhatsApp or copied (`target` group/app); clients can only insert their own. `invite_rewards`: one row per friend who joined through a link (`inviter_id`, `pearls`, `claimed_at`), written by `log_visit`, not readable by clients. Both are shown through `get_admin_usage`.
- `shop_notify`: users who asked for an email when the shop opens; each user can read, add and remove only their own row. Admins get the addresses through `get_shop_notify_emails`. The app sends no email itself.
- `app_notify`: users who do not want the browser's notifications and asked for an email when the app has its own. Written by `set_app_notify`; admins get the addresses through `get_app_notify_emails`. When a native app with its own notifications is built, remind Shira of this list and of the email.
- `reminder_settings` (hour, weekday or every day, time zone, on or off, last text), `push_subscriptions` (the phones that agreed), `reminder_events` (each step, for the statistics), `app_handoffs` (hashes of one-time sign-in codes): the daily reminders. None is readable by clients: only through the RPCs below and the edge functions. The texts of the notifications are in `src/i18n/reminderTexts.ts`, which `send-reminders` imports too; `choose.ts` there decides who gets which.
- `app_texts`: the admins' text edits (`key` is the path in `HE`, `value`). Everyone reads, also signed out; only admins write, in the `AdminPanel` texts tab. A text without a row uses the code.
- `onboarding_devices` (one row per phone that saw the onboarding: version, furthest screen, answers, and the account once there is one) and `onboarding_days` (visits and aliyot per day before signing up): the A/B test of the onboarding. Not readable by clients: written by `sync_onboarding`, read through `get_admin_onboarding`, shown in the feedback tab, "טסטים". Test addresses, admins and accounts from before are left out of the numbers.
- `account_deletions`: one row per deleted account, only the day and never whose. Not readable by clients: written by `delete_my_account`, read through `get_admin_deleted_accounts`.
- `app_settings`: single row `id = 1`, global settings (pearl amounts, and `onboarding_variant`: who gets which onboarding) edited from `AdminPanel`.

Pearls: only the database changes `profiles.pearls_balance`. Triggers on `aliyah_progress`, `parasha_chests` and `shabbat_note_rewards`, and the RPCs `claim_chavura_chest` and `claim_invite_rewards`, count them with the amounts in `app_settings`; a balance or an amount sent by the app is ignored. A new way to earn pearls goes through `grant_pearls` with a new `source`, never through an update from the app.
A new table: `revoke all ... from anon, authenticated` and grant back only what the app needs, per column for updates. A new `security definer` function: revoke execute from `public, anon, authenticated` and grant only to whoever calls it.

RPCs: `create_chavura`, `join_chavura_by_code`, `leave_chavura`, `claim_chavura_chest`, `get_chavura_weekly_dashboard`, `log_visit`, `claim_invite_rewards` (adds waiting invite pearls to the caller's balance), `get_admin_usage` and `get_admin_about_usage` (admins only), `log_shop_view`, `get_admin_shop`, `get_shop_notify_emails` (admins only), `get_my_reminder`, `save_reminder`, `stop_reminder`, `forget_push`, `log_reminder_event`, `set_app_notify`, `get_admin_reminders` and `get_app_notify_emails` (admins only), `sync_onboarding` (also signed out), `get_admin_onboarding` (admins only), `delete_my_account` (the caller's own account, never an admin's), `get_admin_deleted_accounts` (admins only). For the edge functions only: `get_reminder_candidates`, `claim_reminders`, `is_reminders_job`, `get_push_keys`, `save_push_keys`. Internal: `user_context`, `grant_pearls`, `google_first_name`.
Deleting an account: everything about a user must go with their `profiles` row, so a new table with a user id references it with `on delete cascade`. Whatever does not follow by itself (a name copied into another row, a file, a column whose cascade would delete what belongs to others) is handled in `delete_my_account`. `forgetDevice.ts` clears the phone.
Invite links carry `?join=<code>&by=<first 8 characters of the inviter's id>`, or `?by=` alone for an invite without a group; `src/utils/visitOrigin.ts` saves them before the app strips the address.
Storage bucket: `avatars` (WebP or JPEG up to 1 MB; opened by address; each user can list and delete only their own folder, `<user id>/`). Removing or replacing a photo deletes the old file.
