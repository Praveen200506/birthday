# Birthday Keepsake Refinement Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `subagent-driven-development` (recommended) or `executing-plans` to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fix all verified functional, security, privacy, UI/accessibility, and dead-code issues in the Sharmila birthday keepsake app, then verify every route and flow (including live Postgres/Supabase once local `.env` is loaded).

**Architecture:** Keep the existing Next.js 16 App Router + Tailwind v4 + Prisma + Supabase Storage architecture intact and apply minimal, targeted fixes grouped by domain: (1) runtime interaction bugs, (2) media & upload script fixes, (3) auth/CSRF/security hardening, (4) journal & memory room parity, (5) UI/a11y polish, and (6) dead code/docs/CI cleanup. Avoid speculative abstractions; add small pure helpers only where shared logic or unit tests require them.

**Tech Stack:** Next.js 16.1.5, React 19.2.3, TypeScript 5, Tailwind CSS 4, Prisma 6.19.3 (PostgreSQL), Supabase Storage (`@supabase/supabase-js`), Node 24 (`node --experimental-strip-types --test`), ESLint 9.

## Global Constraints

- Never commit `.env` or real secrets (`.gitignore` already ignores `.env*` except `!.env.example`).
- Keep zero runtime errors in `npm run lint`, `npx tsc --noEmit`, `node --experimental-strip-types --test tests/*.test.mjs`, and `npm run build`.
- Preserve WCAG AA `>= 4.5:1` contrast (`tests/keepsakePalette.test.mjs`) and `>= 44×44 px` touch targets on interactive mobile controls.
- Maintain `prefers-reduced-motion` support across mascot, cake, confetti, and CSS animations.
- Do not run destructive git history rewrites or delete personal assets without explicit user confirmation.

## Confirmed Decisions

1. **Letter & tone (`data/birthdayConfig.ts`, `components/FinalScene.tsx`):** Change `"from your former friend"` → `"from your best friend"` and `"from ur frnd ✨"` → `"from your best friend ✨"` with no other changes to the letter body. **Do NOT change `FinalScene` wording** (`"Some people become memories. You became my favorite story."` stays verbatim).
2. **Photo curation (`public/heroPagePhotos/`):** Keep all 20 photos including both video-call screenshots.
3. **Visitor email alerts (`components/VisitorTracker.tsx`, `app/api/notify-visit/route.ts`):** **Keep** visitor notifications; improve server-side handling cleanly (`sameOrigin`, `getClientIp`, safely `decodeURIComponent` Vercel city header, prevent spam on missing origin) without changing UX.
4. **Memory Room & Writing Desk scope:** Keep full DB-backed Memory Room (with admin-gated edit/delete + sort) and full Blog CMS / Writing Desk (admin gate, drafts, custom slug).
5. **Mascot on `/letter`:** Keep Nandhuuuu visible on `/letter` (update `README.md` to match).
6. **Dead code deletion:** Delete unused `getOutfitPose` (+ its test block), `hasSecureMemoryAdminConfiguration`, and unused static cutouts `public/pet/outfits/{cherry,marigold,lavender,velvet}.webp` (keep `actions/*.webp`).
7. **Branching:** Never commit to `main` or `feat/lavender-keepsake-redesign`; each task uses its own branch (`fix/task-N-...`) and merges into preview branch `feat/keepsake-review-fixes`.

---

## File Map

