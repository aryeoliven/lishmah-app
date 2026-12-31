# Edge functions

No build deploys them. Deploy each change to Supabase separately, with "verify JWT" off for both: each one checks its caller itself.

- `send-reminders`: sends the daily study reminders. `schedule.ts` decides when and `choose.ts` whether and which text, without a network, and `npm run test:reminders` tests them. The texts come from `src/i18n/reminderTexts.ts`, so a change there is also deployed. `zones.ts` is generated from the IANA time zone database.
- `app-handoff`: signs in the home screen app of an iPhone, once.

## Setting up the reminders

1. Apply `20261230100000_reminders.sql`.
2. Deploy both functions, and then apply `20261230100100_reminders_job.sql`.
3. The first run of the job makes the pair of keys that signs the notifications, and keeps it in the database's vault. Nobody needs to see the private key. Read the public one: `select public.get_push_keys() ->> 'publicKey'`.
4. Put the public key in `.env.production` as `VITE_PUSH_PUBLIC_KEY`. While it is empty, the app shows nothing about reminders.

Later changes: apply `20261231100000_reminder_settings.sql`, and only then deploy `send-reminders` again. `20261231110000_reminder_statistics.sql` can be applied at any time.

Changing the key pair disconnects every phone: each one connects again only when the app is opened on it.
