# Sharmila's Birthday Keepsake & Private Journal

A personalized birthday keepsake web app dedicated to Sharmila, styled in a single lavender and blush theme with `Bodoni Moda` and `Nunito Sans` typography (`next/font/google`). It includes a 20-photo local album, a dynamic Supabase-backed Memory Room, a sealed letter, an interactive candle-blowing surprise, a roaming companion mascot with a 5-outfit wardrobe, and a private PostgreSQL-backed journal.

See [DESIGN.md](DESIGN.md) for palette tokens, typography, and motion notes.

---

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Without a valid website session, protected pages redirect to `/unlock` and protected API routes return `401`.

### Verification

```bash
npx next typegen && npm run lint && npx tsc --noEmit && node --experimental-strip-types --test tests/*.test.mjs
```

---

## Routes Overview

| Route | Description | Protection |
|---|---|---|
| `/unlock` | Passcode lock screen (generic `<head>` metadata while locked) | Public |
| `/` | Home album displaying all 20 local photographs in natural-aspect masonry with lightbox (`hero.mp3`) | Site Session (`SITE_ACCESS_HASH`) |
| `/memories` | Dynamic Memory Room with search, newest/oldest sort, shuffle, lightbox, direct signed upload, and admin-gated edit/delete (`memories.mp3`) | Site Session (edit/delete also require Blog Admin Session) |
| `/letter` | Sealed birthday letter with direct-read view (`memories.mp3`) | Site Session |
| `/surprise` | Interactive cake with blowable candles, confetti, and wish card (`surprise.mp3`) | Site Session |
| `/blog` | Personal journal and stories feed with sorting (`blog.mp3`) | Site Session + Blog Reader PIN (`BLOG_PIN_HASH`) |
| `/blog/[slug]` | Individual story article view (`blog.mp3`) | Site Session + Blog Reader PIN (`BLOG_PIN_HASH`) |
| `/blog/write` | Admin-gated author writing desk with Markdown preview, draft/publish toggle, custom slug, edit, and delete (`blog.mp3`) | Site Session + Author Password (`BLOG_ADMIN_PASSWORD_HASH`) |
| `/blog/write/login` | Author writing desk sign-in portal | Site Session |

### Audio Tracks

Page music lives under `public/music/` and maps by route in `components/GardenAudioPlayer.tsx`:

- `/` → `hero.mp3`
- `/memories`, `/letter` → `memories.mp3`
- `/surprise` → `surprise.mp3`
- `/blog` → `blog.mp3`

---

## Database Setup (PostgreSQL & Prisma)

The journal (`BlogPost`) and Memory Room (`Memory`) use **Prisma ORM** with **PostgreSQL**.

1. Provision a PostgreSQL database (for example, Neon, Supabase, or local Docker Postgres).
2. Configure `DATABASE_URL` (and `DIRECT_URL` if your Prisma setup uses a direct connection alongside a pooled URL) in `.env` and Vercel Environment Variables.
3. Apply the schema once in an environment with `DATABASE_URL` configured (do not add `db push` to the Vercel build command):

```bash
npx prisma generate
npx prisma db push
```

`npm install` runs `prisma generate` via `postinstall`.

---

## Generating Hashes & Secrets

Generate the website access hash (`scrypt` salt + digest):

```bash
node scripts/generate-site-access-hash.mjs '<new private access code>'
```

Generate SHA-256 hashes for the journal reader PIN and author password:

```bash
# 4-digit reader PIN
node scripts/generate-pin-hash.mjs <your-4-digit-pin>

# Author password
node scripts/generate-pin-hash.mjs '<your-author-password>'
```

Generate independent random 32+ character secrets for session signing and cron auth:

```bash
openssl rand -hex 32
```

Do not commit passcodes, generated hashes, or secrets.

---

## Environment Variables

See `.env.example` for the full template.

| Variable | Required | Purpose |
|---|---|---|
| `SITE_ACCESS_HASH` | Yes | `32-hex-salt:128-hex-scrypt-hash` for unlocking the website |
| `SITE_SESSION_SECRET` | Yes | Random 32+ char secret for signing the 24-hour site session cookie |
| `DATABASE_URL` | For Memories & Journal | PostgreSQL connection string for Prisma |
| `DIRECT_URL` | Optional | Direct PostgreSQL connection string when using pooled `DATABASE_URL` |
| `CRON_SECRET` | Yes (production) | Random 32+ char secret required as `Authorization: Bearer <CRON_SECRET>` for the daily `/api/keepalive` Vercel Cron route |
| `SUPABASE_URL` | For Memories | Server-side Supabase project URL |
| `SUPABASE_ANON_KEY` | Optional | Server-side Supabase anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | For Memories | Server-only Supabase service-role key (never prefix with `NEXT_PUBLIC_`) |
| `SUPABASE_STORAGE_BUCKET` | For Memories | Storage bucket name (default `birthday-assets`) |
| `NEXT_PUBLIC_SUPABASE_URL` | For Memories | Public Supabase project URL (same project as `SUPABASE_URL`) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | For Memories | Public Supabase anon/publishable key for direct signed uploads |
| `NEXT_PUBLIC_SUPABASE_STORAGE_BUCKET` | For Memories | Public bucket name matching `SUPABASE_STORAGE_BUCKET` |
| `BLOG_PIN_HASH` | For Journal | SHA-256 hash of the 4-digit reader PIN |
| `BLOG_SESSION_SECRET` | For Journal | Random 32+ char secret for reader session signing |
| `BLOG_ADMIN_PASSWORD_HASH` | For Author Desk & Memory edit/delete | SHA-256 hash of the author password |
| `BLOG_ADMIN_SESSION_SECRET` | For Author Desk & Memory edit/delete | Random 32+ char secret for author session signing |
| `RESEND_API_KEY` | Optional | Resend API key for visitor email notifications |
| `NOTIFICATION_EMAIL` | Optional | Recipient email address for visitor notifications |
| `RESEND_FROM` | Optional | Verified sender email or `onboarding@resend.dev` |

