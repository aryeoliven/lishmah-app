# Edge functions

No build deploys them. Deploy each change to Supabase separately, with "verify JWT" off for both: each one checks its caller itself.

- `send-reminders`: sends the daily study reminders. `schedule.ts` decides when, without a network, and `npm run test:reminders` tests it. `zones.ts` is generated from the IANA time zone database.
- `app-handoff`: signs in the home screen app of an iPhone, once.

## Setting up the reminders

1. Apply `20261230100000_reminders.sql`.
2. Make a key pair, once: `npx web-push generate-vapid-keys`.
3. Set the function secrets `PUSH_PUBLIC_KEY`, `PUSH_PRIVATE_KEY` and `PUSH_CONTACT` (`mailto:` with the app's mailbox). The private key is never written in the repo.
4. Put the public key in `.env.production` as `VITE_PUSH_PUBLIC_KEY`. While it is empty, the app shows nothing about reminders.
5. Deploy both functions, and then apply `20261230100100_reminders_job.sql`.

Changing the key pair disconnects every phone: each one connects again only when the app is opened on it.
