# iConnect Events

A networking platform for events. Organizers create an event and get a beautiful invite page, a printable QR poster and a live dashboard. Guests scan the QR (or open the link), join with one reusable profile, see who else is in the room, get matched with the people they should meet, chat, and set up in-person meetups.

Built with Next.js 16 (App Router, Server Actions), Prisma + SQLite, Tailwind CSS v4, Motion, Lucide icons.

## Vercel deployment

Production uses Neon PostgreSQL and Vercel Blob. Local development continues to use SQLite and the `uploads/` directory. The `vercel-build` script generates a PostgreSQL version of the shared Prisma schema before building; do not commit the generated `prisma/schema.production.prisma`.

Connect a Neon database and a public Blob store to the Vercel project, then set `NEXT_PUBLIC_APP_URL` to the production URL. Vercel supplies `DATABASE_URL` and `BLOB_READ_WRITE_TOKEN` through these integrations. Initialize a new production database once:

```bash
vercel env pull .env.production.local --environment=production
node scripts/prepare-vercel.mjs
node --env-file=.env.production.local node_modules/prisma/build/index.js db push --schema prisma/schema.production.prisma
# Optional, only for a new demo database: this REPLACES all existing data.
node --env-file=.env.production.local --import tsx prisma/seed.ts
vercel --prod
```

When the server starts, `src/instrumentation.ts` checks the PostgreSQL schema and adds any missing tables, columns, indexes and foreign keys (`src/lib/ensure-schema.ts`), using the same `DATABASE_URL` the app uses. It never drops or changes anything: apply destructive changes by hand after review. The statements are generated from the Prisma schema by `scripts/schema-sql.mjs`, which the Vercel build runs; after changing models locally, run `node scripts/prepare-vercel.mjs` to regenerate `src/lib/schema-sql.generated.ts`, then `npx prisma generate` to switch back to SQLite. Set `SKIP_SCHEMA_ENSURE=1` to turn the check off. To return to local SQLite development, run `npx prisma generate`. Keep production credentials in the ignored `.env.production.local`; never commit databases or environment files.

The published demo includes the sample accounts below. Configure Resend and `EMAIL_FROM` to enable new email registrations and password resets in production. Development codes are never returned in production. Google sign-in requires its own credentials and production callback URL.

## Run it

```bash
npm install
npx prisma db push      # creates prisma/dev.db
npm run db:seed         # 32 people, 15 Ethiopian events, chats, meetups
npm run build && npm start
# or: npm run dev
```

Open http://localhost:3000.

**Demo login:** `demo@iconnect.events` / `iconnect2026` (the host of several events). Every seeded account uses the same password, e.g. `meron@example.com`, `hanna@example.com`, `kaleb@example.com`.

> If `npm run dev` prints "System limit for number of file watchers reached", raise the inotify limit (`sudo sysctl fs.inotify.max_user_watches=524288`) or use `npm run build && npm start`.

## Configuration (`.env`)

Copy `.env.example` to `.env`. Everything below is optional in development: with no email provider, verification and reset codes print to the server console and are shown in the UI; with no OAuth keys, the social buttons show a friendly "not configured" message.

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | SQLite file (default `file:./dev.db`). Swap for Postgres by changing the Prisma datasource. |
| `NEXT_PUBLIC_APP_URL` | Public base URL. Used in invite links, QR codes, emails and OAuth redirect URIs. **Set this to your real domain before creating OAuth apps.** |
| `RESEND_API_KEY`, `EMAIL_FROM` | Transactional email via Resend (verification codes, password resets). |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Google sign-in. |
| `ANTHROPIC_API_KEY` | Optional. Polishes the top suggested openers with Claude. |
| `BLOB_READ_WRITE_TOKEN` | Vercel Blob image uploads; supplied by the connected store. Without it, local development saves files in `uploads/`. |

### Telegram companion bot

The bot links from **Settings → Telegram** using a single-use code. Linked attendees can use `/events` to see upcoming events, `/stop` to pause reminders, and `/unlink` to disconnect. The daily 09:00 East Africa Time job sends one match reminder about a day before an event and one room-board follow-up about a day after. Reminders are opt-in and de-duplicated per attendee and event.