- Create: `lib/requestSecurity.ts` — shared `sameOrigin`, `getClientIp`, and `getSafeRedirectPath`.
- Create: `lib/mascotLayout.ts` — pure `getInitialPetPosition` helper used by `RoamingMascot`.
- Create: `lib/markdownUrl.ts` — pure `isSafeMarkdownHref` helper used by `MarkdownRenderer`.
- Create: `tests/requestSecurity.test.mjs` — tests for `sameOrigin`, `getClientIp`, `getSafeRedirectPath`.
- Create: `tests/mascotLayout.test.mjs` — tests for `getInitialPetPosition`.
- Create: `tests/markdownUrl.test.mjs` — tests for `isSafeMarkdownHref`.
- Create (if keeping full Memory CRUD): `app/api/memories/[id]/route.ts` — `PATCH` / `DELETE` endpoints.
- Modify: `components/RoamingMascot.tsx`, `components/GardenCake.tsx`, `components/GardenAudioPlayer.tsx`, `components/BirthdayHome.tsx`, `components/FinalScene.tsx`, `components/GardenLetter.tsx`, `components/GardenLockScreen.tsx`, `components/GardenMemoryGallery.tsx`, `components/blog/BlogAuthWrapper.tsx`, `components/blog/GardenBlogFeed.tsx`, `components/blog/MarkdownRenderer.tsx`.
- Modify: `app/api/site-auth/route.ts`, `app/api/blog/auth/route.ts`, `app/api/blog/auth/admin/route.ts`, `app/api/notify-visit/route.ts`, `app/api/memories/route.ts`, `app/api/memories/upload-url/route.ts`.
- Modify: `app/blog/page.tsx`, `app/blog/[slug]/page.tsx`, `app/blog/write/page.tsx`, `app/blog/write/login/page.tsx`, `app/memories/page.tsx`, `app/letter/page.tsx`, `app/surprise/page.tsx`.
- Modify: `proxy.ts`, `next.config.ts`, `app/experience.css`, `scripts/upload-assets-to-supabase.mjs`, `scripts/generate-pin-hash.mjs`, `.github/workflows/apply-prisma-schema.yml`, `README.md`, `DESIGN.md`.
- Delete: `app/api/memories/upload/route.ts` (unused legacy multipart route).
- Rename: `public/music/blog.mpeg` → `public/music/blog.mp3`.
- Delete (after user confirmation): unused `getOutfitPose` in `lib/mascotWardrobe.ts`, unused `hasSecureMemoryAdminConfiguration` in `lib/memoryStorage.ts`, unused `public/pet/outfits/{cherry,marigold,lavender,velvet}.webp`.

---

### Task 1: Fix Mascot `(0, 0)` Spawn, Menu Overlap, Stale Copy, and Timer Leak

**Files:**
- Create: `lib/mascotLayout.ts`
- Test: `tests/mascotLayout.test.mjs`
- Modify: `components/RoamingMascot.tsx`
- Modify: `app/experience.css` (ensure `.mascot-dock__actions` tap target `>= 44px` on touch or add accessible hit padding)

**Interfaces:**
- Produces: `getInitialPetPosition(viewportWidth: number, viewportHeight: number, petWidth: number, petHeight: number, navBottom: number, edgeGap?: number): { x: number; y: number }`

- [ ] **Step 1: Write the failing test `tests/mascotLayout.test.mjs`**

```js
import assert from "node:assert/strict";
import test from "node:test";
import { getInitialPetPosition } from "../lib/mascotLayout.ts";

test("places mascot in bottom-right corner safely below sticky nav", () => {
  const pos = getInitialPetPosition(1440, 900, 112, 160, 70);
  assert.equal(pos.x, 1308);
  assert.equal(pos.y, 718);
});

test("clamps mascot inside narrow mobile viewport below nav", () => {
  const pos = getInitialPetPosition(390, 844, 96, 140, 112);
  assert.ok(pos.x >= 10 && pos.x <= 390 - 96 - 10);
  assert.ok(pos.y >= 122 && pos.y <= 844 - 140 - 10);
});

test("never places mascot above nav even on very short viewports", () => {
  const pos = getInitialPetPosition(320, 220, 96, 140, 100);
  assert.equal(pos.x, 204);
  assert.equal(pos.y, 70);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --experimental-strip-types --test tests/mascotLayout.test.mjs`
Expected: FAIL (`Cannot find module '../lib/mascotLayout.ts'`).

- [ ] **Step 3: Create `lib/mascotLayout.ts`**