---

## Dynamic Memories Gallery

The Memory Room (`/memories`) reads records from PostgreSQL and supports search, newest/oldest sorting, shuffle, keyboard-accessible lightbox viewing, direct browser image uploads, and author-gated editing and deletion.

### Upload flow

The legacy `/api/memories/upload` endpoint has been removed. Uploads now use a two-step direct flow that avoids serverless request-body size limits:

1. `POST /api/memories/upload-url` verifies the website session, rate-limits requests, validates image MIME type (`image/jpeg`, `image/png`, `image/webp`, `image/gif`) and size (up to 15 MB), and returns a short-lived signed Supabase Storage upload token.
2. The browser uploads directly to Supabase Storage, then calls `POST /api/memories` to verify the uploaded object's metadata in Storage and save the `Memory` row idempotently.

Editing (`PATCH /api/memories/[id]`) and deleting (`DELETE /api/memories/[id]`) require both a valid website session and a valid author (`BLOG_ADMIN_SESSION_COOKIE`) session.

### One-time Supabase Storage setup

1. Create a **public** bucket named `birthday-assets` (or configure another name consistently in both `SUPABASE_STORAGE_BUCKET` and `NEXT_PUBLIC_SUPABASE_STORAGE_BUCKET`).
2. Set the bucket maximum file size to **15 MB or less** and allow only `image/jpeg`, `image/png`, `image/webp`, and `image/gif`.
3. Note that files in a public bucket remain accessible to anyone who knows their direct URL; the website session protects the APIs, not independently public storage URLs.

---

## Security Controls

- **Fail-closed website lock:** `proxy.ts` enforces `SITE_SESSION_COOKIE` on `/`, `/letter/:path*`, `/memories/:path*`, `/surprise/:path*`, `/blog/:path*`, `/api/memories/:path*`, `/api/blog/:path*`, and `/api/notify-visit`, setting `Cache-Control: private, no-store`. The site session expires after 24 hours, and the navigation Lock button clears sessions.
- **Unauthenticated metadata privacy:** `app/layout.tsx` uses `generateMetadata()` to return a generic title (`Private Keepsake`) and description (`Enter the passcode to open.`) with `robots: { index: false, follow: false }` when locked.
- **Security headers:** `next.config.ts` sets `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`, and `Strict-Transport-Security: max-age=31536000; includeSubDomains` in production.
- **Origin checks (`sameOrigin`):** `lib/requestSecurity.ts` enforces origin/host matching on `/api/site-auth` (`POST`/`DELETE`), `/api/blog/auth` (`POST`/`DELETE`), `/api/blog/auth/admin` (`POST`/`DELETE`), `/api/memories/[id]` (`PATCH`/`DELETE`), and `/api/notify-visit` (`POST`), with matching inline origin checks on `/api/memories` (`POST`) and `/api/memories/upload-url` (`POST`).
- **Remaining security considerations:** Static assets under `public/` and public Supabase object URLs are not gated by session auth. For strict photo privacy, migrate personal assets to a private bucket with signed read URLs and review repository history. Rate limiting is process-local; add a distributed limiter or Vercel Firewall rules for production abuse protection.

---

## Companion Wardrobe

Choose **Classic, Lavender, Cherry, Marigold, or Velvet** from the companion's own action menu. Selection persists in a first-party cookie (`keepsake_mascot`).

- **Classic** remains the default and uses the original sprite sheets.
- **Lavender, Cherry, Marigold, and Velvet** use 12-frame action sprite sheets in `public/pet/outfits/actions/*.webp` (legacy static cutouts were removed).
- The companion stays visible on `/letter`; autonomous roaming pauses while reading, and you can still drag or interact with it directly.

---

## Deploying to Vercel

1. Push the repository to GitHub / GitLab and import it into **Vercel**.
2. Set the required Environment Variables listed above for both **Preview** and **Production** before verifying.
3. Ensure `DATABASE_URL` (and `DIRECT_URL`, if used) points to your database and run `npx prisma db push` once beforehand.
4. Set `CRON_SECRET` so the daily `/api/keepalive` Vercel Cron job succeeds in production.
5. Deploy with the standard `npm run build` command. Vercel Analytics and Speed Insights run after unlock.
