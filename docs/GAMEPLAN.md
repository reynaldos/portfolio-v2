# Gameplan — reysanchez.dev v2

Date: 2026-11-19
Related: [ARCHITECTURE.md](ARCHITECTURE.md) · [creative brief](../design/creative-brief.md) · [product brief](../design/00-brief.md)
Design reference:
- Hero: Machine Hero Lab, variation D "Tour, then title", https://claude.ai/artifact/B1fociUjKhHmQkzAQuVAhA (source `design/proposals/hero-lab/`; D spec in `BRIEF.md` "ROUND 7")
- Pages: Machine Prototype, https://claude.ai/artifact/FvxqgRUCJmtJVziKKqXupW (source `design/proposals/prototype-v1/`; contract `BRIEF.md`)

Update the boxes after each task. Each task names the user story it serves, so commit messages can cite it.

## Working rules

1. One issue at a time. A multi-phase issue: finish and test each phase before the next.
2. **Kickoff first.** The first task of every phase that builds a page or a feature is a kickoff Q&A with Rey: go through every interaction, easter egg, animation, copy line and detail of that part in the prototype or hero lab, and ask him to confirm, edit or cut each one. Small details count as interactables too: status lines, counters, pills, prompt commands, hover and click reactions. Use the register in ARCHITECTURE §8 as the checklist, walk the prototype with Rey item by item, and end with "anything else on this part?". Record the answers in the phase (under "Kickoff answers") and update the Status column of the register before any code. No other task of the phase starts before that.
3. After each phase or fix, write and run a temporary `.tsx` test script (`pnpm exec tsx …`). Never stage or commit it. Delete it when the next issue starts. Update the **Tests** line at the end of the phase after each run: `not run`, `passed` or `failed`, the date, and a short note (what ran, what failed, what is still open). Never mark `passed` for a test that did not run.
4. Stage only. Never commit, push or deploy. Run `/ponytail:ponytail-review` on all staged files, apply the safe refinements, retest, review again.
5. Hand over: a short summary, a one-line commit message with the US id, and an eyeball checklist (page, local URL, what to do, what to see) for every UI change.
6. Stop and wait for Rey's approval between issues.
7. Database: never write to it or run a migration. Schema changes go to `prisma/postgres/migrations/planned/` (one-line SQL, Cindy's format). Seed scripts, SQL files and reference docs are never staged. "Rey runs" tasks are his.
8. Read the matching guide in `node_modules/next/dist/docs/` before writing routing, caching or transition code.
9. Every component: check blueprint, paper and mat; 375 px and 1440 px; reduced motion; no WebGL.

---

## User stories

| ID | As a… | I want to… | So that… |
|---|---|---|---|
| US-01 | visitor | see Rey's name, role and availability in the first second, with the machine drawing itself | I know whose site this is and that it is not a template |
| US-02 | visitor | watch the machine take one featured project from idea to shipped, then settle into a title | I understand "0 → 1" without reading |
| US-03 | visitor | drive the machine with scroll (forward and back) and pause it | I control what I look at |
| US-04 | visitor | open any featured project from the output card or the strip | I reach real work in one click |
| US-05 | visitor | feed the machine my own idea and get a patent sheet I can download or send to Rey | I have a reason to play, and a path to hire him |
| US-06 | visitor | open a 3D view of the line and look around | the machine feels like a real object |
| US-07 | curious visitor | find hidden details: gear covers, reverse, the prompt commands, the lever, the truck | the site rewards a second look |
| US-08 | visitor | browse every project (25–50+), group by all, type or stack, light up by tech, and use a dense list | I find the work that matters to me |
| US-09 | visitor | open a case study with the cover, five layers, the written story, links and previous / next; a minimal project still looks finished | I see how Rey works, never a dead end |
| US-10 | visitor | read About: portrait, bio, specs, notes and skills that point to projects | I know who he is |
| US-11 | visitor | send a work order (my idea included), or copy the email | I can hire Rey |
| US-12 | visitor | use the footer dock: crates, manifest tickets, the title block, links, résumé | I reach links and credits on every page |
| US-13 | visitor | switch the view between blueprint, paper and mat, and keep my choice | the site looks the way I like |
| US-14 | visitor | open a floor-plan map of the site and move between rooms | I see the whole site at once |
| US-15 | visitor | change pages with the belt, zoom and press, or a crossfade with reduced motion | the site feels like one machine without making me sick |
| US-16 | keyboard or screen-reader visitor | reach every page, fact and control without a mouse and without the canvas | the site works for me too |
| US-17 | phone visitor | use the work bay and thumb crank, the line, and every page with one thumb | I can look at his work on the go |
| US-18 | visitor with no WebGL or reduced motion | get a complete 2D site | nothing is hidden from me |
| US-19 | Rey | log in to a private admin panel | only I can change the site |
| US-20 | Rey | edit profile, taglines, skills, portrait and résumé | my info stays current with no redeploy |
| US-21 | Rey | create, edit, delete and publish projects with cover, media and case study | I can add new work myself |
| US-22 | Rey | set the project order and pick 1–4 featured projects | the hero shows the work I choose |
| US-23 | Rey | read and archive work orders | I never miss an inquiry, even when email fails |
| US-24 | search or answer engine | read a sitemap, robots, llms.txt, JSON-LD and share images | Rey is easy to find |
| US-25 | visitor on a dead link | see a 404 in the machine idiom with a way back | I am not lost |

---

## Phase 0 — Design and product (done)
- [x] 0.1 Creative brief and product brief (`design/creative-brief.md`, `design/00-brief.md`)
- [x] 0.2 Machine Prototype, rounds 1–3
- [x] 0.3 Machine Hero Lab, rounds 1–7; variation D picked on 2026-11-19
- [x] 0.4 ARCHITECTURE.md and this gameplan

**Tests:** n/a (design work) · **Result:** — · **Last run:** — · **Notes:** —

## Phase 1 — Foundations
- [x] 1.1 Git is set up (2026-11-19): `design/`, `AGENTS.md` and `CLAUDE.md` are in `.gitignore`; merge the Next.js ignore list into it. Scaffold Next.js 16.4.5 in the repo root next to `design/`: TypeScript, App Router, no `src/`, Tailwind v4 with `@tailwindcss/turbopack`, ESLint, pnpm, `cacheComponents: true`, the `next.config.ts` headers from Cindy (all)
- [x] 1.2 `globals.css`: the three token sets on `:root[data-view]`, part tokens, `@theme inline`, shared classes ported from `prototype-v1/css/site.css` and `hero-lab/css/lab.css`, the `#mat` decal layer (US-13)
- [x] 1.3 Fonts with `next/font/google`: Anybody (`axes: ['wdth']`), JetBrains Mono, Geist; Saira Stencil One with `next/font/local` (`app/fonts/`, OFL), because next/font/google has only the lighter variable Saira Stencil → `--f-any --f-mono --f-stn --f-body` (all)
- [x] 1.4 Inline view script in `app/layout.tsx` (reads `rs-view`, sets `data-view` before paint), `suppressHydrationWarning` (US-13)
- [x] 1.5 `prisma/schema.prisma` from ARCHITECTURE §2, `prisma.config.ts`, `lib/db.ts` (US-19–23)
- [x] 1.6 Copy the Cindy files listed as "copied" in ARCHITECTURE §11; write `lib/site.ts` (US-19)
- [x] 1.7 `prisma/seed.ts` (not staged): profile (bio, taglines and skills from `prototype-v1/js/core.js` `RS.ME`; availability "Available for freelance and full-time"; phone stored, never shown), the 8 projects of creative brief §10.2 with stack, live and repo, VRNL published, featured 1–4 = Cuts By Cindy, Service.ly, GAT NFT, Clari's Cleaning, covers from `public/seed/*.jpg` (copied from `design/proposals/assets/`). **FPO rule:** every unknown text field gets FPO text in square brackets, for example `[FPO role]`, `[FPO company]`, `[FPO: one real bug or trade-off]`; years stay empty (number fields); type uses the brief value. FPO case-study sections for the 4 featured projects and the site itself (all six kinds, `[FPO …]` text). Rey replaces FPO data in the admin later (US-04, US-08)
- [x] 1.8 `lib/data.ts`: `getProfile`, `getFeatured`, `getProjects`, `getProject` with `'use cache'` and tags (US-04, US-08, US-09)
- [x] 1.9 `.env.example` with the Phase 1–2 keys
- [ ] 1.10 Rey runs (unique values for this site, same accounts as Cindy): new Neon database, `DATABASE_URL*` in `.env`, `pnpm exec prisma migrate dev --name init`, `pnpm exec prisma db seed`
- [ ] 1.11 Temp test: data reads return the seed; tokens switch on `data-view` with no flash (screenshot in each view)

**Tests:** passed (views) · not run (data) · **Result:** 25/25 view checks · **Last run:** 2026-11-19 · **Notes:** prod build; headless Chrome over CDP: `rs-view` none/bp/pp/mt/junk → `data-view` and `--bg` right at the first frame (before paint), `#mat` only in mt, Anybody and the stencil font load; screenshots at 1440 and 375 in each view. `next build`, `tsc`, `eslint` clean. Data reads not run: they need 1.10 (Neon + migrate + seed). In dev, Strict Mode clears `data-view` on remount; the Phase 3 view toggle re-applies it in `useLayoutEffect`. `app/page.tsx` is a token test sheet until Phase 3.

## Phase 2 — Admin and data
- [x] 2.1 **Kickoff Q&A.** Ask about:
  - the profile field list (ARCHITECTURE §9) and which fields show where on the site
  - taglines: one per line in a textarea, or add/remove rows
  - the 8 skill chips: fixed list in Profile, or picked from the stack bank
  - featured: a separate dialog with 1–4 slots, as planned
  - case sections: the six kinds, free order, optional media per section
  - media: images only, or short mp4/webm loops too (size limit 25 MB)
  - slug rules (follows title until edited; redirect old slugs later?)

  **Kickoff answers (2026-11-19):**
  - Profile fields: as planned (ARCHITECTURE §9). Phone stored, not shown.
  - Taglines: one textarea, one tagline per line, line order = display order.
  - Skills: pick up to 8 from the stack bank (every stack value in use), ordered.
  - Featured: separate dialog on the Projects list, 1–4 published projects, drag to order.
  - Case sections: six kinds, free order, a kind can repeat, heading + body + optional media.
  - Media: images ≤ 10 MB and muted mp4/webm loops ≤ 25 MB.
  - Slug: follows the title until edited by hand; no redirects for old slugs.
  - Added: a "View on site" link per published project row.
  - Added: a password screen. The hash moves to a one-row `Admin` table (hash + session version); `ADMIN_PASSWORD_HASH` works until a password is set on the screen. "Log out everywhere" bumps the session version.
  - Added: draft preview. No public project page exists before Phase 7, so it is built there (task 7.5b).
- [x] 2.11 Password screen: change password (current + new + repeat), "log out everywhere" (US-19)
- [x] 2.12 Edits after Rey's first look (2026-11-19): field colours set apart from the card in each view (blueprint lighter #1F4FB0, paper blue-white #EEF1FB, mat darker kraft #E4DCC5); card titles as folder tabs; drag instead of arrows for stack, skills, media, case sections (sections edit in a modal); Preview button (modal from the form, real page in 7.5b); shadcn inputs, selects, textareas and dialogs everywhere; Profile first in the nav; mat layer in the admin; phone layout fixed (list columns `minmax(0,1fr)`) (US-19–22)
- [x] 2.2 Login: `/admin/login` with optional Turnstile and the rate limit, `proxy.ts`, `(panel)/layout.tsx` with `requireAdmin()` under Suspense, nav, logout (US-19)
- [x] 2.3 Profile form with portrait and résumé uploads to R2 (US-20)
- [x] 2.4 Projects list: Live/Draft toggle, "Set order" dialog (dnd-kit, vertical, keyboard too), one transaction (US-22)
- [x] 2.5 Project form: all fields, stack chips with the bank, cover + alt, media list, notes, proof, case sections (US-21)
- [x] 2.6 Featured dialog: pick up to 4 published projects, drag to order, one transaction (US-22)
- [x] 2.7 Delete project: row, then R2 files; a failed remote delete is logged (US-21)
- [x] 2.8 `updateTag('profile' | 'projects')` in every save action; zod in every action (US-20–22)
- [ ] 2.9 Rey runs: R2 bucket + CORS, R2 keys, `ADMIN_PASSWORD_HASH` (`pnpm exec tsx scripts/hash-password.ts`), `SESSION_SECRET`; run `prisma/postgres/migrations/planned/2026-11-19_admin.sql` (the admin fails until the `Admin` table exists)
- [ ] 2.10 Temp test: zod schemas, slug helper, order payload; manual pass of each form with Rey's keys (no DB write by me)

**Tests:** passed (logic, logged-out access, signed-in screens) · not run (saves, uploads) · **Result:** 12/12 checks + 7 HTTP checks + signed-in screenshots · **Last run:** 2026-11-19 (edits) · **Notes (edits):** headless Chrome with a test session cookie, read-only: projects, profile, project, password at 375 and 1440 in bp, pp, mt; no page wider than the screen at 375 (was 590 px); preview, section editor and featured dialogs open; `reorder` checked. No save was run (no DB writes by me). **Earlier run:** 11/11 checks + 7 HTTP checks · **Last run:** 2026-11-19 · **Notes:** `tmp-phase2.test.tsx`: session cookie (version, tamper, expiry, old format), password hash, slugify, profile and project zod (publish rules, sections, media, years, JSON), order and featured payloads, `publishable`, `stackBank`. Prod build: every `/admin/*` route redirects to login without a cookie or with a forged one; login renders with `noindex`. `tsc`, `eslint`, `next build` clean. Signed-in pass blocked: the `Admin` table is not in the database yet (a valid cookie gives "table public.Admin does not exist"), and the R2 keys and `ADMIN_PASSWORD_HASH` are empty. Open: 2.9, then Rey's manual pass of each form (2.10).

## Phase 3 — Site shell and plain pages
- [x] 3.1 **Kickoff Q&A.** Ask about:
  - top strip: `REY SANCHEZ` brand, WORK / ABOUT / CONTACT / RESUME, MAP, `VIEW: BLUEPRINT`, MENU on phones
  - ONLINE lamp + live clock + `ATLANTA, GA`: what does "online" mean (always on, or Rey sets it)?
  - "currently viewing" pill (`14 viewing now`): real count, or cut? Wording, place, what it shows at 1 viewer
  - git status: real or cut; what it shows (time since last push, +/− lines, branch, short hash; never messages); where (top strip, prompt, footer REVISIONS)
  - command-line bar: `rey@machine %`, `type help`, Tab complete, typo help, output style, the "sample: online · viewers · git" note, hidden on phones
  - every command one by one (ARCHITECTURE §8): keep, edit or cut; new ones to add (for example `git`, `whoami`, `sudo hire rey`)
  - figure captions `FIG. 1 — MACHINE FOR TURNING IDEAS INTO REALITY` … `FIG. 6 — WAREHOUSE`
  - the loader: Rey is not sure yet. Leading option = round 12 Loader D "hopper" (https://claude.ai/artifact/4NuZmGQenVazaJvem3xH4r, board `L4-Hopper`): real loads drop in as parts, terminal log, then a blank sheet and hero D draws in. Or no loader, only the draw-on. Duration, once per session, SKIP, reduced motion, LCP effect
  - RESUME: open the PDF in a new tab, or the small sheet first
  - the 404: drawing and copy (for example a jam at the gate with CLEAR JAM → work)
  - mat decals: rulers, diagonals, angle fan, the `CUTTING MAT · A1` label on home only
  - **view change animation (new, Rey 2026-11-19):** blueprint ↔ paper ↔ mat must animate. Show 2–3 options, for example a plotter bar that sweeps across and re-inks the page, the new sheet sliding in over the old one, or the lines redrawing station by station. Agree the duration and the reduced-motion version (instant or short crossfade)

  **Kickoff answers (2026-11-19):**
  - Top strip: as the prototype (brand, clock + `ATLANTA, GA`, WORK / ABOUT / CONTACT / RESUME, MAP, VIEW, MENU on phones). MAP shows when the map exists (Phase 11).
  - ONLINE lamp: real, from Rey's Mac. A SwiftBar menu-bar toggle pings the site every 2 min while on; no ping for 5 min = OFF SHIFT. Moved to Phase 13b. Until then the lamp is not shown (no fake state).
  - Viewing count: real, counts only OTHER viewers (own tab and admin tabs never count), hidden at 0, moved to the bottom row on the right. Phase 13b.
  - Git status: real with a read-only token, private repo names masked (`PRIVATE REPO`, allow-list for portfolio-v2), no commit messages. Rey wants more (last 3 pushes with change counts, or a contribution-grid variation): scope it in Phase 10 with the footer REVISIONS cell.
  - Prompt: `rey@machine %`, `type help`, hidden on phones; Tab complete, typo help ("did you mean"), ↑/↓ history, `/` focuses it. Output: one line that replaces; multi-line replies (help, ls) open a small panel above the strip.
  - Commands now: `help home work about contact open <slug> ls view <name> resume email sudo hire rey` (`hire` too), `sudo <other>` ("nice try. this incident will be reported."), `clear`. `map plant dock replay` come with their phases. `phone` and `whoami` cut.
  - Rey adds text commands in the admin (name → reply text and/or link) and every typed line is saved (line, page, time, tab id; no IP) with an admin "Prompt log" page: Phase 13b. The registry is built so DB commands plug in.
  - FIG. 1–6 captions: keep all.
  - Loader: decide in Phase 4.
  - RESUME: show the button (opens the PDF for now). Later: one résumé themed per view (3 styles), a reveal and download options; scope later.
  - 404: Rey picked board D "lost on the floor plan" (round-12 canvas, row "11 · 404"): the visitor stands in the yard outside the plant; a room click lights its lamp and shows GO → ROOM; `whereami` command on the 404 only.
  - Mat decals: as edited on 2026-11-19 (register).
  - View change: Transition C "plot" from the round-12 canvas: spot plotter bar with pen head sweeps left → right, tag `70 · PLOTTING <VIEW>`, the new view shows behind it, then images and canvas go grey → colour. Reduced motion: instant swap. Rey after the first look: slower, it zoomed across; now 1.6 s with a soft ease, colour over the last 0.4 s (2.0 s in all).
  - VIEW button: one button cycles; its word is a slot-machine reel (whole words, not letters): runs past all 3 once, slows, lands with a small bounce (≈ 600 ms).
  - `lib/state.ts` (idea, order) moves to 4.7, where the idea is first used.
- [x] 3.2 `(site)/layout.tsx`: mat layer, top strip, prompt strip, plot bar; skip link; `aria-current` on nav. Footer, press layer, GL host and MAP join in their phases (US-01, US-16)
- [x] 3.3 VIEW toggle + `view` event + the view change animation picked in 3.1 (`document.startViewTransition` snapshots the page, the SVG and the WebGL canvas, so one CSS animation covers all of them; plain swap when the API is missing or motion is reduced); live clock in the profile timezone (US-13)
- [x] 3.4 `lib/prompt.ts` with the global commands, Tab complete, typo help, history, `/` focus (US-07)
- [x] 3.5 Plain pages from DB data, real HTML only: `/` (name, role, intro, availability, featured links), `/work` (parts-list table with type and stack filters), `/work/[slug]` (cover, facts, links, sections, prev/next; minimal project), `/about` (portrait, bio, specs, résumé), `/contact` (email + COPY, socials), 404 (US-01, US-08, US-09, US-10, US-11, US-25); 404 = board D: root `not-found.tsx` (static, in the shared `Shell`) for unknown URLs, `(site)/not-found.tsx` for `notFound()` inside the site
- [x] 3.6 Root metadata with title template; per-page titles (US-24)
- [x] 3.7 Temp test: every route renders with seed data, keyboard path from `/` to a project to contact, screenshots in 3 views at 375 and 1440

**Tests:** passed · **Result:** 118/118 · **Last run:** 2026-11-19 · **Notes:** 404 run: unknown URLs → 404 with the shell, `noindex` and the plan text in the static HTML; `/work/<unknown>` → 404 with the shell and `noindex`, the plan text renders on the client (the route stays open for new projects, so it cannot be fully static); one shell only; 3 views × 375/1440 with no overflow; room click → lamp on, aria-pressed, GO → /about; `whereami` only while on the 404. Fixed: a nested double shell on `/work/<unknown>`; room names cut on phones. Sweep slowed to 1.6 s and retested. Earlier run (104/104): `tmp-phase3.test.tsx` on the prod build with the seeded Neon data (read only). Unit: command registry (run, typo help, Tab complete with shared start, unregister), `years()`. HTTP: every route 200 with h1 + top strip + prompt in the server HTML, type filter in server HTML, `/work/nope` and an unknown path → 404. Headless Chrome: 6 pages × 3 views × 1440/375 with no sideways overflow (screenshots looked at), mat label on home only, prompt hidden and MENU shown on phones, clock in ET; keyboard path skip link → nav → card → case (`aria-current` on WORK) → CONTACT; prompt `/` focus, help panel + Esc, typo help, Tab complete, ↑ history, view, sudo, clear, open, sudo hire rey; plot sweep mid-frame (new view behind the bar, grey images, tag `70 · PLOTTING PAPER`), reel lands, 3 clicks cycle, reduced motion = instant; phone MENU items; no page errors. Fixed on the way: reel window cut BLUEPRINT, reel word 2 px high. The plot sweep is not yet checked in Safari and Firefox (13.5).

## Phase 4 — Hero D (2D)
- [x] 4.1 **Kickoff Q&A.** Ask about:
  - name block copy: `REY SANCHEZ`, `SOFTWARE ENGINEER · <location>`, "I take products from 0 → 1. Scroll, and the machine does it in front of you."
  - draw-on (≈ 1.5 s, station by station: outlines, fills, details); the clock holds until it ends; replay on each visit or once per session
  - the wide start, the push in, the camera that follows the sheet, the endless line (no cut back), clock rate 0.65 (≈ 26 s per project)
  - each station: 10 hopper + feed roller, 15 x-ray with `WHO IT IS FOR / WHAT EXISTS / THE HARD PART`, 20 flywheel press, 30 plotter with halftone print and drag chain, 40 gate with probes, lamps and gauge, 50 `SHIPPED` stamp + chute, 60 tray stack
  - small life: belt cleats, rollers, hanging tags, swinging cables, shake on impact
  - readout `0.71 · BUILD` beside the active balloon; mini-map with camera frame
  - output strip (`OUTPUT · FEATURED WORK` / `n OF 4 SHIPPED THIS ROUND`); the card on the tray ≈ 1 s, then above the strip with the NEXT UP bar, KEEP, ×, PAUSED WHILE YOU LOOK
  - the settle after the first project (`T ≥ 0.93`): still camera, line at the bottom centre, name in the centre; what gives the tour back
  - Feed It: label `FEED IT YOUR IDEA`, 80 characters, stops at BUILD `0.47 · NEEDS REY`, patent sheet beside the sheet (`PATENT PENDING · STOPPED AT 0.47`, FIG. 26, SEND IT TO REY, DOWNLOAD PNG, BACK TO THE MACHINE)
  - E-stop and jam: C/D had no on-model E-stop ("it looks dumb there"); keep the `estop` / `jam` / `fix` commands and the banner `STOPPED. THAT WAS THE ONE BUTTON THAT SAYS DO NOT PRESS.`?
  - gear housings at 15–50 (click opens one, hover lift, one nudge on touch), click a finished sheet to open its card, side-view drag pan
  - bottom bar: Feed It left, `IT RUNS BY ITSELF · SCROLL TO DRIVE IT`, Pause/Play, VIEW IN 3D (border draws once after the first ship)
  - `REVERSE` tag on scroll up; behaviour when the visitor comes back to `/` (machine where it was, or restart)
  - reduced motion default (lab: paused at 0.56, scroll still cranks)

  **Kickoff answers (2026-11-20):**
  - Loader: none. Only the draw-on (≈ 1.5 s, clock holds), once per session. The hopper loader can come later.
  - Return to `/` in the same session: the machine is where it was (no new draw-on, same T, same settle).
  - Camera: wide start, push in, follow the sheet, endless line as lab D. Clock rate **0.75** (was 0.65; ≈ 22 s per project).
  - Name block: as the prototype, from the admin profile (name, role, location, intro).
  - Stations: all 7 kept, shapes and order fixed in code. **All machine text is editable**: station numbers (10, 15 …), names (IDEA, RESEARCH …), x-ray findings, and the other machine copy (stamp, NEEDS REY, strip titles, hint, patent sheet, banners). Defaults in `lib/machine/text.json`; an admin "Machine" page saves an override in `Profile.machine` (JSON, planned SQL) with RESET TO DEFAULT; the site reads the DB value and falls back to the JSON (task 4.9b).
  - Small life (cleats, rollers, tags, cables, shake): keep all.
  - Readout `0.71 · BUILD` and the mini-map: keep both.
  - Output strip: keep, with the real count (`n OF <featured count>`).
  - Card: as lab D (tray ≈ 1 s, then above the strip, NEXT UP, KEEP, ×, PAUSED WHILE YOU LOOK).
  - Settle: as lab D, plus a `replay` prompt command (draw-on and tour again).
  - Feed It: as lab D, but the idea can be **140 characters**. The patent sheet shows beside the machine for about 1 s, then moves to a centred modal (shadcn Dialog). BACK TO THE MACHINE closes the modal and the machine goes on. SEND IT TO REY: a hero-style page transition to `/contact` where the modal seems to morph into the contact form with the idea prefilled (the morph is built with the form in Phase 9; Phase 4 sends the idea in `lib/state.ts`). DOWNLOAD PNG: kept for now; what it makes is reviewed near the end of dev (Later).
  - `IDEA FILED` stamp: cut (nothing was sent yet).
  - E-stop / jam: prompt commands only (`estop`, `jam`, `fix`, banners as lab), no button.
  - Hero commands: `feed run cover replay estop jam fix`. `explode` cut.
  - Gear housings, finished-sheet click, drag pan, REVERSE tag: keep all.
  - Bottom bar: as lab D; VIEW IN 3D stays hidden until Phase 5.
  - Reduced motion: the settled title view with a still camera (name centred, whole machine at the bottom), paused; no draw-on, springs or camera moves. Play or scroll runs the machine in place.
  - Featured: 1–4 from the admin; 0 featured → first 4 published; 0 published → blank sheets + strip empty state.
- [x] 4.2 `lib/machine/clock.ts` + `math.ts` (port of `lab.js`); temp test of `derive()` at key T values, feed/back, halt/fix (US-03)
- [x] 4.3 `lib/machine/line-pose.ts` (pure poses from `vc.js`); temp test: seams at T 0.999/1.001 and 3.999/4.001 match, settle target, backward scrub (US-02, US-03)
- [x] 4.4 `line-draw.ts` + `line.ts`: SVG once, frame, springs, resize, theme, unique ids, no CSS 3D code (US-02)
- [x] 4.5 `components/hero/`: sticky track, overlays as React HTML, `ui` bridge, `useSyncExternalStore` for discrete events, one rAF loop with Activity-safe cleanup (US-01, US-04, US-16)
- [x] 4.6 Draw-on, tour, wait at the tray, card tray → dock, settle with the name move (US-02)
- [x] 4.7 `lib/state.ts` (idea, order in sessionStorage); Feed It (140 chars) + patent sheet beside the machine ≈ 1 s → centred modal (shadcn Dialog), BACK closes it and the machine goes on + PNG (`patent.ts`, dynamic import) + SEND IT TO REY → `/contact` with the idea in `lib/state.ts` (morph into the form: 9.4b) (US-05)
- [x] 4.8 Gear housings, hover and focus highlight, finished-sheet click, drag pan, REVERSE tag, Pause, prompt commands (US-03, US-07)
- [x] 4.9 Featured projects from the DB; N = 1–4; empty fallbacks (US-04)
- [x] 4.9b Machine text: `lib/machine/text.json` defaults (station numbers, names, x-ray findings, part labels, tags, signs, stamp, strip, hint, patent, banners); planned SQL `Profile.machine JSONB`; admin "Machine" page (shadcn fields, RESET TO DEFAULT, `updateTag('profile')`); the hero reads DB → JSON fallback. Rey runs the SQL (US-20)
- [x] 4.10 Checks: 3 views; 1440×900, 1280×720, 1366×768, 1100×700, 760×900; reduced motion; first-load JS under 200 KB; 60 fps; visually hidden figure description (US-16, US-18)
- [x] 4.12 Edits after Rey's first look (2026-11-20): (a) refresh keeps the restored settled state, but the name is centred on the first paint (no top-left → centre flash); (b) no faded band over the background (grid, paper, mat decals) at the machine's ends when settled: fade the machine, not the page; (c) the Feed It sheet itself flies to the centre and becomes the dialog (one element, Radix Dialog with no portal, focus trap, Esc), no second modal and no flash; SEND IT TO REY: the sheet flies up and off, then `/contact` fades in (the morph into the form stays 9.4b); (d) clock rate 0.65 (was 0.75); (e) new: hover or focus a station in the settled view → a round DETAIL window (hero B style: leader line, caption, scale bar) with a live loupe of that station's side view (Rey after his look: it must show at least 75 % of the step, so the zoom fits each station's box, ≈ 1.2–1.9×; the scale label shows the real factor `{z}`); none on touch or with reduced motion (US-02, US-05, US-07)
- [x] 4.11 Rey runs: `prisma/postgres/migrations/planned/2026-11-20_machine-text.sql` (column found in the DB on 2026-11-20, read-only check)

**Tests:** passed, with open items · **Result:** 72/72 unit + text checks + 17/17 prod + 11/11 dev · **Last run:** 2026-11-20 (after 4.12) · **Notes:** 4.12 run: reload into the settled state shows the name centred from the first visible frame (dev and prod); no faded band at the line ends in bp/pp/mt; Feed It sheet → fly → centred dialog (one element, role=dialog, aria-modal, focus trap, rest inert, Esc and backdrop close, focus back to the idea field); BACK flies it back; SEND flies it off, `/contact` fades in, `rs-idea` stored; reduced motion = instant; DETAIL A on all 7 stations (hover, focus, leave, blur, Esc), none in the tour view, with reduced motion or on touch; rate 0.65 in the clock test. First-load JS for `/` now 229.3 KB. Settled name: about 40 px lower (still 32 px clear of the readout) and 1.2× instead of 1.12× (`WHO_K`), checked at 1440, 1280×720, 1100. DETAIL zoom refit (each station whole in the window) checked on 10/20/30/40/50/60 in bp, pp, mt with real-time DevTools screenshots. Open from 4.12: the DETAIL leader line can cross the readout; at 760 px the DETAIL window is small or hidden. Earlier run: Unit: `tmp-phase4-clock` 40/40 (derive at key T, feed/back, halt/fix), `tmp-phase4-pose` 32/32 (seams at 0.999/1.001 … 7.999/8.001 for n = 4/2/1, settle target, backward scrub), `tmp-phase4-text` (mergeText, fill, zod). `tsc`, `eslint`, `next build` clean. `tmp-phase4-e2e` prod: hero h1, featured links, machine text and the hidden figure text in the server HTML, idea max 140, no `explode` / `IDEA FILED`, `/admin/machine` → login when logged out, /work /about /contact 200, screenshots at 1440, 1100×700, 760×900, 375 (plain home), reduced motion (settled title, paused). Dev (`?dbg=`): bp / pp / mt at T 0.55 and 1.3, Feed It → sheet → modal, jam banner at 1280×720, card at 1366×768, gear cover; all looked at. Agent run: draw-on once per session, return to `/` keeps T, N = 0 and N = 2, prompt commands, PNG download, no console errors, no sideways overflow at all 5 sizes. **Open:** first-load JS for `/` is 227.5 KB gzip (budget 200; the shell alone is 204–209 KB on other pages, the hero chunk is 21.8 KB) → Phase 13; 60 fps not proven (headless runs at ~9 fps with software rendering) → Rey's real-Chrome look; on short windows (≤ 720 px tall) a docked card covers the end of the centred name / intro line for ≈ 5 s; two `<h1>` in the HTML (hero + phone plain home, CSS shows one) until Phase 12; save / reset on the Machine page not run (column not in the DB yet).

## Phase 5 — Hero D 3D view (three.js)
- [x] 5.1 **Kickoff Q&A.** Ask about:
  - VIEW IN 3D / SIDE VIEW button with the cube mark and the one-time border draw
  - the look: solid stations, floor grid, shadows, fog at both ends, light on the active station, sheet as the brightest thing, camera drift and lean toward the active station
  - the zoom framing (about 1.5–2.5 stations in view), and whether the camera follows the sheet
  - controls: drag orbit (stays where left), − / + zoom steps, RESET VIEW, arrow keys
  - the name stays top left in 3D (no settle); the readout and card still sit on their stations
  - what the mat and paper views look like in 3D
  - the transition between side view and 3D (≈ 0.9 s)

  **Kickoff answers (2026-11-20):**
  - Button: as lab: cube mark, `VIEW IN 3D` / `SIDE VIEW`, `aria-pressed`, border draws once after the first ship.
  - Look: all kept: solid stations with outline edges and flat tones, floor grid + contact shadows, fog at both ends, light on the active station (the sheet is the brightest thing), slow camera drift + lean toward the active station (none with reduced motion).
  - Framing: the camera follows the sheet, about 1.5–2.5 stations in view.
  - Controls: drag to orbit only (limits as lab). The view eases back to the default angle ≈ 2.5 s after release (≈ 1.2 s ease). Zoom steps, RESET VIEW and arrow keys cut.
  - Overlays: as lab: readout, card and the 7 balloons on their stations, mini-map hidden. Name top left during the tour; edited after the first look (5.8c): after the tour 3D keeps the settled title (name centred).
  - Paper and mat: token recolour of the same scene (paper = ink lines on paper faces, soft shadow; mat = paper faces, dark outlines, hard shadows).
  - Transition: swing, ≈ 0.9 s: the 3D camera starts at the side elevation and swings to the 3D angle, the SVG fades out at the start; back = reverse. Reduced motion: instant swap.
  - In 3D: finished-sheet click (opens the card), gear covers (click a housing, the cover lifts), Feed It stays in 3D (the sheet carries the idea), hover lights the station outline in the spot colour.
  - Touch: the button shows on any screen wider than 720 px with WebGL; one-finger drag orbits on the stage.
- [x] 5.2 `lib/gl/kit.ts`: one canvas, `ensure()` with dynamic `import('three')` after first paint, WebGL check, token materials, DPR ≤ 2, mount/release (US-06, US-18)
- [x] 5.3 `lib/machine/line3d.ts`: the lab D look in WebGL: the side-view SVG art rasterised to tiles (middle and back layers), each moving part its own textured plane from the live SVG, thickness in a shader (the lab's drop-shadow chain), box faces, floor and wall grids, light pool, fog; same poses as 2D (US-06). First build (plain boxes) rejected by Rey on 2026-11-20 ("should look just like the artifact"); rebuilt by Fable
- [x] 5.4 Swing transition, drag orbit with ease-back, active-station light, hover outline, sheet click, gear covers, idea sheet in 3D; no drift with reduced motion (US-06, US-07)
- [x] 5.5 Temp test: three.js is absent from the first-load chunks; headless screenshots at T 0.2, 0.55, 0.915, 1.05 in 3 views
- [x] 5.8 Edits after Rey's first look (2026-11-20): (a) side faces of the 3D parts carry the lab's diagonal hatching (posts, frame ends, hopper and x-ray sides), so the steps read as solid, with a closer 3D tour framing (≈ 2.25 stations) so they are wide enough to read; (b) the XY plotter drag chains (beam and post) show in 3D; (c) after the tour, 3D keeps the settled title: same machine size and place at the bottom as 2D, name centred, no camera follow (kickoff 5.1 changed: 3D no longer gives the tour back); (d) new: Space runs or pauses the machine on `/` (not while a field, button, link or the patent dialog has focus) (US-03, US-06)
- [ ] 5.6 → 13.8 **Real-Chrome session with Rey** on his Mac: Rey opens `http://localhost:3000/` in normal Chrome, presses VIEW IN 3D, drags for 30 s, switches views, resizes. Pass = no flicker, no flash, no stutter; Performance panel shows steady 60 fps. Fix and repeat until Rey signs off. If it still fails after two rounds, Rey decides: ship without VIEW IN 3D, or keep working (US-06)
- [ ] 5.7 → 13.8 Safari and Firefox pass; the button hides with no WebGL (US-18)

**Tests:** passed (headless), real Chrome not run · **Result:** 43/44 e2e + 1 timing re-check passed · **Last run:** 2026-11-20 (after the 3D framing change) · **Notes (framing):** Rey picked a closer 3D framing so the hatched sides read: about 2.25 stations across (the lab's "+" step), capped so the tops stay under the balloon row (`frame3()`); checked at 1440×900 and 1280×720 against Rey's reference shot. e2e run by me: 43 passed; "patent sheet out" failed on the 9 s wait; re-checked alone: sheet out after 7.6 s, 3D still on, no errors (slow software frames). `tsc`, `eslint` clean. **Notes (5.8):** run once by the Fable agent: settled 2D vs 3D at 1440×900 and 1280×720, balloon row and name block within 3 px (measured 0.0 px), also after toggling back; fed idea while settled in 3D gives the tour back; DETAIL A off in 3D; Space toggles Pause with body focus, not in the idea field. Plotter chains fixed (the instanced links were all at the station origin). Side-face hatching now drawn on top and at screen size (≈ 7 px period), but at the tour framing a post's end face is only ~7 px wide, so it reads as a thin strip; Rey's reference shots are at the lab's "+" zoom step. Settled 3D: lab yaw, tilt lowered to ≈ 8° and weaker perspective so the whole line fits the bottom band (agent's call). `tsc`, `eslint` clean (re-run by me). **Earlier run (5.2–5.5):** `tmp-phase5-e2e` on dev, headless Chrome with software WebGL (run by the Fable agent, 3 clean runs; one earlier run had 2 timing failures, not seen again): the swing starts on the 2D drawing (0.00 px), no three.js before the click and loaded on use, SIDE VIEW back, drag orbit eases back, gear cover and finished-sheet clicks in 3D, Feed It stays in 3D, settled → 3D gives the tour back, border drawn after the first ship, reduced motion instant and still, 1280×720 / 1366×768 / 1100×700 / 760×900 with no overflow, view change in 3D, return to `/` = side view, no WebGL = no button. Prod (`tmp-phase5-chunks`): 14 first-load chunks, 232.4 KB gzip, no three.js chunk (three.js is 144 KB gzip, lazy). Draw calls 60–82 per frame. Headless frame time ~109 ms median (software GL; proves nothing for 60 fps). Rasterising the art at first use: ~0.8 s headless, async. Fixed on the way: a key press on a part after a drag was ignored (2D too); canvas class clash with the SVG ground hatch; 8-digit hex grid token. Different from the lab: framing ≈ 10 % larger (taller hero zone); small idle motions static in 3D (press shake, idlers, chain dash, fan, feed rollers); a view change or e-stop re-rasters (short hitch possible). `tsc`, `eslint` clean. Open: 5.6 real-Chrome session with Rey, 5.7 Safari and Firefox.

## Phase 6 — Work (warehouse)
- [x] 6.1 **Kickoff Q&A.** Ask about:
  - heading: `FIG. 6 — WAREHOUSE. ONE BAY FOR EACH PRODUCT.`, `ALL WORK`, `8 SHIPPED · 1 BAY FOR YOU`
  - the rack with 25–50 projects: are all bays large, or the first rows large and the rest small? The `17 OPEN BAYS` row: keep, or drop once there are many projects?
  - the YOUR PROJECT bay (dashed, spot colour) and the fed idea in it (`FILED · NEEDS REY`, SEND IT TO REY)
  - rotary switch `GROUP SHELVES BY` ALL · TYPE · STACK (dial + three buttons), stencil plates with counts, divider posts
  - `LIGHT UP BY TECH`: the 8 skill chips, match rule (exact, then contains), lamps on matches, crane to the first lit bay
  - stacker crane: rail first, then mast; part to the inspection table
  - inspection table: cover, number, name, line, type, tech, live link, OPEN PROJECT, VISIT ↗
  - RACK / PARTS LIST toggle, sort by header, `1.00 SHIPPED` / `0.00 OPEN` state column
  - maintenance lever `PULL: EXPERIMENTS SHELF`: show real `experiment` projects instead of three placeholders?
  - prompt `ls`, `lever`

  **Kickoff answers (2026-11-25):**
  - Heading: as the prototype with the real count (`n SHIPPED · 1 BAY FOR YOU`). All warehouse copy is editable in the admin: a WAREHOUSE group on the Machine text page, same `Profile.machine` JSON, no new SQL (task 6.8).
  - Rack: the first 8 projects in Rey's order are large bays (cover ≈ 200×125); the rest are compact bays (small cover + name), several per row. Changed in 6.9: all bays large.
  - Open bays: real count against a capacity of 25 (`n OPEN BAYS`), hidden at 25+.
  - YOUR PROJECT bay: as the prototype (dashed, spot; fed idea + `FILED · NEEDS REY`, table `SEND IT TO REY →`; else `START A WORK ORDER`; both go to `/contact`).
  - Rotary switch: as the prototype (dial steps + ALL · TYPE · STACK buttons; the same bays travel, staggered; stencil plates with counts; divider posts). Reduced motion: instant.
  - Groups: TYPE = CLIENT, WORK, PERSONAL, YOURS; STACK = one section per main framework (`stack[0]`), no SEE BAY cards.
  - LIGHT UP BY TECH: the 8 profile skills with counts; match exact stack value first, then contains; lamps on, others dim, crane to the first lit bay, `LAMPS ON: n OF N`.
  - Crane: as the prototype (rail, then mast, ≈ 0.5 s each; cover drops on the table after travel). Reduced motion: no travel.
  - Inspection table: as the prototype + a YEAR row and `REPO ↗` when a repo exists; VISIT hides with no live URL.
  - Link status: not live → the LIVE row and the VISIT slot show `ARCHIVED` / `OFFLINE`, bay lamp dim grey; STATE stays `1.00 SHIPPED`.
  - RACK / PARTS LIST: rack is the default; view, group, tech and picked bay live in the URL (`?view=list&group=type&tech=react&bay=<slug>`). Parts list adds a YEAR column.
  - Lever: real published `experiment` projects (kept off the main rack); 0 experiments → one crate `NOTHING ON THE BENCH YET`.
  - Bays: click / Enter picks (crane + table); OPEN PROJECT goes to the case; arrow keys move between bays.
  - Commands: `lever`, `group all|type|stack`, `light <tech>` / `light off`, with Tab complete. `ls` stays global.
  - OPEN PROJECT: the table cover zooms into the case cover now (6.6), shared `cover-<slug>` name; Phase 11 reuses it.
  - Phones (< 720 px): the parts list only until Phase 12, which replaced it with the phone rack (12.3). The island and the table stay hidden there; the server table is still the no-JS desktop path.
- [x] 6.2 Rack layout as a pure function of the project list and the grouping; temp test with 8, 25 and 50 items (US-08) — `lib/warehouse.ts`
- [x] 6.3 Rack, bays, crane, rotary switch, tech chips, inspection table (client island) (US-08) — `components/work/warehouse.tsx` + `.css`
- [x] 6.4 Parts list in server HTML (the keyboard and screen-reader path), sort, filters (US-08, US-16) — server list stays for phones and no JS; the island has its own sortable list; state in the URL
- [x] 6.5 Lever + experiments shelf; YOUR PROJECT bay with the idea (US-07, US-05) — `lever`, `group`, `light` commands while /work shows; `lever` elsewhere goes to `/work?lever=1`
- [x] 6.6 OPEN PROJECT with the zoom morph name on the table cover (US-09) — React `<ViewTransition name="cover-<slug>" share="zoom">` on the table cover and the case `data-hero` box
- [x] 6.8 Warehouse copy in `lib/machine/text.json` + a WAREHOUSE group on the admin Machine page (from kickoff 6.1) (US-20)
- [x] 6.7 Checks: 3 views, 375/1440, reduced motion (no crane travel), no JS (parts list only)
- [x] 6.9 Edits after Rey's first look (2026-11-25): (a) duplicate React key on a plate that repeats on a second shelf (`WORK · 5`) left old plates behind, also in ALL; keys are now the plate position; (b) all bays the same large size (no compact bays); (c) a section that fits on one shelf starts a new shelf instead of splitting, and STACK groups ignore versions (`Next.js 16` = `Next.js`); (d) the parts list selector slides to the picked row with a small overshoot (≈ 0.4 s; none with reduced motion); (e) the phone list uses the same 8 skill chips and match rule as the rack (`?tech=`); (f) a page load with URL state no longer shows the bays travelling from ALL (US-08)

**Tests:** passed · **Result (6.9):** 18/18 unit + 21/21 e2e on the prod build · **Last run:** 2026-11-25 (after 6.9) · **Notes (6.9):** new e2e checks: TYPE and STACK plates do not overlap, ALL after TYPE has no plates, no `NEXT.JS 16` plate, the list selector rests on the first pick, moves on a row click with an overshoot and rests on the new row, phone chips = desktop chips, `?tech=react` → 3 rows on the phone list; screenshots `phase6/fix-*.png` looked at (TYPE and STACK settled, like the prototype). Fixed on the way: bays travelled on load with `?group=`. The repeated plate on a section that needs two shelves (`WORK · 5`) is kept, as in the prototype. **Earlier run:** passed · **Result:** 17/17 unit (`tmp-phase6-layout.tsx`: 8, 25, 50 projects × ALL/TYPE/STACK, open bays, experiments, tech rule, arrows, URL state) + 18/18 e2e on the prod build (`tmp-phase6-e2e.tsx`, headless Chrome over CDP) · **Last run:** 2026-11-25 · **Notes:** screenshot pairs prototype vs build (ALL, TYPE, STACK, tech, list, lever, idea × bp/pp/mt at 1440) in the scratchpad `phase6/`. Decided differences from the prototype: compact bays after the first 8 (YOUR PROJECT stays large, so a mixed row puts the open-bay row under the rack when the free end is short); YEAR row and column; REPO ↗; link status in the LIVE row and the VISIT slot; URL state (`view`, `group`, `tech`, `bay`, plus `lever=1` for the command hand-off); bay picks use `replaceState`, view/group/tech/lever push. First-load JS /work 211.8 KB gzip (/about 209.9; the island chunk is 7.6 KB). `tsc`, `eslint`, `build` clean. Open: the zoom morph is checked only as "startViewTransition ran" (headless cannot show the pairing); Rey to eyeball it; `lever` from another page needs `?lever=1` in the URL.

## Phase 7 — Case study
- [x] 7.1 **Kickoff Q&A.** Ask about:
  - `FIG. 3 — <NAME>`, name, one line; stage height `min(64vh, 620px)`
  - the halftone print sweep once on enter (≈ 0.9 s)
  - PULL APART / PUT BACK and the drag on the object; five layers `10 IDEA · 20 DESIGN · 30 BUILD · 40 TEST · 50 SHIP`; hover grow + spot outline; layer labels as buttons
  - panel content: IDEA = summary; DESIGN = small wireframe + design note; BUILD = architecture boxes from the stack ("Sketch from the stack list") or a custom diagram per project; TEST = test note; SHIP = link, type, year
  - empty fields: hide the layer content, or show `Placeholder …` text?
  - parts list (stack) in the right column under the panel; proof lines; media gallery and loops
  - written sections column (max ≈ 68 characters); ← ALL WORK; PREVIOUS / NEXT with the belt

  **Kickoff answers (2026-11-25):**
  - Header: as the prototype: top row ← ALL WORK + ◀ PREV / NEXT ▶, path line `reysanchez.dev / work / <slug>`, `FIG. 3 — <NAME>`, name, one line; right: `1.00` + SHIPPED stamp + `PROJECT n OF N · TYPE` (real count).
  - Print sweep: every visit (also after PREV / NEXT), waits for the zoom morph.
  - Stage: as the prototype: PULL APART / PUT BACK, drag up / down, hint with `separation 0.00`, pointer tilt while apart. 3D on phones too (touch: button, labels and taps; a vertical drag stays page scroll).
  - Layers: as prototype round 2: 3D label buttons, hover grow ≈ 1.04 + spot outline, click selects, the selected layer steps out, chip row in the panel.
  - Panel: as the prototype: at-rest text; IDEA = summary in quotes; DESIGN = generic wireframe + design note; BUILD = stack chain `Sketch from the stack list` on every project (no custom diagram, no SQL); TEST = three lamps `2 pass · 1 trade-off` + test note; SHIP = stamp, type, live, year, VISIT ↗.
  - Empty fields: the layer stays (always 5), its missing text hides; no placeholder copy.
  - Right column: PARTS LIST (TYPE, ROLE, COMPANY, STACK, LIVE, REPO, YEAR; empty rows hide; HOST cut), then proof lines as warning tags.
  - Written column: the case sections only. A project with no sections shows nothing there (no auto THE RUN rows).
  - Loops: autoplay muted while on screen, click = pause / play; reduced motion = paused with a PLAY button.
  - PREVIOUS / NEXT: both rows, wrap around Rey's order; plain navigation until the belt (Phase 11).
  - Commands: `apart`, `together`, `layer <idea|design|build|test|ship>` (Tab complete), `next`, `prev`, `visit`.
  - Copy: all case copy editable in a CASE group on the admin Machine text page (same `Profile.machine` JSON, no SQL) (task 7.7).
  - No WebGL: cover `<img>` + a row of five layer buttons + the panel.
  - Reduced motion: no print sweep, apart / together instant, no hover grow, no tilt, loops paused.
- [x] 7.2 Static cover `<img>` in the `data-hero` box (LCP and fallback), the zoom morph target (US-09, US-15)
- [x] 7.3 3D layers on the shared canvas (lazy), print sweep, raycast hover and click (US-09)
- [x] 7.4 Panels, parts list, sections, proof, media, prev/next; minimal project view (US-09)
- [x] 7.5 No WebGL: cover image + a row of five layer buttons (US-18)
- [x] 7.5b Draft preview (from the Phase 2 kickoff): the admin opens a draft project page; `draftMode()` from an admin-only route handler, uncached read of drafts (US-21)
- [x] 7.6 Checks: 3 views, 375/1440, reduced motion, a 2-section and a 6-section project, a minimal project
- [x] 7.7 Case copy in `lib/machine/text.json` + a CASE group on the admin Machine page (from kickoff 7.1) (US-20)
- [x] 7.8 Case prompt commands `apart together layer next prev visit` (from kickoff 7.1) (US-07)

**Tests:** passed, with open items · **Result:** 5/5 unit + 32/33 UI (prod, after review fixes) + 32/32 UI (dev, before them) + 7/7 draft (prod) · **Last run:** 2026-11-25 · **Notes (review fixes):** a second model reviewed the diff (no blockers); fixed: a chip picked while three.js loads now opens the 3D object too (new check passes); logout and log-out-everywhere also end the draft preview (not run: server-action POST); the cover loads with CORS, so an R2 image without CORS falls back to the flat view instead of a broken texture; PLAY calls `play()` (autoplay may be blocked); the 3D labels lose their inline style on unmount; no `aria-pressed` on PULL APART / PUT BACK (its label says the state). Not fixed (low): a `router.refresh` of an open case rebuilds the 3D object. **Notes:** `tmp-phase7-math` (CSS rest rect = projected 3D cover within 0.5 px at 4 stage sizes; prev/next numbers wrap). `tmp-phase7-ui` headless Chrome: canvas mounts, static cover hides when the 3D cover is drawn, `data-hero` box on the rest rect, PULL APART / PUT BACK + `aria-pressed`, separation 1.00, labels, chips, label and canvas click, hover cursor (raycast), mouse drag both ways, put back clears the layer, commands `together apart layer next prev visit` + Tab complete, focus ring, no sideways scroll and 44 px targets at 375, 3D on phones, reduced motion instant; the one prod fail is `?dbg=nogl` (dbg is dev only; passes on dev). Zoom from `/work` OPEN PROJECT: static cover → wireframe → print sweep; no canvas left after going back. `tmp-phase7-draft` on prod: `/admin/draft` → login without a session, 404 on an unknown id, admin → redirect + draft cookie; banner only in draft mode; a forged cookie shows nothing; the public cache has no banner after draft requests. Screenshots prototype vs build (rest, apart, 5 layers, hover, no GL × bp/pp/mt × 1440/375) in the scratchpad `phase7/`, looked at. three.js not in the first-load chunks. `tsc`, `eslint`, `next build` clean. Decided differences: `data-hero` box placed by CSS (exact before three.js loads); cover texture from the loaded `/_next/image`; written column = sections as numbered rows; REPO ↗ in the SHIP panel; `PCFShadowMap` (three removed the soft one); no hover grow or tilt with reduced motion. Draft preview: `getProject` reads `draftMode()` inside its cache scope (fresh per request in draft mode), the admin form links drafts to `/admin/draft?id=`, the case page shows `DRAFT PREVIEW … EXIT PREVIEW`. **Open:** a draft-only project not tested (no draft row in the DB; no DB write by me); a draft with no cover shows a broken cover; loops not tested with real media (seed has no mp4/webm); zoom morph not seen by eye mid-flight; Safari and Firefox (13.5); the Machine page CASE save not run (no DB write).

## Phase 8 — About
- [x] 8.1 **Kickoff Q&A.** Ask about:
  - `FIG. 2 — THE OPERATOR, EXPLODED VIEW`, `OPERATOR'S MANUAL · MODEL RS`
  - the portrait taken apart by scroll (sticky, 4 strips, `EXPLODE n%`); which portrait image
  - peel-back strips (hinge, curl, ≈ 0.5 s) with notes IDEAS, DESIGN, CODE, INTERESTS built from the taglines
  - bio: the longest one only
  - specs table: name, role, location, education, availability, `INPUT: IDEAS`, `OUTPUT: SHIPPED PRODUCTS`
  - warning labels rotating the taglines every 3 s (click = next)
  - gauges: swing on reveal, then a random wiggle every 3–8 s; click lists the projects with that skill (`No project tagged yet.`)
  - TROUBLESHOOTING rows ("Site looks like all the other sites", "Each edit needs a developer", "Operator does not answer · It is night in Atlanta · Wait 1 or 2 days (sample)", "you have an idea → send a work order")
  - résumé link placement

  **Kickoff answers (2026-11-30):**
  - Header and headings: as the prototype (`FIG. 2 — THE OPERATOR, EXPLODED VIEW`, `OPERATOR'S MANUAL · MODEL RS`, `Hi, I'm Rey.`, `<role> · <location>`, `1. QUICK START` … `5. INSTRUMENTS`, page numbers, figure caption). All About copy is editable in an ABOUT group on the admin Machine text page (same `Profile.machine` JSON, no SQL) (task 8.7).
  - Portrait: as the prototype: the admin portrait (centre square crop), 4 strips, scroll drives the explode 0 → 100 % (sticky on desktop, `EXPLODE n%`, dashed axis, callouts 10–40 with leader lines).
  - Peel: **edited.** No hinge. The strip peels sideways like tape: 10 and 30 pull from one side, 20 and 40 from the other; it curls back as it lifts and shows the note under it; a second click lays it back down. Notes IDEAS · DESIGN · CODE · INTERESTS: lines editable in the ABOUT group (default = the prototype picks); the skill counts (`UI design × 5`) stay live from the projects.
  - Bio: the longest bio only (Profile.bio) in QUICK START; `RÉSUMÉ (PDF) ↗` button under it.
  - Specs: the 7 prototype rows + EMAIL (with COPY), GITHUB ↗, LINKEDIN ↗. Empty rows hide.
  - Warnings: **edited.** Slower (≈ 6 s) with a visible change animation; click = next, restarts the timer; the two labels never show the same line; timer pauses off-screen. The prototype look is cut: they must read as real warning labels. None of the existing canvas boards fit, so 4 new looks go on the round-12 canvas as a new row; Rey picks; built last (task 8.9).
  - Gauges: one per profile skill; count = published projects by the warehouse rule (exact, then contains); dial scale 0 → max(5, top count), caption `(0 – N PROJECTS)`. About C dial face (`0` and `N` marks). Motion as the prototype: random swing on first view, then one gauge wiggles every 3–8 s (Rey was not sure on the motion question: default kept, he checks it by eye). Click → TEST REPORT with project buttons or `No project tagged yet.`
  - Troubleshooting: rows 1, 2 and the work-order row as the prototype (`Cuts By Cindy` links to its case); row 3 is **live** from Rey's local time (Profile.timezone): night → `It is night in Atlanta` (city from Profile.location), day → a day line; no `(sample)`. Rows editable in the ABOUT group.
  - **New, from About C (A3-Bench) on the round-12 canvas:** in 5. INSTRUMENTS, under the gauges: the strip-chart recorder (a pen draws GitHub contributions for the last 52 weeks once on first view; label `CONTRIBUTIONS ON GITHUB, LAST 52 WEEKS`; cached for hours, counts only, hides if the read fails; source changed in 8.13) and three mechanical counters beside it (digit wheels roll up on first view): PROJECTS SHIPPED (published projects), SLOTS OPEN (25 − shipped, hidden at 25+, as the open bays), YEARS RUNNING (this year − earliest project year; GitHub account year added in 8.16) (task 8.6).
  - Commands: `peel <ideas|design|code|interests|off>`, `gauge <skill>`, `explode` / `assemble` (scroll to 100 % / 0 %), `warn` (next warning on both labels), with Tab complete (task 8.8).
  - Phones (< 720 px): built now, as the prototype (one column, drawing scaled, callouts on the strips, explode follows the figure, bio under the portrait, pages stacked, gauges 2 per row).
  - Reduced motion: portrait fully apart (100 %, no scroll link), peel instant, needles still at their values, warnings crossfade only, counters and chart drawn at once.
- [x] 8.2 Portrait (fitbox), scroll separation, tape peel notes with `aria-expanded` (US-10) — `components/about/about.tsx` + `.css`; positions are CSS functions of `--e`; the tape peel (fold-back flap, curl, lifted tab) was drawn by Fable
- [x] 8.3 Specs (+ contact rows), troubleshooting (live night row), résumé from Profile (US-10, US-20)
- [x] 8.4 Gauges from the skill counts → project links (US-10, US-08) — `lib/about.ts` (scale, angle) + the warehouse `lit` rule
- [x] 8.6 Test bench parts from About C: GitHub contribution strip chart, PROJECTS SHIPPED · SLOTS OPEN · YEARS RUNNING counters (from kickoff 8.1) (US-10) — `lib/github.ts` (`'use cache'`, `cacheLife('hours')`, so `/about` revalidates hourly); dev hook `?dbg=weeks` shows sample weeks
- [x] 8.7 About copy in `lib/machine/text.json` + an ABOUT group on the admin Machine page (from kickoff 8.1) (US-20)
- [x] 8.8 About prompt commands `peel gauge explode assemble warn` (from kickoff 8.1) (US-07)
- [x] 8.9 Warning labels: 4 new looks as a new row on the round-12 canvas → Rey picks → build it (slower, visible change) (from kickoff 8.1) (US-10, US-07) — boards W1–W4 drawn by Fable; Rey picked **W1 Flap** (2026-11-30): a safety sign whose message panel turns like a split-flap board (0.85 s, small bounce), in the view colours (CAUTION band = spot with onspot text; WARNING band: blueprint = those colours swapped, paper = black with white text, mat = the mat green with white text; no red or orange: Rey, 2026-11-30), `NO. nn/14`; each label has its own 6 s timer (WARNING 0.6 s later), only while on screen; reduced motion = crossfade. `components/about/warnings.tsx` + `.css`
- [x] 8.11 Edits after Rey's first look (2026-11-30): gauges: the random swing and the idle twitch are cut; each time a gauge comes into view it runs a self-test (designed by Fable): the hub lights, the needle sweeps to full scale, holds, falls to the reading and rings out once (1.1 s, 70 ms apart left to right), the count rolls with the needle, a spot reading mark on the rim; it resets when the gauge leaves the view. Counters (shipped, slots open): look kept; they now roll up each time they come into view and wind back to 0 when they leave; the chart still draws once (US-10)
- [x] 8.10 ~~Rey runs: a GitHub token → `GITHUB_TOKEN`~~ — no longer needed: since 8.13 the chart reads the public calendar page with no token; the token was removed from `.env` (2026-12-02); nothing to set on Vercel
- [x] 8.12 Strip chart tuned after the real data (Rey, 2026-11-30): one point per day (364) and a square-root scale (replaced by the straight 0–20 scale in 8.17), so quiet days still lift the pen; the aria line says the busiest day. The API counts 780 contributions on 65 active days for `reynaldos` (24 private); Rey's logged-in calendar also shows private org work this read-only token cannot see, so Dec–mid-March stayed flat (US-10)
- [x] 8.13 Chart source (Rey, 2026-12-02: "flat for most of the year though I coded almost every day"): the public profile calendar page `github.com/users/<login>/contributions` (per-day counts from its tooltips) replaces the GraphQL API: 2,555 contributions on 256 active days, as anyone sees on the profile; no token any more (`GITHUB_TOKEN` and 8.10 dropped). Fragile if GitHub changes the page: then the chart hides (US-10)
- [x] 8.14 Gauges slower (Rey, 2026-12-02): sweep 0.6 s, hold, then a slower drop and settle (2 s per gauge, 110 ms apart); the idle twitch is back, one settled gauge every 1.2–3 s; a click on a gauge also twitches its needle (US-10)
- [x] 8.15 Strip chart smoothing (Rey, 2026-12-02: the empty days, mostly weekends, made a comb): the trace plots a 7-day rolling mean of the daily counts (`rolling` in `lib/about.ts`); totals and the busiest day stay raw (US-10)
- [x] 8.16 Chart axes + YEARS RUNNING (Rey, 2026-12-02): month starts under the paper (every second one on phones), values on the left (now 0 · 10 · 20, see 8.17), caption `PER DAY, 7-DAY MEAN` (copy key `chartY`); YEARS RUNNING = this year − the earliest of the first project year and the GitHub account year (public REST `api.github.com/users/<login>`, no token; 2016 → 10) (US-10)
- [x] 8.18 Off-scale peaks (Rey picked canvas board G1, 2026-12-02): each stretch above the paper gets an extension sheet of the same chart paper taped on above the frame (`overflows` in `lib/about.ts`), sized to its peak, a vertical `EXTENSION SHEET` tag and a `30` mark when tall enough, tape in all 3 views (`.ab-tp`, not the mat-only `.tape`): clear light blue-grey tape on blueprint, near-white clear tape on paper, masking tape on the mat (Rey, 2026-12-02)
- [x] 8.19 Tape in every view, site-wide (Rey, 2026-12-02): the shared `.tape` (hero card and patent sheet, warehouse table and list, case panel, portrait strip, chart sheets) now shows in all 3 views: masking tape on the mat, clear blue-grey film on blueprint, near-white clear film on paper (`globals.css`); the chart sheets use the shared class (US-13); the sheet drops on as the pen reaches it; the space above the chart grows with the tallest sheet (on phones the label sits above the sheets) (US-10)
- [x] 8.17 Chart y axis fixed at 0 · 10 · 20 on a straight scale (Rey, 2026-12-02); a busier stretch runs out of the top of the paper; the `PER DAY, 7-DAY MEAN` caption part and its copy key removed (US-10)
- [x] 8.5 Checks: 3 views, 375/1440, reduced motion (`e` = 1, needles still), chart hidden when the GitHub read fails

**Tests:** passed, with open items · **Result (8.9–8.19):** 20/20 unit + 25/25 UI (dev) + 21/22 UI (prod) + gauge self-test check ALL OK · **Last run:** 2026-11-30 · **Notes (8.9 + 8.11):** new unit checks for the split-flap halves and the label turn rule (skips the other label's line, wraps, two lines swap, one line stays); UI checks: two W1 signs CAUTION / WARNING, the flap animation runs on a click, `warn` turns both, the bands use the view `--spot` / `--onspot`, CAUTION turns after 6 s and WARNING 0.6 s later; the counters reset out of view and roll up again in view; `tmp-phase8-gauge` (Fable): server HTML at the readings, mid-motion states, reset out of view, replay with the same end state, 3 views, 390 px, reduced motion still. Screenshots W1 rest / mid-flap / after × bp/pp/mt at 1440 and rest at 390, and gauge frames 150–2000 ms, looked at. The rolling count and the EXPLODE tag write into React's own text node. Second-model review (Sonnet) of 8.9 + 8.11: no severe bug; fixed: the labels remount when the tagline count changes (old line indexes could point past the list), and the observer reads the newest entry. The one prod fail is still `?dbg=weeks` (dev only). **Earlier run:** 13/13 unit + 21/21 UI (dev) + 20/21 UI (prod). **Notes:** **Review:** ponytail (reuse `ez` from `lib/machine/math`); a second model (Sonnet) reviewed the diff, no high-severity bugs; fixed: no portrait no longer leaves the 1000 px runway (`.ab-top:has(.ab-fig)`), no skills hides the gauges (the wiggle threw on an empty list), a row link `//…` or `/\…` is refused by the schema, with exactly 2 taglines the labels swap (they were stuck), the report thumbnail `url("…")` is quoted, list keys are indexes (admin labels can repeat); not fixed: the strips keep `alt=""` (the group label names the portrait and is editable). Unit and dev UI tests rerun after the fixes: 13/13, 21/21; `next build` clean. `tmp-phase8-unit` (scale, angle, night rule, time zone fallback, city, GitHub login parse, trace and pen, years, digits, note lines, gauge match rule, the ABOUT defaults pass the admin schema and nothing is stripped on save, a bad row link is refused). `tmp-phase8-ui` headless Chrome: 4 strips closed, explode 0 → 100 → 0 % with scroll, 36 px gaps at 100 %, click peel (`aria-expanded`, note shown, callout on) and put back, note lines + live skill counts, no `===` ligature, `peel` (+ Tab, off), `explode` / `assemble`, warnings (two different lines, click = one, `warn` = both, change by themselves after 6 s on screen), troubleshooting rows and links, reply row = Rey's clock, specs EMAIL + COPY + links, 8 gauges swing in and settle, report open / close + `gauge` (+ Tab, off), report links go to `/work/…`, counters = numbers, chart hidden with no token, `?dbg=weeks` pen draws and rests on the last week, commands gone on `/work`, reduced motion (100 %, `assemble` refused, no runway, needles still), 375 px (no sideways scroll, 44 px targets, no leader lines). The one prod fail is `?dbg=weeks` (dev only; passes on dev). Screenshots prototype vs build (top, peel, instruments × bp/pp/mt at 1440; phone 390) and all strips peeled (3 views, 1440 and 390) in the scratchpad `phase8/`, looked at. Static HTML holds all the copy (no-JS readable). First-load JS `/about` 216 KB gzip (209.9 before; `/work` 213). `tsc`, `eslint`, `next build` clean; `/about` is static with a 1 h revalidate. Decided differences from the prototype: tape peel instead of the hinge; gauges 4 per row with `0` / `N` marks (About C); scale = max(5, top count); specs + contact rows; résumé button; About C chart + counters; positions are CSS from `--e` (no JS per frame except the one var). **Open:** 8.9 (Rey picks W1–W4); 8.10 (token, then a real chart); YEARS RUNNING hidden until projects have years; the Machine page ABOUT save not run (no DB write); Safari and Firefox (13.5).

## Phase 9 — Contact
- [x] 9.1 **Kickoff Q&A.** Ask about:
  - `FIG. 4 — WORK ORDER`; email + COPY in every state; GitHub, LinkedIn (and X, Instagram?)
  - fields and job types `NEW BUILD · FIX OR IMPROVE · DESIGN + BUILD · JUST A QUESTION`; the 0.00 → 1.00 number as fields become valid; error copy ("Write your email, so Rey can reply.", "This email does not look right. Example: you@company.com", "Pick one job type.", "NOT YET. FIX THE LINES MARKED BELOW THE FIELDS.")
  - `IDEA ON FILE:` + REMOVE
  - the send (≈ 6 s): roll up, roll into the capsule, tube to the OPERATOR'S BOOTH, lamp, `DELIVERED`, press `ORDER RECEIVED` over the page, punch ticket
  - the ticket: `WO-0000` number, holes from the message letters, job-type phrases ("FROM ZERO TO ONE. THE PRESS IS WARM." …), reply time, NEW ORDER, `LAST ORDER:` line
  - the ONLINE lamp near the tube (sample) and "ATLANTA, GA" on it
  - the failure state copy and look
  - Turnstile: visible widget or managed (invisible)

  **Kickoff answers (2026-12-02):**
  - Header: as the prototype (`FIG. 4 — WORK ORDER`, title); email as text + COPY in every state (form, sending, ticket, failure); GitHub, LinkedIn, X, Instagram when the profile has them; the `Prototype. Nothing is sent.` line is cut.
  - Form: as the prototype: NAME, EMAIL, TYPE OF JOB chips (`NEW BUILD · FIX OR IMPROVE · DESIGN + BUILD · JUST A QUESTION`), `WHAT ARE WE BUILDING?` (min 12, `n / 12 MIN`), `THE NEXT THING THIS MACHINE SHIPS IS YOURS`, `ROLL IT UP AND SEND ▶`, sign line `ORDERED BY · DATE: TODAY · COPIES: 1 (YOURS)`. All contact copy editable in a CONTACT group on the admin Machine text page (task 9.9).
  - Live number and errors: as the prototype (name 25, email 25, job 15, message 35; `ORDER n COMPLETE` / `READY TO SEND`; errors after the first try, the prototype lines; focus on the first bad field).
  - IDEA ON FILE: as the prototype (line + REMOVE); the idea is its own field on the order (inbox shows it) and is punched on the ticket (`IDEA: … / message`).
  - Send: as prototype R2 (roll 1.2 s, to the capsule 1.0, cap 0.3, tube 2.0, lamp + DELIVERED 0.6, press `ORDER RECEIVED`, ticket); status lines as the prototype; the press and ticket wait for the server (the capsule waits at the booth); phones scroll the tube into view first.
  - Ticket: as the prototype, no `(SAMPLE)`, no `Nothing was sent` line. **Edited:** WO number = a random unique 4-digit number (1000–9999), not the autoincrement (planned SQL, task 9.2).
  - Phrases: the 4 prototype lines, editable in the CONTACT group.
  - Booth: Rey's clock + city now (Profile.timezone / location), no ONLINE word until the real lamp (13b); photo = admin portrait; `LAST ORDER: WO-nnnn · JUST NOW` = this visitor's last order (browser); note line kept.
  - Failure: the capsule drops back down the tube, the sheet unrolls with the draft kept, status `THE TUBE IS JAMMED. YOUR ORDER IS STILL HERE. TRY AGAIN, OR EMAIL REY:` + email and COPY; rate limit: `TOO MANY ORDERS. WAIT 10 MINUTES, OR EMAIL REY.` (editable).
  - Saved but email failed: the ticket + the note `SAVED. THE BELL DID NOT RING, SO REY MAY SEE IT LATE.`; the inbox flags it.
  - Turnstile: managed (invisible) + honeypot + 3 s time trap + 3 per 10 min per IP.
  - 9.4b morph: kept (patent sheet grows into the work order sheet; reduced motion = crossfade).
  - Commands: `fill` only (sample values, no send).
  - Inbox: as listed in 9.6 + Delete with a confirm modal.
  - Phones (< 720 px): built now, as the prototype (one column, tube scaled below, scroll to the tube on send, 44 px targets).
  - Nothing else.
- [x] 9.2 `lib/actions/contact.ts` adapted; temp test of the zod schema and the honeypot / time-trap paths (US-11) — pure parts in `lib/contact.ts` (zod, bot check, `woNo`); random unique WO number with a retry on a clash; planned SQL `2026-12-02_work-order-no.sql` drops the serial default (Rey runs it, 9.7)
- [x] 9.3 `components/fx/press.tsx` (port of `fx.press`) (US-15)
- [x] 9.4 Work order form, live validity number, idea line (US-11, US-05) — `components/contact/contact.tsx` + `.css`, pure helpers in `lib/order.ts`; LAST ORDER kept in the tab session (`lib/state.ts`)
- [x] 9.4b From kickoff 4.1: SEND IT TO REY on the hero patent modal → hero-style page transition; the modal seems to morph into the contact form, idea prefilled (US-05, US-15) — a shared React `ViewTransition` (`work-order`, 0.7 s) on the patent sheet and the form; reduced motion keeps the old fade and the morph is instant
- [x] 9.5 Roll, capsule, tube, press, punch ticket; the ticket waits for the action result; failure path (US-11) — dev hooks `?dbg=fill|ok|nomail|fail|rate|invalid:<field>|hold-roll|hold-load|ticket` (they skip the real action)
- [x] 9.6 Admin inbox: New / Read / Archived, WO number, idea, email-not-sent flag (US-23) — `/admin/inbox`, Reply, Archive / Unarchive, Delete with a confirm; no New count on the nav link (the tabs show it)
- [x] 9.10 Edits after Rey's first look (2026-12-04): booth text no longer runs under the photo (clock and city on two lines); the ORDER RECEIVED press is slower (3 s: the stamp stays readable ≈ 1.4 s after the platen lifts; reduced motion 1.5 s); the social links are 44 px icon buttons (GitHub, LinkedIn, X, Instagram; label + title) (US-11)
- [x] 9.11 Tube look: variations on the round-12 canvas (row 6: U1 Fitted, U2 Glass, U4 Loop; the 3D U3 was dropped by Rey) → Rey picked **U2 Glass** (2026-12-04): glass tube and clear capsule with the rolled order inside, moving air marks, a glass sleeve door, an air valve wheel, one glide through a wide bend, an air-cushion landing; cut on the site: DETAIL A, SECTION A-A and its marks, the white box around the loading door (US-11) — two SVG layers (glass behind the capsule, collars / sleeve / valve in front), the capsule rides a CSS `offset-path` (Web Animations on `offsetDistance`), failure runs it back down; the capsule now stays docked at the collar after a send; callout `73 AIR VALVE` (copy key `valve`); UI 77/77, morph 21/21, unit 31/31
- [x] 9.12 Edits (Rey, 2026-12-04): the ORDER RECEIVED press is shorter (2.2 s; the stamp stays readable ≈ 1 s after the platen lifts); the capsule no longer stops at the collar: it touches it, then slides through the wall into the booth and out of sight (the booth sits over the capsule; `?dbg=ticket` puts it inside). UI and frame checks not run (dev server kept off); Rey checked it by eye: passed (2026-12-04) (US-11)
- [x] 9.13 Punch card (Rey, 2026-12-04): the card keeps its shape and 600 px width; the letters, dots and holes are one strip that scrolls sideways, so the whole message is punched (one element per column, holes as backgrounds; the strip is a focusable region with the full text for screen readers). As it scrolls, the whole stub winds up from the card's left edge onto a standing roll the full height of the card, end caps on its top and bottom edges (thickness ∝ √ length wound, 8–34 px; the strip starts at the card edge so the letters run into the roll) and unwinds on the way back; the roll goes away at the start. The scrollbar and the caption sit under the card (the card clip reaches below it); caption is now `ONE COLUMN PER LETTER · 7 BITS` (`DO NOT FOLD` cut, Rey). UI test updated, not run (dev server kept off); the top cap of the roll had room added above the card (it was cut by the fitbox); Rey checked it by eye: passed (2026-12-04) (US-11)
- [ ] 9.7 Rey runs: EmailJS service + template + keys, Turnstile widget keys; the planned SQL for the random WO number. EmailJS template written (2026-12-04, blueprint look, file in the session scratchpad `emailjs-work-order.html`): subject `{{wo}} · {{job_type}} from {{name}}`, Reply To `{{email}}`, variables `name email job_type message idea wo`; turn on "Allow EmailJS API for non-browser applications"
- [x] 9.9 Contact copy in `lib/machine/text.json` + a CONTACT group on the admin Machine page; prompt command `fill` (from kickoff 9.1) (US-20, US-07)
- [x] 9.8 Checks: 3 views, 375/1440, reduced motion (straight to the ticket), keyboard and screen reader (status messages)

**Tests:** passed, with open items · **Result:** 27/27 action + 31/31 unit + 77/77 UI (dev, before 9.12) + 21/21 morph; eyeball checklist passed by Rey (2026-12-04) · **Last run:** 2026-12-04 · **Notes:** every send in the tests used a `?dbg=` fake result or the bot path (no DB write). `tmp-phase9-action` (zod per field, job enum, idea max 140, openedAt required, honeypot and the 3 s edge return ok with no DB, `woNo` always 1000–9999). `tmp-phase9-unit` (score weights, error lines, punch bits, phrases, WO label, ABOUT-style defaults pass the admin schema). `tmp-phase9-ui` headless Chrome (errors after the first try + focus, 0.00 → 1.00, idea line + REMOVE, `fill` + Tab, `ok` → 3 status lines, ticket WO-4321, phrase, LAST ORDER, DELIVERED, focus on the ticket; `nomail` bell note; `fail` / `rate` copy + draft kept; `invalid:email`; email + COPY in every state; 3 views; 375 px no sideways scroll, 44 px targets, tube scrolls into view; reduced motion). `tmp-phase9-morph` (hero feed → SEND IT TO REY → /contact with IDEA ON FILE, one view transition of 700 ms; reduced motion instant; nothing left inert or faded). Screenshots prototype vs build (form, roll, load, ticket × bp/pp/mt at 1440 + 390, and the mid-morph) in the scratchpad `phase9/`, looked at. `tsc`, `eslint`, `next build` clean. **Review:** ponytail (one `JOBS` / `FIELDS` source in `lib/order.ts`; unused press options `keep` / `hold` cut); a second model (Sonnet) found no severe bug; fixed: the time trap sends the ms spent on the page (a visitor clock ahead of the server got a fake ticket and the order was lost), the honeypot is `fax` (autofill fills `website`), EmailJS fetch 8 s timeout + a 20 s cap in the browser (the capsule waited forever), a failed `emailSent` flag write no longer shows a jam after the order was saved, a page change mid-send no longer throws; the morph test now also goes back to `/` (no modal, inert or fade left). Not fixed (noted): count-then-create rate limit is not atomic (parallel bursts pass); `human()` passes everyone when the Turnstile secret is missing (shared with the login, as Cindy); the IP comes from `x-forwarded-for` (fine on Vercel); the IP hash is unsalted. **Open:** Turnstile with real keys (not set in dev); the real send with EmailJS (needs 9.7, writes a row); the admin CONTACT save and the inbox actions not run (DB writes); Safari and Firefox (13.5).

## Phase 10 — Footer (loading dock)
- [x] 10.1 **Kickoff Q&A.** Ask about:
  - `FIG. 5 — LOADING DOCK`, the belt from the top left, solid background
  - 4 project crates + the `YOURS?` crate ("Yours? Empty crate. Open the work order." / the idea text)
  - crate → into the truck (`CAPACITY 25 · LOADED nn`), then its manifest ticket falls to a peek, then the next crate rolls down the conveyor (queue = all published projects)
  - tickets bunch up at the bottom (max 8, ±4° each), hover lift, open in the middle, TEAR OFF / click off / Esc tears it; tickets slide away on a page change
  - the truck: click drives off, the next drives in (`TRUCK nn AT THE DOCK`, sample)
  - title block cells: TITLE, DRAWN BY, `CHECKED BY ________` → contact, SHEET = current page, SCALE, DATE, links, REVISIONS (sample or real git), START-UP REPLAY

  **Kickoff answers (2026-12-04):**
  - Frame: as the prototype (`FIG. 5 — LOADING DOCK · THE END OF THE LINE`, count line `n SHIPPED · 4 ON THE DOCK · ALL n IN THE WAREHOUSE →` with real counts, link to /work; slanted belt with moving dashes; callouts `70 END OF THE BELT`, `71 NEXT SHIPMENT`; solid bottom-strip background).
  - Crates: as the prototype; 4 on the dock = the first 4 published projects in admin order; click → crate into the truck door, LOADED +1, ticket falls, next project rides down the belt; queue = all published, loops.
  - YOURS?: as the prototype (dashed, +, `START A PROJECT →`, idea text cut to ≈ 40 chars when set; → /contact).
  - Truck: as the prototype (drive off, next drives in ≈ 2.4 s, LOADED resets). **Edited:** `TRUCK nn AT THE DOCK` counts this visitor's trucks from 01 per visit, no `sample` word.
  - Tickets: as the prototype (peek 56 px, max 8 bunched ±4°, hover lift, open in the middle, TEAR OFF / click outside / Esc, focus back to the crate, slide down on a page change). No live URL → no SHIP TO row and no VISIT ↗. OPEN PROJECT zooms from the ticket cover (zoom lands in Phase 11; plain link until then).
  - Title block: all cells kept, all copy editable in a FOOTER group on the admin Machine page. **Edited:** TITLE `reysanchez.dev` (no `prototype`); DATE = the current year; the big `REY SANCHEZ` watermark cut; LINKS = email + COPY and the 44 px icon buttons from contact (GitHub, LinkedIn, X, Instagram when set).
  - REVISIONS: the last 3 commits of this site's repo (`reynaldos/portfolio-v2`, public at launch, no token), messages shown; server read cached 1 h; the table hides if the read fails.
  - REPLAY: goes to `/` (top) and runs the draw-on again, as the `replay` command.
  - Commands: `dock` (scroll to the footer), `truck` (send the truck off).
  - Phones (< 720 px): built now, one column as the prototype, 44 px targets.
  - Nothing else.
- [x] 10.2 Dock, crates, truck, conveyor queue from `getProjects()` (US-12) — `components/site/dock.tsx` + `.css` in the shell under every page (`#dock`); the queue skips projects already on the dock; truck number per visit; commands `dock truck`; social icon links and `useFit` moved to `components/site/social.tsx` and `use-fit.ts` (contact uses them)
- [x] 10.3 Manifest tickets (fixed layer, focus return to the crate) (US-12, US-16) — portal on `body`, body `inert` in the peek, open = non-modal dialog, focus on TEAR OFF; dev hooks `?dbg=tickets:<n>,open`
- [x] 10.4 Title block with links, SHEET from the pathname, REPLAY (US-12, US-07) — REVISIONS = `getRevisions()` in `lib/github.ts` (1 h; a failure is kept 15 min and hides the table; dev hook `?dbg=revs`); REPLAY off home hands a flag to the hero (`askReplay` / `takeReplay`); DATE via cached `getYear()`; FOOTER page on the admin Machine page (Dock, Manifest, Title block, Sheets); the 404 plan dock room goes to `#dock`
- [x] 10.5 Checks: 3 views, 375/1440 (one column), reduced motion (no travel, fall or tear)
- [x] 10.6 REVISIONS fix (Rey, 2026-12-04): each row at most 2 lines; the description is clamped to 2 lines with an ellipsis (full text on hover); the date stays on one line; phones hide BY and put `2h ago` under the date, so the table fits 375 px (US-12)
- [x] 10.7 Truck and belt look (Rey, 2026-12-04): canvas row V → Rey picked **V1 Cutaway**, with no labels on the truck: a box truck drawn in section, each loaded crate flies onto the tail lift and to its place in the bay (3 high, 25), roll-up door on a drum, tail lift folds up, wheels turn, body tilts, speed lines and a headlight beam on the drive-off; a powered belt on lattice legs whose motor, pulleys and lamp run only while a crate rides. Truck text cut (`NEXT SHIPMENT`, `CAPACITY`, `R.S.`, `RS FREIGHT`); the count moved to the line over the truck: `TRUCK 01 AT THE DOCK · LOADED 00 / 25`; callouts 72–74 of the board not added. Line art in `components/site/truck-art.ts` (two truck layers + belt, static SVG), states as CSS classes (US-12). Edit (Rey): the torn side wall was hard to read → cut; the bay is open in section (ribs roof to floor, the stack inside) with a solid rear post that carries the roll-up door
- [x] 10.8 LINKS (Rey, 2026-12-04): icons only: a mail icon (`mailto:`, the address as its label and title) before GitHub, LinkedIn, X, Instagram; the email text and COPY are cut from the footer (the contact page keeps them) (US-12)

**Tests:** passed, with open items · **Result:** 60/60 UI (dev, after 10.7: no truck labels, 2 truck layers + belt art, crate lands in the bay, belt motor runs and stops, LOADED in the line) + 11/11 unit; truck frames (4 loaded, lift up, door down, driving, next truck) and phone line looked at · **Last run:** 2026-12-04 · **Notes:** no DB write. `tmp-phase10-ui` headless Chrome on a dev server (port 3123, stopped after): caption, count line, 4 crates + YOURS?, SHEET on every page (about, contact, work, case, home), DATE, TITLE, no watermark, 44 px icon links; crate flight (clone), LOADED, next crate in, focus on the new crate, ticket peek 56 px with an inert body; open (dialog, focus on TEAR OFF, catcher, in view), Esc tear, focus back; 7 loads of one slot with no duplicate crate; max 8 resting; CHECKED BY → contact, tickets gone on a page change; truck (door, TRUCK 02, back at rest); `dock` and `truck` commands; idea on the crate (cut to 40); REVISIONS sample (3 rows, `pushed … ago`); REPLAY → home and the flag taken; 375 px (no sideways scroll, 44 px targets, open ticket inside the screen); reduced motion (no flight, tear at once, truck number only). `tmp-phase10-unit`: `ago()`, footer copy passes the admin schema, merge, fill lines, no `prototype` / `sample` words, GitHub API answers 404 (repo private). Screenshots in the scratchpad `phase10/` (3 views, ticket peek and open, 8 tickets, phone), looked at; compared with the prototype footer. `tsc`, `eslint`, `next build` clean. **Review:** ponytail (one-line helper inlined); a second model (Sonnet) found no crash; fixed: duplicate crates when the queue wraps, a stale project list after an unpublish (Dock is keyed by the slugs), a ticket dropped during a page change no longer erased, a GitHub failure kept 15 min not hours, `aria-modal="false"` on the open ticket. Not fixed (noted): the open ticket has no focus trap (prototype behaviour); a REPLAY flag left by a cancelled move fires on the next hero mount. **Open:** REVISIONS hidden until the repo is public (pages now revalidate every 15 min while the read fails, 1 h after); the admin FOOTER save not run (DB write); Safari and Firefox (13.5).

## Phase 11 — Map and page transitions
- [x] 11.1 **Kickoff Q&A.** Ask about:
  - belt (≈ 450 ms, page out left, belt dashes, page in right) on which links
  - zoom (≈ 480 ms cover morph) from which covers (card, inspection table, footer manifest, strip)
  - press: where else, if anywhere
  - reduced motion: 200 ms crossfade
  - map rooms: HOME machine hall (HOPPER · X-RAY · PRESS · ARM · GATE · TRAY), WORK warehouse, ABOUT operator's booth, CONTACT intake, FOOTER loading dock, RESUME records; one lamp per room + legend `LIGHT ON = YOU ARE HERE, OR THE ROOM YOU POINT AT`
  - preview panel (name, line, small drawing, GO →), touch: first tap previews, second goes; zoom into the room (≈ 500 ms) then move
  - `map` / `plant` commands

  **Kickoff answers (2026-12-07):**
  - Belt: as the prototype, on every change between main pages (top-strip nav, prompt commands, case PREV / NEXT, footer links, 404 links); top strip and prompt strip stay still; back / forward has no animation.
  - Zoom: from the hero output card OPEN CASE STUDY and the strip thumbnails, the work inspection table cover, the footer manifest OPEN PROJECT, and **new:** the project thumbnails under the About skills.
  - Press: no change (Feed It and Contact only).
  - Reduced motion: 200 ms crossfade; the map does not zoom.
  - Map open: `MAP` button in the top strip, `FLOOR PLAN` in the phone menu, `map` and `plant` commands.
  - Map copy: prototype copy as defaults, editable in a MAP group on the admin Machine page.
  - WAREHOUSE room: real count line and the covers of the first published projects (up to 8) + the dashed bay for yours.
  - RECORDS room: hidden while no résumé is on file; with one, a click opens the PDF in a new tab.
  - Lamps, floor tint, `YOU ARE HERE`, legend, doors, stairs, belt line: as the prototype; a case page counts as WAREHOUSE.
  - Preview panel, mini drawing, GO →, room button row, hint: as the prototype.
  - Move and focus: as the prototype (mouse click goes; touch first tap previews; GO zooms ≈ 500 ms then the page changes with no belt; FOOTER scrolls to `#dock`; focus on the current room, Tab trapped, Esc closes, focus back to MAP).
  - 404: keeps its own yard plan, plus an OPEN THE MAP button.
  - **Edited:** the room sketches must look more like the real page parts than the prototype drawings (no boards: build one set straight into the map, 11.6). Detail: preview level, but in the style of the real hero machine, the contact work order and the dock truck, not plain boxes.
- [x] 11.2 Belt: `transitionTypes`, `<ViewTransition>` in each `page.tsx`, anchored top strip and prompt, CSS (US-15) — `components/site/belt.tsx` (`Belt`, `BELT`); belt CSS in `globals.css` (out 200 ms, in 250 ms, `.belt-strip` runs only under `:active-view-transition-type(belt)`); case pages keyed by slug so PREV / NEXT belt; prompt and footer `router.push` carry the type; map GO and back / forward carry none. An unknown top-level URL (app 404) loads the next page fully, so no belt from there; the site 404 (`/work/<unknown>`) belts
- [x] 11.3 Zoom: shared `cover-<slug>` names, one per page (US-15) — `components/site/zoom.tsx`: the clicked cover takes the name for 1.5 s (`useZoom` / `Zoom`), so a page never has two and back does not zoom; hero card + strip, About skill thumbs, footer ticket (OPEN PROJECT drops the ticket in the same transition as the page change); work table as in 6.6. `.zoom` CSS moved to `globals.css`
- [x] 11.4 Map dialog: rooms as buttons, lamps, preview, zoom, focus return, Esc (US-14, US-16) — `components/site/map.tsx` + `map.css` (Radix dialog, full screen); `openMap()` from MAP, phone FLOOR PLAN, `map` / `plant`, 404 OPEN THE MAP; MAP copy group on the admin Machine page
- [x] 11.5 Checks: Chrome, Safari, Firefox; back/forward has no animation; reduced motion — Chrome (CDP) and Playwright WebKit (Safari engine) + Firefox 159 on the production build, 1440 and 375, 3 views. A real Safari and a real iPhone stay in 13.5 / 12.5
- [x] 11.6 Room sketches (Rey, 2026-12-07): one set, built straight into the map, in the style of the real page parts (hero machine stations, warehouse rack, booth, work order, dock and truck, records); preview detail, not plain boxes (US-14) — `components/site/plan-art.ts` (Fable). Rey's edits: round 1 too crowded → one main object per room; round 2: simpler own truck, shorter stations and hall room (450 × 250, at y 240), numbered crates instead of project thumbnails
- [ ] 11.7 **Parked to Phase 13 (Rey, 2026-12-07).** Case-page transitions in production: a link into a case page that was not fully prefetched (Partial Prefetching loads only the app shell) commits the case content after the navigation, so the belt-in and the zoom do not run (seen: case NEXT and About skill links in production; in dev the About zoom fails and the hero card zoom fails now and then). Tried and undone: `<Link prefetch>`; no `<Suspense>` on the case page; `partialPrefetching: false` together with no `<Suspense>` (still 4 prod failures). Also a dev warning: a hidden (cached) case page and the armed cover share a name (US-15)

**Tests:** passed, with open items · **Result:** 38/38 map (dev) + 19–20/22 transitions (dev, last run 19: the hero card zoom is flaky, same cause as 11.7) · **Last run:** 2026-12-07 · **Notes:** no DB write. `tmp-phase11-map` headless Chrome: MAP button, Enter opens, current room per page (home = hall, case = warehouse, 404 = none), focus on it, one YOU ARE HERE, 6 rooms with résumé, hover + list focus light the room and fill the preview, Tab trapped, Esc + focus back to MAP, `map` / `plant`, click zooms then moves, dock scrolls to the footer on the same page, reduced motion moves at once, 404 OPEN THE MAP, 3 views × 1440 / 375 no sideways scroll, phone FLOOR PLAN + focus in the map, 44 px, touch first tap previews / second goes, no page errors. `tmp-phase11-vt` (recorder of `document.activeViewTransition` animations): nav, command, case NEXT, footer, site 404 and phone menu belt (top strip still, belt strip runs); back has no belt or zoom; map GO no belt; zoom from table, hero card, footer ticket; reduced motion = 200 ms crossfade. Failed: About skill → zoom (the case content commits late, 11.7) and React's duplicate-name dev warning (11.7). Production run (before the revert): belt, back, map GO, table and hero zoom pass; case NEXT and About zoom fail (11.7); the ticket check needs the dev-only `?dbg=` hook. Screenshots in the scratchpad `phase11/` (3 views, 1440 and 375, mid-zoom, mid-belt), looked at. `tsc`, `eslint`, `next build` clean. Cross-browser: `tmp-phase11-xb` (Playwright in the scratchpad, not a project dependency) on the production build, WebKit + Firefox × 1440 / 375: 50/50 (map in 3 views, focus, Esc, GO, belt-out + belt strip, back with no belt, table → case zoom, reduced motion with no slide, no page errors); both support view transitions and types. **Open:** 11.7 (parked to Phase 13); real Safari and iPhone (12.5 / 13.5).

## Phase 12 — Phone pass
- [x] 12.1 **Kickoff Q&A** (2026-12-08/09). Rey's answers:
  - phone home: the **work bay** (round-12 `P1-Bay`), drawn with the current machine, not the old mockup art — **superseded in 12.2:** the phone runs the desktop machine itself
  - **no crank.** P2-Crank is cut: no wheel, no ◀ ▶. The machine advances on **RUN + scroll**, the same clock as the desktop
  - station chips: a passive rail only. The tool sheet on tap is cut (Rey: "not sure what u mean here")
  - carried to the phone: **Feed It** and **the line on `/work`**. OPEN PROJECT zoom is not carried; a plain link
  - menu: the **index sheet** — centred on the screen, tape on all four corners, no subtitle line, VIEW inside it under DRAWN ON. The ground behind it is a dark wash at 94 % that still carries the view's own pattern (square / isometric / coarse+fine) and fades up over 260 ms
  - phone top strip: **name + MENU only**. The clock and ATLANTA, GA come off
  - mockups: `design/proposals/round12-canvas/P1-Bay.dc.html`, `P3-Line.dc.html`; menu rounds in the session artifact
- [x] 12.2 The phone hero is **the desktop machine, smaller** (US-17)
  - First built as a separate DOM "work bay" (`lib/machine/bay.ts`). **Rey rejected it** (2026-12-09: "the machine is supposed to look just like desktop, an almost 1 for 1 smaller copy"). The bay, its text and its test are deleted
  - the real line now runs at every width: `<Hero>` has no phone/desktop split and no `wide` state; the ResizeObserver reframes it. The line's own small mode (under 600 px) does the framing
  - Rey's follow-ups: **never static**, and the framing tuned twice (three stations was too far out). Narrow screens now show **the station at work whole, with half of the one before and half of the one after** (1200 world units across, `SW / 1200`; was `0.62`, one station). They **never settle** into the still title, so the endless line keeps going (desktop still settles)
  - the band sits low (`0.82` of the free height) so the balloon leaders fill the space above, and on a phone the stage stops **above the output strip** (which runs full width there), so a short screen like the iPhone SE does not run the machine into it
  - **the name block is centred** on the phone (horizontally, and about 14 % down the screen), not pinned top left; title `clamp(30px, 9.2vw, 42px)`, role 14 px, intro 15 px (Rey, from his iPhone)
  - **the intro runs on the phone too**: the wide view shows stations 10 to 30 (the whole line would be 46 px tall there), then pushes in. It never ran in dev on any screen: under StrictMode the first unmount saved T = 0, so the second mount was not a first visit. A save at T = 0 is now skipped
  - **each number stands on its station** on the phone (as in 3D and settled; leader 40 px), and the readout stands **centred above it** — beside it does not fit at 390 px, and the old `width − 250` clamp dragged it over the number
  - **no output box** on the phone: it keeps its place at zero height and hidden, because the card flies into its thumbs and the readout measures it; its links stay in the HTML. That uncovered the line's own station mini-map (10 to 60), kept as the station rail
  - the project card is 250 px on the phone (was 292)
  - **the intro was laggy on Rey's iPhone; fixed at the cause.** The visible machine is itself a `<use>` copy of one master drawing, and Safari re-clones a copy whenever anything inside the master changes. The old draw-on wrote 4 inherited CSS variables on all 26 drawing slots every frame, so Safari re-cloned and redrew the whole machine every frame (Chrome takes a fast path, which hid it on desktop). The draw-on now runs as CSS animations: each slot gets its start time once (`--vd`), same timing as before (pen 0–.45 s, fill .34–.6 s, details .49–.75 s); `?dbg=draw:<0..1>` still holds it (paused, wound on by `--vo`). The DETAIL loupe, a second full clone that is invisible on phones, now links to the machine only while it is open. Measured in WebKit (Playwright 1.65.2, in the scratchpad only) at 390 × 844: draw-on 20 → 35 fps (p95 65–72 → 33–36 ms), push-in 21 → 26, running 22 → 27. Headless WebKit paints in software, so it reads about 2× slower than the phone (it showed 22 fps for the running view Rey called fine). **Open:** the push-in (the scale animating) is still the heaviest phase: every scale change makes Safari redo every non-scaling stroke. Next step if it still stutters on the phone: draw the machine in view as the master itself, not a copy (a structural change in `line.ts`)
  - the machine's clickable parts keep a 44 px tap area at that scale (an `::after` catcher centred on each part)
  - Feed It and the 3D button are off on the phone; RUN stays (44 px)
- [x] 12.3a **Cut.** Feed It stays hidden on the phone (Rey, 2026-12-09: "feed it can be hidden on phone thats fine")
- [x] 12.3 The rack on `/work` (US-17)
  - Rey picked the **rack** over the build line (round-2 mockups): the parts table read messy at 390 px. One bay per row between two posts: number, cover, name, type, shipped lamp. Six on screen at once, the same rack metaphor as the desktop
  - server HTML, so it works with no JS; the open bay ends it and goes to the work order; experiments get their own group so nothing is lost with the table hidden
  - the desktop island and the parts table (with its filters) are both off under 721 px — Rey: filters stay hidden
- [x] 12.4 The index-sheet menu, the name + MENU top strip, and the one-column pass (US-17)
  - the menu is the index sheet: centred, tape on four corners, `INDEX OF FIGURES`, rows HOME / WORK / ABOUT / CONTACT / RESUME with each page's real figure number, the current page reading HERE, then the three-way VIEW switch under DRAWN ON. **No FLOOR PLAN row** (Rey). The ground behind it is solid and still carries the view's own pattern
  - the phone strip is the name and a menu icon only (three lines in a 44 px target, no box, so it sits centred in the bar and its lines meet the gutter; Rey: an icon, not the word); the clock, the city and the desktop nav come off
  - **44 px is now one global rule** (`.bt` on phones) instead of a line in each page's CSS, so a new button cannot miss it
- [x] 12.5 Checks at 375 and 390 px in 3 views (real iPhone in Safari is still Rey's, see 13.5)

**Tests (12.2):** passed · **Result:** 50/50 UI (dev) · **Last run:** 2026-12-09 · **Notes:** no DB write. `tmp-phase12-ui` headless Chrome: at 390 the line's own SVG mounts in small mode and **draws the same number of shapes as the desktop**, so it is the same machine and not a cut-down one; it runs by itself; RUN pauses it and the readout holds; scroll still drives it while paused; every station from 10 to 50 draws whole with no sideways drag and reads its own step; **at T = 1.4 and 2.6 it does not settle**, and scrolled past the first project it is still running (checked on its second lap); the same check at 1440 still settles, so the check means something; the jam banner and its button work; all 3 views; every hero target is 44 px at 375; reduced motion opens paused and part built; one `<h1>`; no page errors. Screenshots in the scratchpad `phase12/`, looked at against the desktop line. `tsc`, `eslint`, `next build` clean.

**Tests (12.3–12.5):** passed · **Result:** 67/67 rack + menu, 144/144 sweep (dev) · **Last run:** 2026-12-09 · **Notes:** no DB write. `tmp-phase12-nav`: the rack shows at 390 and 375 with the table, the filters and the desktop island all off; every project on the page is in the rack (checked against the page's own links, so a project cannot go missing); the open bay goes to /contact with its lamp off and no cover; MENU opens the index sheet with four tapes, the right five rows, the right figure numbers, HERE on the page you are on and no FLOOR PLAN row; the ground is solid and patterned; the VIEW switch changes the view and the sheet stays open; Esc closes it and focus returns to MENU; a row navigates and closes it; 1440 keeps the desktop island, nav and VIEW toggle. `tmp-phase12-sweep`: 6 pages (home, work, about, contact, 404, a case) × 375 and 390 × 3 views = 144 checks for real sideways drag, cut-off text and page errors. **Tap targets are now measured by where a thumb lands**, not by the painted box, so the project's `::after` catchers count. Screenshots in the scratchpad `phase12nav/` and `phase12sweep/`, looked at. `tsc`, `eslint`, `next build` clean. **Fixed during the run:** the phone rack never showed because its media query sat above the base rule (same specificity, so `display:none` won); the menu ground let the page read through at 94 %, now solid; the 404 dragged 5 px sideways because the "you are here" ping ring had no clearance; About spec links were 20 px tall. **Open, for 13.3/13.4:** the About callouts (24 px) sit under the portrait image and the Case station labels (32 px) sit under the WebGL canvas, so neither can be grown with a catcher — both need the drawing's stacking reworked, and the Case labels also clip at the right edge on a phone. All three predate this phase.

## Phase 13 — Fallbacks, accessibility, performance audit
- [ ] 13.1 No-WebGL pass on every page (`?dbg=nogl` in dev and a browser with WebGL off) (US-18)
- [ ] 13.2 Reduced-motion pass on every page (US-18)
- [ ] 13.3 Keyboard pass and VoiceOver pass: all copy in HTML, focus order, visible focus, dialogs, live regions (US-16)
- [ ] 13.4 axe clean on each public page, phone and desktop, and on the admin pages (US-16)
- [ ] 13.5 Safari, Firefox, Chrome at 375 and 1440 in 3 views; real iPad for the sticky hero (US-03)
- [ ] 13.6 Lighthouse mobile on `/`, `/work`, one `/work/[slug]`: LCP < 2.0 s, CLS < 0.05, first-load JS < 200 KB; 60 fps check in the Performance panel (all)
- [ ] 13.7 `/impeccable audit` on the production build; fix the findings Rey approves (all)
- [ ] 13.8 **Back to the hero 3D view** (Rey, 2026-11-20: "still needs some work", parked until the end). Kickoff Q&A with Rey on what to change (walk his lab reference shots against ours: hatched sides, framing, settled-3D tilt, idle motions that are still static in 3D, re-raster hitch on a view change). Then the open Phase 5 checks: 5.6 real-Chrome session (60 fps, no flicker while dragging) and 5.7 Safari and Firefox (US-06, US-18)

**Tests:** not run · **Result:** — · **Last run:** — · **Notes:** —

## Phase 13b — Live parts (from kickoff 3.1)
- [ ] 13b.1 Planned SQL: `Admin.onlineAt`, `Viewer` (tab id, seen at), `PromptLine` (line, page, tab id, found, time), `Command` (name, reply, link) (US-07)
- [ ] 13b.2 ONLINE lamp: `/api/presence` with a secret key + SwiftBar plugin script for Rey's Mac; OFF SHIFT after 5 min with no ping (US-01)
  - v1 done (2026-12-14): top strip lamp from a schedule, ONLINE Mon–Fri 9–5 New York time, else OFF SHIFT (`onShift` in `components/site/clock.tsx`). The ping replaces it.
- [ ] 13b.3 Others viewing: heartbeat from each visible tab, own and admin tabs not counted, hidden at 0, bottom row right (US-01)
- [ ] 13b.4 Prompt log (every typed line saved) + admin "Prompt log" page (top commands, not-found lines) (US-07)
- [ ] 13b.5 Admin "Commands" page: text commands (name → reply and/or link), built-in names blocked, `updateTag('commands')` (US-07)
- [ ] 13b.6 Rey runs: the planned SQL, `PRESENCE_KEY`, SwiftBar install

**Tests:** not run · **Result:** — · **Last run:** — · **Notes:** —

## Phase 14 — Launch
- [ ] 14.1 Metadata per page, share images (project covers; a hero screenshot for `/`), `sitemap.ts`, `robots.ts`, `llms.txt`, JSON-LD (US-24)
- [ ] 14.2 Real content: years, types, roles, case text, résumé, portrait, featured pick; replace seed covers with R2 uploads; delete `public/seed/`. Check: no `[FPO` text on any public page (all)
- [ ] 14.3 Rey runs: Vercel project, env vars (incl. `ADMIN_PASSWORD_HASH`, `SESSION_SECRET`), Neon integration, R2 custom domain, EmailJS template, Turnstile domain
- [ ] 14.4 Rey runs (DNS is in Vercel, domain registered at Squarespace): add `v1.reysanchez.dev` to the v1 project first and check it, then move `reysanchez.dev` and `www` to the v2 project; check old v1 links
- [ ] 14.5 Lighthouse and the full flow checks on production: add a project in admin and see it with no deploy; filter by stack; send a work order; keyboard path from home to a project to contact (all)

**Tests:** not run · **Result:** — · **Last run:** — · **Notes:** —

---

## Blocked on Rey
- Kickoff answers before each phase (2–12), with the interactables register (ARCHITECTURE §8): every row confirmed, edited or cut, including the loader, git status, the viewing count and the prompt commands.
- Real project data and case-study text to replace the `[FPO …]` seed data (in the admin, any time before 14.2).
- Unique env values for this site (Neon, R2, EmailJS, Turnstile, Vercel) when their phase needs them.
- The real-Chrome 3D session (5.6).
- DNS move at launch (14.4).

## Later (scoped during dev)
- AI feature (non-chatbot): collect ideas in the §8 register as they come up; write a short scope before launch.
- Phone number unlock egg.
- Sound (opt-in).
- Patent sheet DOWNLOAD PNG: review what the file looks like and contains (kickoff 4.1).
- Hopper loader (round 12 Loader D), if wanted after launch (kickoff 4.1).