```ts
export function getInitialPetPosition(
  viewportWidth: number,
  viewportHeight: number,
  petWidth: number,
  petHeight: number,
  navBottom: number,
  edgeGap = 10,
): { x: number; y: number } {
  const maxX = Math.max(edgeGap, viewportWidth - petWidth - edgeGap);
  const maxY = Math.max(edgeGap, viewportHeight - petHeight - edgeGap);
  const minY = Math.min(maxY, Math.max(0, navBottom) + edgeGap);
  return {
    x: Math.min(Math.max(viewportWidth - petWidth - 20, edgeGap), maxX),
    y: Math.min(Math.max(viewportHeight - petHeight - 22, minY), maxY),
  };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `node --experimental-strip-types --test tests/mascotLayout.test.mjs`
Expected: PASS (3/3).

- [ ] **Step 5: Update `components/RoamingMascot.tsx`**

1. Import `getInitialPetPosition` from `@/lib/mascotLayout`.
2. Add `const burstTimerRef = useRef<number | null>(null);` and inside `triggerCelebrate()` clear `burstTimerRef.current` before scheduling `setCelebratingBurst(false)`, clearing both timers in the unmount cleanup.
3. On mount (before `setReady(true)`), compute `initial` via `getInitialPetPosition(window.innerWidth, window.innerHeight, PET_WIDTH, PET_HEIGHT, document.querySelector(".site-nav")?.getBoundingClientRect().bottom ?? 0, EDGE_GAP)` and store it in `initialPositionRef` (or state `initialStyle`) so the `<div ref={petRef}>` renders **directly** at `translate3d(${initial.x}px, ${initial.y}px, 0)` on its very first frame instead of `translate3d(0, 0, 0)`. Also call `renderPosition()` in a `useLayoutEffect([ready, renderPosition])`.
4. Inside `togglePetMenu()`, call `setMessageText(null)` when opening the menu so the actions menu never overlaps the note bubble.
5. Replace hardcoded `"Scroll down to explore all 36 album frames, or visit your letter and wish cake."` with `"Scroll down to explore the album, or visit your letter and wish cake."`.
6. Apply Decision #5: keep mascot visible on `/letter` (do NOT hide it; update `README.md` in Task 9 to match).

- [ ] **Step 6: Verify & commit**

Run: `npm run lint && npx tsc --noEmit && node --experimental-strip-types --test tests/mascotLayout.test.mjs`
Commit: `git commit -m "fix(mascot): spawn below nav at bottom-right, avoid menu overlap, clean timer"`

---

### Task 2: Fix `GardenCake` Stale Closure & Mobile Candle Touch Targets

**Files:**
- Modify: `components/GardenCake.tsx:10-49`
- Modify: `app/experience.css` (`.wish-cake__candle` tap area)

- [ ] **Step 1: Replace stale `candles` closure in `components/GardenCake.tsx`**

Maintain a ref synced with state so rapid same-tick clicks always read the latest candle state while keeping React state updates pure (safe under StrictMode):

```tsx
const [candles, setCandles] = useState([true, true, true, true, true]);
const [puffed, setPuffed] = useState<boolean[]>([false, false, false, false, false]);
const candlesRef = useRef(candles);
const remaining = candles.filter(Boolean).length;
const timer = useRef<number | null>(null);

useEffect(() => () => {
  if (timer.current !== null) window.clearTimeout(timer.current);
}, []);