1. In Telegram, open [@BotFather](https://t.me/BotFather), run `/newbot`, and save the bot token and username.
2. Add `TELEGRAM_BOT_TOKEN`, `TELEGRAM_WEBHOOK_SECRET`, and `CRON_SECRET` to the Vercel project. Use long random values for both secrets; don't commit them. The bot username defaults to `iConnectEventbot`; set `TELEGRAM_BOT_USERNAME` only if it changes.
3. Set `NEXT_PUBLIC_APP_URL` to the production site, redeploy, then pull the production variables locally and register the webhook and command menu:

   ```bash
   vercel env pull .env.production.local --environment=production
   node --env-file=.env.production.local scripts/configure-telegram.mjs
   ```

4. Attendees connect from `/me/settings`. They must start the bot once to receive messages. `/stop` pauses reminders; `/unlink` removes the connection.

The webhook only accepts Telegram's signed secret header and private chats. It never reads or forwards iConnect private messages. Reminder text includes event details and match reasons already visible to joined attendees.

### Getting the keys

**Resend (email)**
1. Create an account at https://resend.com and add your domain under *Domains*. Add the DNS records it shows (SPF, DKIM) and wait for "Verified".
2. *API Keys → Create API Key* (permission: Sending access). Put it in `RESEND_API_KEY`.
3. Set `EMAIL_FROM` to an address on that domain, e.g. `iConnect Events <hello@yourdomain.com>`.
   Before the domain is verified you can use `onboarding@resend.dev`, which only delivers to the email you signed up with.

**Google sign-in**
1. https://console.cloud.google.com → create a project → *APIs & Services → OAuth consent screen*: External, app name "iConnect Events", add your support email, save.
2. *APIs & Services → Credentials → Create credentials → OAuth client ID → Web application*.
3. Authorized JavaScript origins: `https://yourdomain.com` (and `http://localhost:3000` for dev).
   Authorized redirect URIs: `https://yourdomain.com/api/auth/google/callback` (and `http://localhost:3000/api/auth/google/callback`).
4. Copy the Client ID and Client secret into `.env`.
   While the consent screen is in "Testing", add your own Google accounts under *Test users*, or publish the app.

Restart the server after editing `.env`.

### Accounts and passwords
- Email sign-up sends a 6-digit verification code. Unverified accounts are asked to verify on next login.
- *Forgot password* on the login page emails a reset code; resetting logs out other devices.
- Signed-in users change their password under *Settings*. People who joined with Google can set a password there to also log in with email.
- An email address is one account: signing in with Google on an existing email links the provider to it.

## What's inside

**For guests**
- Sign up with Google or email + 6-digit verification code. Password reset by email code. One profile (photo, headline, roles, skills, interests, what you're looking for, status: Hiring / Open to work / Raising / Investing / Networking) reused at every event.
- Invite page with cover, agenda, location, organizer, Add to calendar (Google / .ics), share, capacity bar, rich Open Graph preview card.
- Join in one step ("What brings you here?"). The full guest list, chat and matching are only visible after joining. Non-guests see a teaser (24 going · 5 hiring · 2 investing).
- Guest list with search and filters (here now, hiring, open to work, founders, engineers…).
- **For you**: ranked people to meet with plain-language reasons and a suggested opener you can send in one tap.
- Direct messages (polling every 3s), meetup requests with a time and a spot in the venue, accept / decline, all mirrored into chat.
- Personal event pass with QR for check-in, printable.
- **Circles** (when the host turns them on): a small group of 4–6 matched guests with a meeting place, a group chat, and a goal of everyone meeting everyone. Completing it earns the Full Circle badge.
- **Rounds and room challenges**: when the host starts a new round, guests' pages switch to their new circle by themselves, with a countdown, and earlier circles' chats stay open. Guests earn points for every person they meet and for challenges the app checks on its own (check in, say hello to your circle, meet everyone in it, meet someone outside it, meet someone who offers what you're seeking, offer help on a question, give kudos), and see their place in the room.
- People page: everyone you've shared an event with, plus saved people with private notes.
- **Groups** (`/groups`): every circle you've sat in keeps going after the event, with its people and chat. Unread messages show on the Groups tab; a group you're done with can be hidden and brought back.
- **Levels and streaks**: XP for going to events, checking in, meetings, Full Circles, kudos and helping, across seven levels from Newcomer to Legend. Going to an event every month builds a streak (the On a Roll badge at 3 months). Shown on Home and on profiles.
- Quick status switcher on Home; live-event banner; dark mode.

**For organizers**
- Create / edit events with a curated cover library (Ethiopian scenes) or your own upload; listed or unlisted.
- Printable A4 QR poster (ink on cream, hairline frame) + a sheet of fold-over table tents; QR PNG download.
- Dashboard: going / checked-in / messages / meetups, joins per day, who's in the room, roles, goals, industries, top interests, recent joins, invite link.
- Guest management: check-in toggle, scan any guest's pass with a phone camera, remove guest, CSV export.
- **Best introductions**: strongest pairs across the whole room, scored both ways, with a one-tap host intro sent to both people.
- **Circles console** (per-event switch): one click groups guests into circles of 4, 5 or 6. Drag people between circles or use "Move to…", lock people in place, name each circle's meeting place, remake the circles (locked people stay), and see each circle's fit, pairs met and a flag for circles where nobody has met yet. Guests who join later are seated automatically.
- **Rounds, challenges and the room screen**: start round 2, 3… with a timer (everyone moves to people they haven't sat with yet), switch individual challenges on or off, watch circle and guest standings, put the live leaderboard on a projector (`/e/<slug>/screen`, refreshes every 10 s) and print a table card per circle with its people, a conversation starter and a QR code (`/e/<slug>/cards`).
- **Returning guests**: the event overview shows how many guests came to your earlier events (back for a 2nd, regulars at 3+), how many are new to you or new to iConnect, and your top regulars; the guest list tags each returning guest with "3rd event" and so on.
- Announcements (pinned or not) shown to all guests; agenda with a live "Now" marker.
- Printable name badges, 90 × 55 mm, 10 per A4 sheet. Each badge carries the guest's check-in QR, so scanning a badge checks them in.
- Personal ticket-style pass for every guest (screen and print).

## Matching

`src/lib/matching.ts` is deterministic and explainable. For a pair it scores:

- what you're looking for vs. their roles / status (and the reverse — mutual fit gets a bonus)
- complementary status: Hiring ↔ Open to work, Raising ↔ Investing
- complementary event goals (hire ↔ find a job, invest ↔ raise…)
- shared interests, skills, industry
- TF-IDF cosine similarity over profile text

Each component contributes a human-readable reason, so the UI can explain "why you two should talk". The same inputs always give the same ranking. `src/lib/ai.ts` optionally rewrites the opener with Claude when an API key is present.

Circles (`src/lib/circle-groups.ts`) use the same two-way pair scores: people are placed greedily into balanced circles, then pairs are swapped between circles while that raises the total fit. Colleagues from the same company are kept apart. From round 2 on, people who already sat together, or already met, are kept apart where possible. Scores (`src/lib/challenges.ts`): 10 points per confirmed meeting plus each challenge's points; a circle scores the average of its people, +25 when everyone in it has met everyone.

Levels (`src/lib/levels.ts`): XP is 40 per event attended, 50 per event hosted, 10 per check-in and per confirmed meeting, 25 per Full Circle, 20 per high five, 15 per goal reached, 5 per kudos received or question helped, 2 per kudos given. Streaks count calendar months (Addis Ababa time) in a row with at least one event attended; the current streak isn't broken until a whole month passes without one.

## Project layout

```
prisma/schema.prisma      data model (User, Event, Attendance, Message, MeetupRequest, Announcement, AgendaItem, Connection)
prisma/seed.ts            demo data
src/app                   routes (App Router)
  e/[slug]                invite page, join, guests, matches, pass, poster, calendar.ics, opengraph-image
  dashboard/[slug]        organizer: overview, guests (+csv), intros, announcements, agenda, badges
  checkin/[code]          what the organizer lands on after scanning a pass
  messages, meetups, connections, home, explore, me, events/new, events/[slug]/edit
  api/auth/google         Google OAuth (no NextAuth)
src/actions               server actions (auth, profile, events, social)
src/lib                   db, auth/sessions, email, matching, ai, qr, upload, utils, constants
src/components            UI primitives and feature components
public/images             demo covers and avatars
uploads/                  user uploads (served via /uploads/[name])
```