const blowOut = (index: number) => {
  if (!candlesRef.current[index]) return;
  const next = candlesRef.current.map((lit, candleIndex) => (candleIndex === index ? false : lit));
  candlesRef.current = next;
  setCandles(next);
  setPuffed((prev) => prev.map((wasPuffed, candleIndex) => (candleIndex === index ? true : wasPuffed)));
  const count = next.filter(Boolean).length;
  onRemainingChange?.(count);
  if (count === 0 && timer.current === null) {
    timer.current = window.setTimeout(onAllCandlesOut, 750);
  }
};
```

- [ ] **Step 2: Widen candle hit area in `app/experience.css`**

Update `.wish-cake__candle` from `width: 28px;` to `width: 44px; min-width: 44px;` (keeping `.wish-cake__wax` at `width: 16px;`), adjust `.wish-cake__flame` to `left: 15px;` (centered over `44px`: `(44 - 14) / 2 = 15px`), tighten `.wish-cake__candles` gap to `clamp(4px, 1.4vw, 18px)`, and add `padding-bottom: 48px;` on `.wish-cake` + `bottom: 10px;` on `.wish-cake__count` so `"5 flames glowing"` never touches the bottom viewport edge on mobile.

- [ ] **Step 3: Verify rapid taps in headless Chromium**

Start local server and verify clicking candles `[0, 1, 2]` in the same JS tick updates status to `3 / 5`, clicking remaining 2 updates to `5 / 5`, and mobile candle button width is `>= 44px`.

- [ ] **Step 4: Lint, typecheck & commit**

Run: `npm run lint && npx tsc --noEmit`
Commit: `git commit -m "fix(surprise): prevent dropped rapid candle taps and widen mobile hit targets"`

---

### Task 3: Stop Eager Audio Downloads & Fix `blog.mpeg` MIME Type

**Files:**
- Rename: `public/music/blog.mpeg` → `public/music/blog.mp3`
- Modify: `components/GardenAudioPlayer.tsx:8-37`
- Modify: `scripts/upload-assets-to-supabase.mjs`

- [ ] **Step 1: Rename `public/music/blog.mpeg` to `public/music/blog.mp3`**

Run: `git mv public/music/blog.mpeg public/music/blog.mp3`

- [ ] **Step 2: Update `components/GardenAudioPlayer.tsx`**

Change `music/blog.mpeg` → `music/blog.mp3` and only call `audio.load()` when `enabled` is true:

```tsx
const songs = {
  home: { src: getAssetUrl("music/hero.mp3"), label: "Birthday theme" },
  memories: { src: getAssetUrl("music/memories.mp3"), label: "Memory room" },
  letter: { src: getAssetUrl("music/memories.mp3"), label: "The letter" },
  surprise: { src: getAssetUrl("music/surprise.mp3"), label: "Birthday wish" },
  blog: { src: getAssetUrl("music/blog.mp3"), label: "The journal" },
} as const;
```

```tsx
useEffect(() => {
  const audio = audioRef.current;
  if (!audio || !enabled) return;
  audio.load();
  void audio.play().catch(() => setPlaying(false));
}, [song.src, enabled]);
```

- [ ] **Step 3: Fix `scripts/upload-assets-to-supabase.mjs` to be valid plain ESM JavaScript**

Remove all TypeScript annotations (`as const`, `: string[]`, `: string`, `as Record<string, string>`, `as unknown as Blob`) and add `mpeg: "audio/mpeg"` to the MIME map. Verify syntax with `node --check scripts/upload-assets-to-supabase.mjs`.

- [ ] **Step 4: Verify & commit**

Run: `node --check scripts/upload-assets-to-supabase.mjs && npm run lint && npx tsc --noEmit`
Verify in headless Chromium that navigating `/`, `/surprise`, `/blog` triggers **0** audio network requests until Play is clicked.
*(Note: after merging, also upload `music/blog.mp3` to your Supabase bucket if `NEXT_PUBLIC_SUPABASE_URL` is configured.)*
Commit: `git commit -m "fix(audio): defer audio loading until play and serve blog track as mp3"`

---

### Task 4: Fix Lightbox Separator, `FinalScene` Accessibility, Letter Gesture, and Modal Scrollbar

**Files:**
- Modify: `components/BirthdayHome.tsx:218-224`
- Modify: `components/FinalScene.tsx`
- Modify: `components/GardenLetter.tsx:44-63`
- Modify: `components/KeepsakeDialog.tsx`
- Modify: `app/experience.css` (`.keepsake-dialog`, `.wish-modal`, `.letter-experience__fold`)

- [ ] **Step 1: Fix lightbox meta separator in `components/BirthdayHome.tsx`**

```tsx
<p className="garden-lightbox__meta" aria-live="polite">
  {activePhoto.title}
  <span aria-hidden="true"> · </span>
  <span>
    {selectedPhoto + 1} / {allPhotos.length}
  </span>
</p>
```

- [ ] **Step 2: Make `components/FinalScene.tsx` an accessible SPA dialog**

2. Update `components/FinalScene.tsx`: wrap content in `<KeepsakeDialog className="keepsake-finale" label="Final birthday message" onClose={() => setShow(false)}>`, add `const router = useRouter();`, and replace `window.location.href = "/"` with `setShow(false); router.push("/");`. **Do NOT alter the text `"Some people become memories. You became my favorite story."`.**

- [ ] **Step 3: Fix `GardenLetter.tsx` fold drag threshold**

Track drag delta inside `finishFold`; only advance when either it's a tap (`distance < 10`) or dragged in the intended direction (`up >= 24px` for `horizontal`, `right >= 24px` for `vertical`):

```tsx
const finishFold = (event: React.PointerEvent<HTMLButtonElement>) => {
  if (!pointerStart.current) return;
  const dx = event.clientX - pointerStart.current.x;
  const dy = pointerStart.current.y - event.clientY;
  const total = Math.hypot(dx, dy);
  const directional = phase === "horizontal" ? dy : dx;
  resetFold(event.currentTarget);
  suppressClick.current = true;
  if (total < 10 || directional >= 24) advanceFold();
};
```

- [ ] **Step 4: Polish modal focus & scrollbar in `components/KeepsakeDialog.tsx` and `app/experience.css`**

In `KeepsakeDialog.tsx`, give `<dialog>` `tabIndex={-1}` and focus the dialog container itself on open so the `X` close button doesn't show a harsh focus ring immediately on mouse click (`:focus-visible` still works when tabbing). In `app/experience.css`, set `.wish-modal, .garden-lightbox, .memory-viewer { overflow: hidden; }` (`.wish-modal__card` already has `overflow-y: auto`), and use `.letter-experience__fold:focus { outline: none; } .letter-experience__fold:focus-visible { outline: 2px solid var(--ks-accent); outline-offset: 6px; border-radius: 10px; }`.

- [ ] **Step 5: Verify & commit**

Run: `npm run lint && npx tsc --noEmit`
Commit: `git commit -m "fix(ux): lightbox separator, final scene dialog, fold swipe threshold, modal polish"`

---

### Task 5: Auth/CSRF Hardening, Safe Redirects, Legacy Upload Removal, Security Headers, CI Fix

**Files:**
- Create: `lib/requestSecurity.ts`
- Create: `lib/markdownUrl.ts`
- Create: `tests/requestSecurity.test.mjs`
- Create: `tests/markdownUrl.test.mjs`
- Modify: `app/api/site-auth/route.ts`
- Modify: `app/api/blog/auth/route.ts`
- Modify: `app/api/blog/auth/admin/route.ts`
- Modify: `components/blog/MarkdownRenderer.tsx`
- Modify: `proxy.ts`
- Modify: `components/GardenLockScreen.tsx`
- Modify: `next.config.ts`
- Modify: `.github/workflows/apply-prisma-schema.yml`
- Delete: `app/api/memories/upload/route.ts`

**Interfaces:**
- Produces:
  - `sameOrigin(headers: Headers): boolean`
  - `getClientIp(headers: Headers): string`
  - `getSafeRedirectPath(value?: string | null): string`
  - `isSafeMarkdownHref(href: string): boolean`

- [ ] **Step 1: Write failing tests `tests/requestSecurity.test.mjs` and `tests/markdownUrl.test.mjs`**

`tests/requestSecurity.test.mjs`:
```js
import assert from "node:assert/strict";
import test from "node:test";
import { getClientIp, getSafeRedirectPath, sameOrigin } from "../lib/requestSecurity.ts";

test("sameOrigin accepts matching host and rejects cross-origin or missing origin", () => {
  assert.equal(sameOrigin(new Headers({ origin: "https://app.test", host: "app.test" })), true);
  assert.equal(sameOrigin(new Headers({ origin: "https://evil.test", host: "app.test" })), false);
  assert.equal(sameOrigin(new Headers({ host: "app.test" })), false);
  assert.equal(sameOrigin(new Headers({ origin: "https://app.test", "x-forwarded-host": "app.test, proxy" })), true);
});

test("getClientIp prefers x-vercel-forwarded-for and trims first entry", () => {
  assert.equal(getClientIp(new Headers({ "x-vercel-forwarded-for": "1.2.3.4, 5.6.7.8", "x-forwarded-for": "9.9.9.9" })), "1.2.3.4");
  assert.equal(getClientIp(new Headers({ "x-forwarded-for": "2.3.4.5, 6.7.8.9" })), "2.3.4.5");
  assert.equal(getClientIp(new Headers()), "unknown");
});

test("getSafeRedirectPath allows relative app routes only", () => {
  assert.equal(getSafeRedirectPath("/letter"), "/letter");
  assert.equal(getSafeRedirectPath("/blog/my-post?tab=1"), "/blog/my-post?tab=1");
  assert.equal(getSafeRedirectPath("//evil.com"), "/");
  assert.equal(getSafeRedirectPath("https://evil.com"), "/");
  assert.equal(getSafeRedirectPath("/unlock"), "/");
  assert.equal(getSafeRedirectPath(null), "/");
});
```

`tests/markdownUrl.test.mjs`:
```js
import assert from "node:assert/strict";
import test from "node:test";
import { isSafeMarkdownHref } from "../lib/markdownUrl.ts";

test("allows http, https, and single-slash relative URLs only", () => {
  assert.equal(isSafeMarkdownHref("https://example.com/a"), true);
  assert.equal(isSafeMarkdownHref("http://example.com"), true);
  assert.equal(isSafeMarkdownHref("/memories"), true);
  assert.equal(isSafeMarkdownHref("//evil.com/phish"), false);
  assert.equal(isSafeMarkdownHref("javascript:alert(1)"), false);
  assert.equal(isSafeMarkdownHref("data:text/html,<script>"), false);
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `node --experimental-strip-types --test tests/requestSecurity.test.mjs tests/markdownUrl.test.mjs`
Expected: FAIL (missing modules).

- [ ] **Step 3: Implement `lib/requestSecurity.ts` and `lib/markdownUrl.ts`**

`lib/requestSecurity.ts`:
```ts
export function sameOrigin(headers: Headers): boolean {
  const origin = headers.get("origin");
  const host = headers.get("x-forwarded-host")?.split(",")[0]?.trim() || headers.get("host");
  try {
    return Boolean(origin && host && new URL(origin).host.toLowerCase() === host.toLowerCase());
  } catch {
    return false;
  }
}

export function getClientIp(headers: Headers): string {
  const raw =
    headers.get("x-vercel-forwarded-for") ||
    headers.get("x-forwarded-for") ||
    headers.get("x-real-ip") ||
    "unknown";
  return raw.split(",")[0].trim().slice(0, 120) || "unknown";
}

export function getSafeRedirectPath(value?: string | null): string {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return "/";
  if (value === "/unlock" || value.startsWith("/unlock?")) return "/";
  return value;
}
```

`lib/markdownUrl.ts`:
```ts
export function isSafeMarkdownHref(href: string): boolean {
  if (href.startsWith("/")) return !href.startsWith("//");
  try {
    const parsed = new URL(href);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `node --experimental-strip-types --test tests/requestSecurity.test.mjs tests/markdownUrl.test.mjs`
Expected: PASS.

- [ ] **Step 5: Apply helpers across routes, delete legacy upload route, add security headers, fix CI workflow**

1. Update `app/api/site-auth/route.ts` to import `sameOrigin` and `getClientIp` from `@/lib/requestSecurity`.
2. Update `app/api/blog/auth/route.ts` and `app/api/blog/auth/admin/route.ts`: reject cross-origin `POST` and `DELETE` with `403` via `sameOrigin(req.headers)`, use `getClientIp(req.headers)` for rate-limit keys, and set cookie `sameSite: "strict"` with `secure: process.env.NODE_ENV === "production"` on `DELETE` too.
2b. Update `app/api/notify-visit/route.ts`: reuse `sameOrigin(req.headers)` (skip sending notification for cross-origin spam, return 200 `{ success: true }` or 403? Return 403 for cross-origin), reuse `getClientIp(req.headers)`, and safely `decodeURIComponent` `x-vercel-ip-city` / `x-vercel-ip-country-region` (with try/catch fallback to raw value). Do NOT remove visitor notifications or add any UI banner.
3. Update `components/blog/MarkdownRenderer.tsx`: check `isSafeMarkdownHref(href)` before emitting `<a href={href}>`, otherwise render plain text.
4. Update `proxy.ts`: pass `?next=<encoded pathname+search>` when redirecting unauthenticated page requests to `/unlock`. In `components/GardenLockScreen.tsx`, read `next` via `window.location.search` and redirect to `getSafeRedirectPath(next)` after unlock.
5. Delete `app/api/memories/upload/route.ts` (confirmed unused by UI).
6. Add `headers()` in `next.config.ts` setting `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`, and `Strict-Transport-Security: max-age=31536000; includeSubDomains` (production only).
7. Update `.github/workflows/apply-prisma-schema.yml`: change `permissions: contents: write` to `permissions: contents: read`, replace `npm install` with `npm ci --no-audit --no-fund`, and delete the auto-commit/push `package-lock.json` step.

- [ ] **Step 6: Verify & commit**

Run: `npm run lint && npx tsc --noEmit && node --experimental-strip-types --test tests/*.test.mjs`
Commit: `git commit -m "fix(security): enforce origin checks, safe redirects, headers, remove legacy upload, harden CI"`

---

### Task 6: Fix `/blog/write` Admin Auth Gate, Draft/Slug Parity, Outage Errors, and Route Titles

**Files:**
- Modify: `app/blog/write/page.tsx`
- Modify: `app/blog/[slug]/page.tsx`
- Modify: `components/blog/GardenBlogFeed.tsx`
- Modify: `app/blog/page.tsx`, `app/memories/page.tsx`, `app/letter/page.tsx`, `app/surprise/page.tsx`, `app/blog/write/layout.tsx` (or metadata in page wrappers)

- [ ] **Step 1: Gate `/blog/write` on admin auth instead of reader PIN**

In `app/blog/write/page.tsx`:
- Remove `<BlogAuthWrapper>` so an authenticated author doesn't get blocked by the 4-digit reader PIN, and unauthenticated readers never see the full compose form only to hit `403`.
- While checking `/api/blog/auth/admin`, render a loading state (`role="status"`).
- If not `isAdmin`, redirect to `/blog/write/login` (`router.replace("/blog/write/login")`).
- Add a **Save as Draft** secondary button (`handleSubmit(false)`) beside **Publish Story** (`handleSubmit(true)`).
- Add an optional **Custom Slug** `<input>` wired to `slug` / `setSlug`.
- Replace placeholder `"/photos/image.jpg or https://..."` with `"/heroPagePhotos/IMG-20260128-WA0001.jpg or https://..."`.
- Style the editor surface/buttons/inputs with `--ks-*` keepsake tokens (`.garden-button`, `.garden-button--soft`, `var(--ks-surface)`, `var(--ks-line)`, `var(--ks-ink)`, `var(--ks-muted)`, `var(--ks-accent)`) to match `/blog` and `/memories`.

- [ ] **Step 2: Fix DB outage masking & external `coverImage` crashes**

- In `app/blog/[slug]/page.tsx`: return `{ status: "unconfigured" | "error" | "not_found" | "ok", post }`; show `"Journal is temporarily unavailable."` on `"unconfigured"` / `"error"` instead of `"This story is not here yet."`. Pass `unoptimized={needsUnoptimizedImage(post.coverImage)}` to `<Image>`.
- In `components/blog/GardenBlogFeed.tsx`: pass `unoptimized={needsUnoptimizedImage(post.coverImage)}` to `<Image>`.

- [ ] **Step 3: Consistent per-route `<title>` metadata**

Set concise titles across routes:
- `app/memories/page.tsx`: `"Memories | Sharmila's day"`
- `app/letter/page.tsx`: `"Letter | Sharmila's day"`
- `app/surprise/page.tsx`: `"Surprise | Sharmila's day"`
- `app/blog/page.tsx`: `"Journal | Sharmila's day"` (remove emoji mismatch)

- [ ] **Step 4: Verify & commit**

Run: `npm run lint && npx tsc --noEmit`
Verify live in Chromium: admin without reader PIN lands directly in `/blog/write`; reader without admin redirects to `/blog/write/login`; `/blog/missing-slug` with DB unset shows `"Journal is temporarily unavailable."`.
Commit: `git commit -m "fix(blog): gate writing desk on admin auth, add drafts/slug, fix outage state and titles"`

---

### Task 7: Lock Screen Privacy & Contrast, Mobile Sparkles, and Touch Targets

**Files:**
- Modify: `components/GardenLockScreen.tsx`
- Modify: `app/experience.css`

- [ ] **Step 1: Remove personal data leakage from `/unlock`**

In `components/GardenLockScreen.tsx`:
- Remove the blurred preview containing `"Happy birthday, Sharmila."`, `birthdayConfig.person.intro`, and `/portrait-garden.png` (replace with pure CSS ambient lavender/blush blooms and sparkles).
- Replace `"A little world awaits for you."` with `"A private keepsake awaits."` and `"Login"` with `"Unlock"`.
- Remove `"Sharmila"` from the unauthenticated footnote (e.g., `"Enter the passcode to open."`).

- [ ] **Step 2: Fix mobile sparkle overlaps & tiny touch targets in `app/experience.css`**

- Under `@media (max-width: 768px)`, hide `.ambient-sparkle--one` and `.ambient-sparkle--two` (which overlapped `Sharmila.` and `Make a wish.`).
- Increase `.mascot-dock__actions` to `min-width: 40px; min-height: 40px;` (or `44×44` on coarse pointers via `@media (pointer: coarse)`), `.journal-experience__filters button` to `min-width: 44px; min-height: 44px; padding-inline: 8px;`, and `.garden-hero__bottom a`, `.garden-footer a`, `.journal-experience__footer a` to `min-height: 44px; display: inline-flex; align-items: center;`.

- [ ] **Step 3: Verify & commit**

Run: `npm run lint && npx tsc --noEmit && node --experimental-strip-types --test tests/keepsakePalette.test.mjs`
Re-capture mobile/desktop `/unlock`, `/`, `/surprise` screenshots and verify no personal leak in `/unlock` HTML and zero sparkle/text collisions.
Commit: `git commit -m "fix(ui): remove lock screen data leak, sparkle collisions, and expand mobile tap targets"`

---

### Task 8: Memory Room State Hardening & Optional CRUD *(After User Decision #4 & `.env`)*

**Files:**
- Modify: `components/GardenMemoryGallery.tsx`
- Create (if full CRUD chosen): `app/api/memories/[id]/route.ts`

- [ ] **Step 1: Guard uploader when DB is unconfigured + add sort dropdown**

In `components/GardenMemoryGallery.tsx`:
- Track `dbUnavailable` when `GET /api/memories` returns `503`, and disable/hide **Add a memory** until the DB responds cleanly.
- Clear `error` when `title` or `caption` changes.
- Add `sort` (`newest` / `oldest`) dropdown matching `GardenBlogFeed` and `README.md`.

- [ ] **Step 2: Add `app/api/memories/[id]/route.ts` with admin-gated `PATCH` and `DELETE`**

Implement `PATCH` (update title/caption with validation: title 1–120 chars, caption 0–500 chars) and `DELETE` (remove DB row and best-effort remove storage object via `storage.storage.from(bucket).remove([storagePath])`). Both endpoints MUST require `verifySiteSession`, `verifyBlogAdminSession` (`403` otherwise), and `sameOrigin(req.headers)` (`403` otherwise). In `components/GardenMemoryGallery.tsx`, check `GET /api/blog/auth/admin` on mount and show Edit/Delete controls only when `isAdmin` is true.

- [ ] **Step 3: Test end-to-end against real local `.env` DB + Supabase**

Verify create (JPG/PNG >4.5 MB & <15 MB), read, sort, search, edit, delete, and failure handling.
Commit: `git commit -m "fix(memories): guard unconfigured state, add sort, and optional CRUD"`

---

### Task 9: Dead Code, Documentation Sync, and Full Verification

**Files:**
- Modify (after confirmation): `lib/mascotWardrobe.ts`, `lib/memoryStorage.ts`, `tests/mascotWardrobe.test.mjs`
- Delete (after confirmation): `public/pet/outfits/{cherry,marigold,lavender,velvet}.webp`
- Modify: `README.md`, `DESIGN.md`, `scripts/generate-pin-hash.mjs`

- [ ] **Step 1: Update letter wording and remove approved dead code & stale references**

In `data/birthdayConfig.ts`, change `"from your former friend"` → `"from your best friend"` and `"from ur frnd ✨"` → `"from your best friend ✨"` (no other edits to the letter body). Remove `getOutfitPose` (and its test block), `hasSecureMemoryAdminConfiguration`, and unused `public/pet/outfits/*.webp` cutouts. Replace committed example PIN `1910` in `README.md` and `scripts/generate-pin-hash.mjs` with `<your-4-digit-pin>`.

- [ ] **Step 2: Update `README.md` and `DESIGN.md`**

Update photo count (`20`), single lavender/blush theme, actual env vars (`SITE_ACCESS_HASH`, `SITE_SESSION_SECRET`, `BLOG_*`, `SUPABASE_*`, `DATABASE_URL`, `DIRECT_URL`, `CRON_SECRET`), accurate mascot behavior on `/letter`, and remove references to deleted `ThemePicker` / `public/photos/`.

- [ ] **Step 3: Final full verification gate**

Run:
```bash
npm run lint
npx tsc --noEmit
node --experimental-strip-types --test tests/*.test.mjs
npm run build
```
Re-run the API security audit + headless Chromium screenshots across desktop (`1440×900`) and mobile (`390×844`) and confirm:
- 0 console errors / exceptions / horizontal overflow
- Mascot starts cleanly in bottom-right below navbar on every page
- Rapid same-tick candle clicks count `3 / 5`
- Audio sends 0 requests until Play is clicked, and `blog.mp3` returns `audio/mpeg`
- `/unlock` HTML contains zero personal name/photo leak
- `/blog/write` opens directly for admin and redirects readers to `/blog/write/login`
- Blog auth endpoints reject cross-origin `POST`/`DELETE` with `403`
- Legacy `/api/memories/upload` returns `404`
- Security headers present on responses

Commit: `git commit -m "chore: remove dead code and sync docs with current app"`
