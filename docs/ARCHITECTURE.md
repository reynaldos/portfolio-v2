# Architecture — reysanchez.dev v2

Date: 2026-11-19
Related: [GAMEPLAN.md](GAMEPLAN.md) (build order and progress) · [creative brief](../design/creative-brief.md) · [product brief](../design/00-brief.md)
Design reference:
- Hero: Machine Hero Lab, variation D "Tour, then title", https://claude.ai/artifact/B1fociUjKhHmQkzAQuVAhA. Source `design/proposals/hero-lab/` (`js/lab.js` shell, `js/vc.js` C and D, `css/lab.css`, `css/vc.css`, `BRIEF.md`).
- Pages: Machine Prototype, https://claude.ai/artifact/FvxqgRUCJmtJVziKKqXupW. Source `design/proposals/prototype-v1/` (`BRIEF.md` is the module contract). Its box-model hero (`machine.js`, `home.js`) is replaced by hero D.

Both are design references. Port their behaviour, numbers and drawing code. Do not port the hash router, the `RS` / `HL` globals, the three.js r128 CDN script, or the CSS 3D view of C/D.

Next.js facts below come from `cindy_portfolio/node_modules/next/dist/docs/` (16.4): view transitions guide, `cacheComponents` (Activity), `updateTag`, proxy, `next/font`, lazy loading, `Link` `transitionTypes`.

---

## 1. Decisions at a glance

| Area | Decision | Why |
|---|---|---|
| Framework | Fresh Next.js 16.4.5 App Router app in the repo root, TypeScript, no `src/`, `cacheComponents: true`. `design/` stays where it is | Same stack as Cindy. Rey knows it. |
| Styling | Tailwind v4. The three view token sets live on `:root[data-view]` in `globals.css`; `@theme inline` maps them to utilities. Shared classes (`.pt .bt .lbl .co .stamp .lamp .warn .chip .field .tape`) are ported from `site.css` / `lab.css` | One token source. Every part repaints when the view changes. |
| Views | Blueprint (default), paper, cutting mat. Saved in `localStorage`. An inline script in `<head>` sets `data-view` before first paint. A view change animates through `document.startViewTransition` (style picked in kickoff 3.1); plain swap without the API or with reduced motion | No flash. No cookie, so pages stay static. One native snapshot covers HTML, SVG and canvas. |
| Hero | Variation D, 2D SVG side elevation. Ported from `vc.js` to plain TS modules in `lib/machine/`, driven by one rAF loop. React renders only the HTML overlays and the copy | The draw code stays imperative. No React render per frame. First-second hook works with no WebGL. |
| Hero 3D view | Rebuilt in three.js on the shared WebGL canvas. Loaded only when the visitor presses VIEW IN 3D | The CSS 3D view flickers in Rey's Chrome. three.js is never in first-load JS. |
| WebGL | ONE canvas for the site (`lib/gl/kit.ts`, port of `kit3d.js`). Users: hero 3D view, case study layers. `import('three')` inside the kit, after first paint | One context, one renderer, one place for token colours and DPR limits. |
| Page transitions | Belt = `Link` `transitionTypes={['belt']}` + `<ViewTransition>` in each `page.tsx`. Zoom = shared-element morph (`name="cover-<slug>"`). Press = a client overlay with Web Animations (not a navigation) | Next 16 navigations are React transitions, so `<ViewTransition>` works with no page clone. Cindy uses the same pattern. |
| Phone (≤ 720 px) | Same routes. `/` mounts the work bay + thumb crank (`mobile.js`) in the hero stage; `/work` mounts "the line". Other pages are one-column CSS | One URL per page. Desktop and phone share the clock and the data. |
| Shared visitor state | `lib/state.ts`: `idea`, `order` in a small store saved to `sessionStorage` | The fed idea follows the visitor to work, contact and the footer, as in the prototype. |
| Prompt and eggs | `lib/prompt.ts` command registry; the strip lives in the site layout; pages add commands in an effect and remove them on cleanup | The commands of a page exist only while that page shows. |
| Data | Neon Postgres + Prisma 7, same client setup as Cindy | Small data, low traffic. |
| Images and files | Cloudflare R2, presigned PUT from the admin (Cindy's `lib/r2.ts`) | No egress fees. No file passes through Vercel. |
| Rendering | Static shells, `'use cache'` reads with `cacheTag`, `updateTag` after each admin save | Pages come from the CDN; Rey's edits show at once. |
| Admin auth | Cindy's single password: scrypt hash in an env var, HMAC cookie, `proxy.ts` + `requireAdmin()` | Proven, no auth service, no new package. |
| Contact | Cindy's server action: zod, honeypot, 3 s time trap, Turnstile, rate limit, save, EmailJS. Returns the work-order number | Message is saved before the email goes. |
| Reorder | dnd-kit drag everywhere in the admin (`components/admin/sortable.tsx`): lists, chips, media, case sections; no arrow buttons | Rey's preferred tool, already written. |
| Tests | Temporary `.tsx` scripts run with `tsx`: pure modules (clock, poses, layouts, zod schemas) and headless Chrome screenshots with `?dbg=` hooks | Rey's rule. The engine stays testable because state → pose is pure. |

Rejected:
- **Porting the CSS 3D zoom view of C/D.** It flickers and stutters in Rey's Chrome on Mac (hero-lab `BRIEF.md`, Known issues).
- **Rewriting the machine as React components per frame.** About 3 000 SVG nodes and 30+ springs at 60 fps. React reconciliation per frame costs too much and adds nothing.
- **react-three-fiber, GSAP, Framer Motion.** The prototype already has the maths. Each adds bundle weight and a second way to animate.
- **A loader that blocks the page for a fixed time.** If a loader ships (open question 11), it shows only real loads, is short, runs once per session, and never hides the HTML copy from the LCP measure.

---

## 2. Data model (Prisma)

```prisma
model Profile {               // one row, id = 1
  id           Int      @id @default(1)
  name         String               // Rey Sanchez
  role         String               // SOFTWARE ENGINEER (hero role line)
  intro        String               // hero line under the name
  location     String               // open question 1
  timezone     String   @default("America/New_York")
  availability String
  education    String               // B.Eng. Computer Science, University of South Florida
  bio          String   @db.Text    // About: the longest bio only
  bioShort     String               // meta description, llms.txt
  taglines     String[]             // warning labels, portrait notes, footer, prompt (ordered)
  skills       String[]             // the 8 LIGHT UP BY TECH chips and the about gauges (ordered)
  email        String
  phone        String?              // stored, not shown at launch (unlock egg later, §8)
  githubUrl    String?
  linkedinUrl  String?
  xUrl         String?
  instagramUrl String?
  portraitKey  String?
  portraitAlt  String?
  resumeKey    String?
  updatedAt    DateTime @updatedAt
}

model Project {
  id         String         @id @default(cuid())
  slug       String         @unique
  title      String
  subtitle   String                  // one line
  summary    String         @db.Text // 1–3 sentences; also case layer 10 IDEA
  type       ProjectType
  role       String?
  company    String?
  yearStart  Int?
  yearEnd    Int?                    // empty = ongoing
  stack      String[]                // ordered; stack[0] = main framework (STACK grouping)
  liveUrl    String?
  repoUrl    String?
  linkStatus LinkStatus     @default(live)
  proof      String[]                // real numbers only
  coverKey   String                  // R2 key; a value that starts with "/" is a public file (seed only)
  coverAlt   String
  designNote String?                 // case layer 20 DESIGN
  testNote   String?                 // case layer 40 TEST: one bug, limit or trade-off
  sections   Json?                   // [{ kind, heading, body, mediaKey?, mediaAlt? }]
  featured   Int?           @unique  // 1–4: the hero line and the output strip
  status     PubStatus      @default(draft)
  sortOrder  Int            @default(0)
  media      ProjectMedia[]
  createdAt  DateTime       @default(now())
  updatedAt  DateTime       @updatedAt

  @@index([status, sortOrder])
}

model ProjectMedia {
  id        String    @id @default(cuid())
  projectId String
  project   Project   @relation(fields: [projectId], references: [id], onDelete: Cascade)
  key       String                   // R2 key
  alt       String
  kind      MediaKind                // image | video (short muted loop)
  sortOrder Int

  @@index([projectId, sortOrder])
}

model ContactSubmission {
  id        String      @id @default(cuid())
  no        Int         @unique @default(autoincrement()) // WO-0026 on the punch ticket
  name      String
  email     String
  jobType   String                   // NEW BUILD | FIX OR IMPROVE | DESIGN + BUILD | JUST A QUESTION
  message   String      @db.Text
  idea      String?                  // the idea fed to the machine, if any
  ipHash    String
  emailSent Boolean     @default(false)
  status    InboxStatus @default(new)
  createdAt DateTime    @default(now())

  @@index([status, createdAt])
}

model Admin {                  // one row, id = 1; created by the password screen
  id             Int      @id @default(1)
  passwordHash   String?            // empty = ADMIN_PASSWORD_HASH from the env
  sessionVersion Int      @default(0) // in the cookie; a bump logs every session out
  updatedAt      DateTime @updatedAt
}

model LoginAttempt {           // as Cindy
  id        String   @id @default(cuid())
  ipHash    String
  ok        Boolean
  createdAt DateTime @default(now())

  @@index([ipHash, createdAt])
}

enum ProjectType { client work personal experiment }
enum LinkStatus  { live archived offline }
enum MediaKind   { image video }
enum PubStatus   { draft published }
enum InboxStatus { new read archived }
```

Notes:
- A minimal project (title, subtitle, summary, stack, cover) is complete. Every page renders it with no empty boxes.
- Case `sections.kind` is one of `problem`, `role`, `approach`, `decisions`, `result`, `change` (00-brief §3). 2 sections or 6 must both look finished.
- Dropped from the 00-brief model: `livePreview` (the edge case already falls back to the cover) and `StackTag` (`stack String[]` with a bank of distinct values, Cindy's `skills` pattern, covers filters and grouping).
- No `User` table. Schema changes after the first migration go to `prisma/postgres/migrations/planned/` as one-line SQL (Cindy's format). Rey runs every migration and the seed.

---

## 3. Routes and folders

| Route | Screen | Prototype source |
|---|---|---|
| `/` | Hero D, output strip of featured work, footer | `#home` (hero-lab D replaces `home.js` + `machine.js`) |
| `/work` | Warehouse: rack, crane, rotary switch, tech chips, inspection table, parts list | `#work` (`work.js`) |
| `/work/[slug]` | Case study: cover, five layers, panels, parts list, written sections, prev/next | `#p-<id>` (`case.js`) |
| `/about` | Operator's manual: portrait taken apart by scroll, peel notes, specs, warnings, gauges | `#about` (`about.js`) |
| `/contact` | Work order, capsule and tube, punch ticket | `#contact` (`contact.js`) |
| `not-found.tsx` | 404: the visitor in the yard outside the floor plan, rooms as links (board N4-Plan) | round-12 canvas |
| Footer | Loading dock and title block, below every page (site layout) | `#foot` (`footer.js`) |
| Map | Floor-plan dialog in the site layout (MAP button, `map` command) | `#plant` (`plant.js`) |
| Résumé | A link to the R2 PDF (opens in a new tab) | `RS.resume()` sheet |
| `/admin/*` | Admin panel (section 9) | none |
| `#phone` preview | Dropped. It was a desktop preview of the phone layouts | `mobile.js` view `phone` |

```
app/
  layout.tsx                 <html data-view>, fonts, inline view script, root metadata
  globals.css                tokens for 3 views, shared classes, view-transition CSS, mat decals
  not-found.tsx
  (site)/
    layout.tsx               mat layer, top strip, {children}, footer, prompt strip, map, press layer, GL host
    page.tsx                 home: featured from DB → <Hero>
    work/page.tsx  work/[slug]/page.tsx (generateStaticParams)  about/page.tsx  contact/page.tsx  not-found.tsx
  admin/
    login/page.tsx
    (panel)/layout.tsx       requireAdmin() under Suspense, admin nav
    (panel)/…                page.tsx (redirect to projects; new orders in Phase 9), profile/, projects/ (list + create, [id]/), password/, inbox/
  sitemap.ts  robots.ts  llms.txt/route.ts  opengraph-image.png
components/
  site/                      top-strip, view-toggle, clock, prompt, map, dock/ (footer), title-block
  hero/                      hero (mount + overlays), card, patent, bay (phone);  work/  case/  about/  contact/
  fx/press.tsx               the press overlay
  admin/                     fields, login-form, order-dialog (order + featured), sortable, case-preview, profile-form, project-form, password-form, nav
  ui/                        shadcn parts restyled on the site tokens: input, textarea, select, dialog, label
  seo/json-ld.tsx
lib/
  db.ts  data.ts  site.ts  admin-schemas.ts  seo.ts  session.ts  auth.ts  human.ts  r2.ts  state.ts  prompt.ts
  actions/                   auth, upload, profile, projects, contact, inbox
  machine/                   clock, math, line-pose, line-draw, line, line3d, patent, bay
  gl/kit.ts
prisma/  schema.prisma  seed.ts (never staged)  postgres/migrations/planned/
scripts/hash-password.ts
proxy.ts
public/seed/*.jpg            dev covers from design/proposals/assets (removed at launch)
```

Next.js 16 notes:
- `proxy.ts` (not middleware) runs on Node. `params` is async.
- With `cacheComponents`, a page you leave is kept in a hidden `<Activity>`: its state stays, its effects are cleaned up, and they run again when you come back. So every rAF loop, listener and canvas mount starts in an effect and stops in its cleanup. The hero clock lives in a ref, so the machine is where the visitor left it.

---

## 4. Rendering, caching and performance

### Cache plan

| Read | Tags | Invalidated by |
|---|---|---|
| `getProfile()` | `profile` | Profile save |
| `getFeatured()` (1–4), `getProjects()` (published, by `sortOrder`), `getProject(slug)` (+ prev/next) | `projects` | Any project, order or featured save |

- Every read uses `'use cache'` + `cacheLife('max')` + `cacheTag`. Admin actions call `updateTag` (Server Actions only). One `projects` tag is enough at 50 projects.
- Admin pages read without cache, inside `<Suspense>`.
- The public layout reads profile and projects (cached) for the top strip, footer queue and map.

### Performance budget (public pages)

| Metric | Target |
|---|---|
| LCP, mid phone on 4G | under 2.0 s |
| CLS | under 0.05 |
| First-load JS per route | under 200 KB gzip (React 19 + Next runtime ≈ 110 KB; hero engine estimate ≈ 25–30 KB) |
| three.js bytes before first paint | 0 |
| Frame rate | 60 fps on a mid laptop and a phone |
| Hero main-thread work per frame | under 4 ms on a mid laptop |

How we hit it:
- All copy is server HTML: name, role, intro, featured projects (links), project lists, bios, specs. The SVG and the canvas are `aria-hidden` decoration.
- LCP is the `<h1>` on `/`, the cover `<img>` in the `data-hero` box on `/work/[slug]`. Fonts use `next/font` with `display: swap`.
- The hero stage and every fitbox drawing get their size from CSS, so a mount causes no layout shift.
- The engine builds its SVG once (string builders as in `vc.js`), then writes only changed attributes. It skips drawing when the tab is hidden or the hero is off screen; the clock still counts.
- Covers in SVG `<image>` and WebGL textures use `getImageProps()` URLs (the same image optimizer as `next/image`).
- `vc.js` is 27 KB gzip with its CSS 3D room. The port drops the room, the faces and the fog, so the 2D engine is smaller. Measure in 4.10.

---

## 5. The machine engine

### Split

| Layer | Owns | Files |
|---|---|---|
| Clock (pure + small object) | `T = scrollT + autoT`, `derive()` → `st = { T, k, f, done, loop, step, speed, card, idea, halt }`, feed / back / halt / fix / pause / seek. Port of `lab.js` lines 48–65, 67–83, 206–212, 416–438 | `lib/machine/clock.ts` |
| Poses (pure) | Everything that matters as a pure function of `st`: `sheetPose`, `travelX`, `carrierS`, `loopPose`, `camT`, tool angles, slider-crank, drag-chain links, the settle target, station step, card tray rect | `lib/machine/line-pose.ts` |
| Drawing (imperative) | SVG string builders (stations, conveyor, layers, mini-map, gear units), mount, `frame(st, dt)` with springs on top of the poses, draw-on, `resize`, `theme`, hit buttons | `lib/machine/line-draw.ts`, `lib/machine/line.ts` |
| Shell UI (React) | Name block, readout, output strip, project card (KEEP, ×, NEXT UP), patent sheet, stop banner, control bar (Feed It, hint, Pause, VIEW IN 3D), visually hidden description of the figure | `components/hero/*` |
| 3D view | three.js scene of the same line, same poses | `lib/machine/line3d.ts` + `lib/gl/kit.ts` |
| Patent PNG | `drawFig`, `patSheet`, download | `lib/machine/patent.ts` (dynamic import on first feed) |

### One loop

`components/hero/hero.tsx` (client) mounts in an effect:
1. `clock = createClock({ n: P.length, rate: 0.75 })` (kept in a ref).
2. `line = mountLine(stageEl, { P, settle: true, ui })`.
3. One `requestAnimationFrame` loop: `clock.tick(dt, scrollT())` → `chrome(dt)` (card, readout, patent, name block) → `line.frame(st, dt)` → `line3d?.frame(st, dt)`.
4. Cleanup (also run when Activity hides the page) cancels the loop, removes listeners and destroys the SVG.

`ui` replaces the `HL` shell calls with the same names, so `vc.js` ports almost line for line: `ui.zone()`, `ui.readAt(x, y)`, `ui.trayAt(x, y, w)`, `ui.ideaAt(x, y, w)`, `ui.patZone(...)`, `ui.who(k, y)`, `ui.openCard(i)`, `ui.quiet(v)`, `ui.reduce()`, `ui.view()`. Each one writes `style.transform` or `textContent` on a React-rendered node, only when the value changed.

React re-renders only on discrete events through `useSyncExternalStore(clock.subscribe)`: card project changes, kept/closed, idea filed, halt on/off, 3D on/off. Positions never go through React state.

### State → picture rule

- `st` is the only input. Scroll and the crank scrub it both ways, so every position that matters comes from `line-pose.ts`. Springs, overshoot, swing and shake follow those targets and must settle.
- Draw-on: `drawT` counts frame time from mount. The clock holds for 1.7 s of frame time (lab `DRAW_S`). Reduced motion: no draw-on.
- Tour: the camera follows the sheet (`camT`). The endless line wraps by one period `PER = 4400` with no visible jump.
- Settle (D): target `s = 1` when `st.T >= 0.93 && st.idea == null && !view3d`, else 0. Eased about 1.2 s (none with reduced motion). At `s = 1` the camera is still, the line is 94 % of the width at the bottom, its floor 16 px above the output strip, and `ui.who(s, whoY)` centres the name. A scroll back, a fed idea or the 3D view gives the tour back.
- Reduced motion: no springs, no idle motion, no draw-on. Default (kickoff 4.1): the settled title view with a still camera, paused; Play or scroll runs the machine in place.

### Project data → machine

- `app/(site)/page.tsx` (server) reads `getFeatured()` and maps it to `MachineProject = { n, slug, name, line, stack, type, cover, alt }` (cover = `getImageProps` URL at 640 px). It passes the list and the profile copy to `<Hero>`.
- `N = P.length` (1–4). The tray has 4 slots, so nothing else changes. With 0 featured, the hero uses the first 4 published projects; with 0 published, the line runs blank sheets and the strip shows its empty state.
- OPEN CASE STUDY and the strip thumbnails are `<Link href="/work/<slug>">` with the zoom morph.

### The 3D view (rebuild)

- Pressing VIEW IN 3D calls `kit.ensure()` (dynamic `import('three')`, WebGL check) and `import('./line3d')`. The button is hidden when WebGL is not available.
- The look is the lab D 3D view (the side-view art turned in space), not a new model. The middle and back layers of the live SVG are rasterised once into tiles (again on a view change or a halt); each moving part is its own textured plane, taken from the SVG by `data-k`, driven by the same poses; thickness is a shader version of the lab's drop-shadow chain; box faces, floor and wall grids, a light pool and fog as in the lab. The camera copies the lab's CSS 3D (perspective 1250 px about the floor line), so at z = 0 it matches the 2D drawing. Under 100 draw calls.
- Sheet, tools and camera lean use the same `line-pose.ts` values as the 2D view. The sheet uses a canvas texture with the cover.
- Controls (kickoff 5.1): drag orbits (limits as `vc.js` `OBY`) and eases back ≈ 2.5 s after release; no zoom steps, RESET VIEW or keys. Raycast for sheet click, gear covers and hover outline. DPR at most 2. It renders only while the 3D view shows. three.js changed since r128 (colour management, light units, `BufferGeometryUtils` names): retune lights, do not copy r128 numbers.
- Test in a real Chrome window with Rey (GAMEPLAN 5.6). Headless Chrome did not show the old flicker, so a headless pass proves nothing here.

### The shared WebGL canvas (`lib/gl/kit.ts`)

- Port of `kit3d.js`: one canvas made with `document.createElement` (not by React). `mount(host, scene)` appends it to the host div; `release(scene)` removes it. Materials read `--p-*` tokens and repaint on a view change.
- `ensure()` imports three.js on first use, after first paint (`requestIdleCallback`, `setTimeout` fallback). It sets `ok = false` when WebGL fails; every caller has a 2D path.

### Phone

- `lib/machine/bay.ts` ports `mobile.js` home: the work bay (product in the centre, tools come to it) and the thumb crank. It uses the same clock; crank turns replace `scrollT`. DOM and CSS only, no WebGL.
- `components/hero/hero.tsx` picks the engine at mount with `matchMedia('(max-width: 720px)')`. The stage size comes from CSS, so the switch causes no layout shift.

**Debug hooks:** `?dbg=` keys from the lab (`T`, `theme`, `idea`, `halt`, `settle`, `draw`, `zoom`, `cover`, `auto`) are parsed only when `NODE_ENV !== 'production'`. Test scripts use them to hold a state for a screenshot.

---

## 6. Page transitions

| Prototype fx | Next 16 build |
|---|---|
| `belt` (≈ 450 ms) | Main links carry `transitionTypes={['belt']}`. Each `page.tsx` wraps its content in `<ViewTransition enter={{ belt: 'belt-in', default: 'none' }} exit={{ belt: 'belt-out', default: 'none' }} default="none">`. CSS slides the old page out to the left and the new one in from the right. The top strip and the prompt strip have a `viewTransitionName` and do not move. The belt-dash strip shows only under `:active-view-transition-type(belt)`; if Safari does not run it, drop the strip and keep the slide |
| `zoom` (≈ 480 ms) | Shared element: the clicked cover (card picture, inspection-table cover, footer manifest) and the case `data-hero` box are each wrapped in `<ViewTransition name={`cover-${slug}`} share="zoom" default="none">`. One element per name on a page. Case pages are prerendered and cached, so the pair forms in one commit |
| `press` (≈ 1.5 s) | Not a navigation. `components/fx/press.tsx` ports `fx.press` (Web Animations, `cover` callback, timeout so it always ends). Used by Feed It and Contact |
| Map GO | The plan zooms into the room (CSS transform, 500 ms), then `router.push(href)` with no type |
| Reduced motion | CSS media query: all view-transition groups become a 200 ms crossfade; press shows the stamp 600 ms with no movement |
| Browser back / forward | No type, so no animation (`default: 'none'`) |

---

## 7. Views (blueprint, paper, mat)

- `globals.css`: `:root` = blueprint tokens; `:root[data-view="pp"]`, `:root[data-view="mt"]` override. Tokens: `--bg --bg2 --fill --ink --dim --spot --onspot --ok --bad --grid --grid2` and part tokens `--p-fill --p-bg2 --p-ink --p-dim --p-spot --p-ok --p-onspot --p-grid --p-sh --p-shadow`. Values copied from `lab.css` lines 2–9.
- `.pt` swaps page tokens for part tokens (paper cut-out on the mat, line art on blueprint and paper). The mat decals (rulers, diagonals, angle fan) are a fixed `#mat` layer in the site layout, shown only in `mt`.
- `app/layout.tsx` has an inline script before any CSS paint: read `localStorage['rs-view']`, set `document.documentElement.dataset.view`. `<html suppressHydrationWarning>`.
- The VIEW button and the `view` command set the attribute, save it and fire one `view` event. SVG and canvas code re-read tokens with `getComputedStyle` on that event (the `theme()` hook of the engine).

---

## 8. Interactables register

Every easter egg, interaction and small live detail is listed here. Small details count: status lines, counters, pills, prompt commands, hover and click reactions. Nothing on this list is built until Rey confirms, edits or cuts it in the phase kickoff. The kickoff updates the Status column: `to check` → `confirmed` / `edited: <what>` / `cut`. A new idea from Rey is added as a new row.

| Item | Where | Kickoff | Status |
|---|---|---|---|
| View change animation (blueprint ↔ paper ↔ mat), new | site | 3.1 | edited: Transition C "plot" (1.6 s soft-eased sweep, tag `70 · PLOTTING <VIEW>`, grey → colour by 2.0 s); VIEW word is a slot reel (≈ 600 ms); reduced motion instant |
| "Currently viewing" pill (`14 viewing now`, sample in the prototype) | top strip | 3.1 | edited: real, counts others only, hidden at 0, bottom row right; Phase 13b |
| ONLINE lamp + live clock + `ATLANTA, GA` | top strip, contact | 3.1, 9.1 | edited: clock + place now; lamp real from Rey's Mac (SwiftBar toggle, ping every 2 min, OFF SHIFT after 5 min), Phase 13b |
| Git status (time since last push, +/− lines, branch, short hash; never commit messages), sample in the prototype | top strip / prompt / footer REVISIONS | 3.1, 10.1 | edited: real with a read-only token, private names masked; footer REVISIONS (10.1) = last 3 commits of this site's public repo, messages shown |
| Command-line bar: `rey@machine %`, `type help`, Tab complete, typo help, output style, hidden on phones | site | 3.1 | confirmed + ↑/↓ history, `/` focus; one-line output, panel for multi-line; every line saved + admin log (13b) |
| Commands, one by one: `help home work about contact open <slug> ls view map plant dock replay` + hero `feed run cover estop jam fix explode` + work `lever` + any new ones (for example `git`, `whoami`, `sudo hire rey`) | site, pages | 3.1, 4.1, 6.1 | hero (4.1) edited: `feed run cover replay estop jam fix`, `explode` cut; work `lever` in 6.1 |
| Loader + START-UP REPLAY. Leading option: round 12 Loader D "hopper" (each loaded file drops into the hopper as a part, terminal log on the left), then a blank sheet and hero D draws itself in | site, footer | 4.1, 10.1 | edited (4.1): no loader at launch, draw-on only, once per session; hopper → Later; START-UP REPLAY in 10.1 |
| Commands now: `help home work about contact open ls view resume email sudo hire rey hire clear`, `sudo <other>`; `phone`, `whoami` cut | site | 3.1 | confirmed |
| Admin text commands (name → reply / link) + prompt log page | admin | 3.1 | new, Phase 13b |
| Résumé themed per view (3 styles), reveal + download options | site | later | idea |
| Phone number unlock (idea): an interactable that reveals the phone number | site | later | idea |
| AI feature (non-chatbot): scope it during dev, add details as ideas come up | site | later | idea |
| Sound (opt-in) | site | later | idea |
| 404 drawing and copy | site | 3.1 | edited: board D "lost on the floor plan" (round-12 canvas, row 11), `whereami` on the 404 |
| Mat decals (rulers, angle lines, protractor, `CUTTING MAT · A1`) | site | 3.1 | edited (2026-11-19, Rey's reference mat): prototype colours kept (board `#14382E`, lines `--grid2`, labels `--dim`); ruler band on the top and left only; 15–75° lines and a 10 cm protractor from the bottom-left corner; 45° pair into the bottom-right corner with a 5 cm arc; arc + angle at each crossing; paper-size corner marks A3–A7 (hidden on phones); label stays home only |
| Hero: draw-on, tour, settle, card (KEEP, ×, NEXT UP), REVERSE tag, Pause, gear covers, finished-sheet click, drag pan, VIEW IN 3D nudge | hero | 4.1, 5.8 | confirmed + `replay` command; Space toggles Pause (5.8); 3D keeps the settled title (5.8); rate 0.75; return to `/` keeps the machine where it was; all machine text editable (JSON + admin, 4.9b) |
| Feed It → patent sheet (PNG, SEND IT TO REY), the idea following the visitor | hero, work, contact, footer | 4.1 | edited: 140 chars; sheet beside the machine ≈ 1 s → centred modal; SEND morphs into the contact form (9.4b); `IDEA FILED` stamp cut; PNG content reviewed later |
| E-stop / jam banner | hero | 4.1 | edited: commands only (`estop jam fix`), no button |
| 3D view controls (orbit, zoom steps, RESET VIEW, keys) | hero | 5.1 | edited: drag orbit only, eases back ≈ 2.5 s after release; zoom steps, RESET VIEW, keys cut. In 3D: sheet click, gear covers, Feed It, hover outline. Swing transition ≈ 0.9 s. One-finger orbit on touch > 720 px |
| Work: rack, crane, rotary switch, LIGHT UP BY TECH chips, inspection table, RACK / PARTS LIST, sort, YOUR PROJECT bay, maintenance lever + experiments shelf | work | 6.1 | edited: all bays large (6.9; was 8 large + compact); open bays = 25 − n, hidden when full; STACK groups by `stack[0]`, no SEE BAY cards; chips = 8 profile skills; table + YEAR + REPO ↗, link status shown; state in the URL; lever shelf = real `experiment` projects; arrow keys; commands `lever group light`; table cover zooms to the case (6.6); phones = parts list until Phase 12; all copy editable (Machine page) |
| Case study: print sweep, PULL APART / PUT BACK, drag, layer hover and click, panels, parts list, PREVIOUS / NEXT | case | 7.1 | edited: as the prototype; print sweep every visit; BUILD = stack chain on all; empty layer text hides (no placeholders); written column = sections only; loops autoplay muted, click pauses; 3D on phones too (no touch drag); commands `apart together layer next prev visit`; all copy editable (Machine page) |
| About: scroll explode of the portrait, peel-back notes, rotating warning labels, gauges (swing, wiggle, click → projects), troubleshooting rows | about | 8.1 | edited: peel = sideways tape pull (alternate sides), no hinge; warnings = canvas board W1 (split-flap safety sign, view colours, 6 s per label); gauges run a self-test each time they come into view (no random swing, no idle twitch), scale 0 → max(5, top); troubleshooting night row live from Rey's clock; specs + EMAIL/GITHUB/LINKEDIN; résumé under the bio; + About C GitHub strip chart (draws once) and counters (shipped, slots open, years; roll up on each view); commands `peel gauge explode assemble warn`; all copy editable (Machine page) |
| Contact: live 0.00 → 1.00 number, IDEA ON FILE, roll → capsule → tube → lamp, press, punch ticket (holes, phrases, WO number), LAST ORDER | contact | 9.1 | edited: as the prototype R2; WO = random unique 4 digits; booth = clock + city (lamp in 13b); failure = capsule returns, draft kept; email-failed note on the ticket; Turnstile managed; X + IG links; command `fill`; inbox + Delete; all copy editable (Machine page) |
| Footer: crates, YOURS? crate, truck (LOADED, drive off), conveyor queue, manifest tickets (peek, open, tear), title block cells | footer | 10.1 | edited: as the prototype; crates = first 4 published, queue all; truck number per visit, no sample; no live URL → no SHIP TO / VISIT; TITLE `reysanchez.dev`, DATE = this year, watermark cut, icon links; REVISIONS = last 3 commits of this repo; REPLAY → `/` + draw-on; commands `dock truck`; phones now; all copy editable (Machine page) |
| Belt and zoom transitions, map rooms, lamps, preview, GO zoom | site | 11.1 | edited: as the prototype; zoom also from About skill thumbs; RECORDS hidden with no résumé; real warehouse count + covers; map copy editable (Machine page); 404 gets OPEN THE MAP; room sketches redrawn closer to the real pages (11.6) |
| Phone: work bay, thumb crank, station chips, the line, MENU sheet | phone | 12.1 | to check |

**Live data (decided after kickoff 3.1).** If Rey keeps them real:
- Git status: a server read of GitHub public events for `reynaldos` (no token, no commit messages), `'use cache'` with `cacheLife('hours')`. If it fails, the line hides.
- Viewing count: a heartbeat from each open tab to a route handler, counted over the last 60 s. The store (a Neon table or a small KV) is picked after the kickoff. If it fails, the pill hides.

`lib/prompt.ts`: `register(name, fn, help) → unregister`, `run(line)`, output to the strip's live region. Global commands are registered in the layout, page commands in an effect (removed on cleanup). Visitor text goes into the DOM with `textContent` only.

---|---|
| Feed It → patent sheet (PNG download, SEND IT TO REY) | hero; the idea then shows in the work YOUR PROJECT bay, the contact order (IDEA ON FILE) and the footer YOURS? crate |
| Reverse crank (`REVERSE` tag), Pause | hero |
| Gear covers (one per station housing, hover lift, touch nudge once) | hero |
| E-stop / jam banner | hero; kickoff decides (C/D had no on-model E-stop) |
| VIEW IN 3D nudge after the first ship | hero |
| Maintenance lever → experiments shelf | work |
| Peel-back portrait parts, rotating warning labels, gauge wiggle | about |
| Punch-ticket phrase per job type | contact |
| Truck, crates, manifest tickets | footer |
| START-UP REPLAY (replays the draw-on) | footer title block |
| Floor-plan map | site layout |

`lib/prompt.ts`: `register(name, fn, help) → unregister`, `run(line)`, output to the strip's live region. Global commands (layout): `help home work about contact open <slug> ls view <name> map dock replay`. Page commands (added in an effect): hero `feed run cover` (+ `estop jam fix` if kept), work `lever`. The strip is hidden on phones. Visitor text goes into the DOM with `textContent` only.

---

## 9. Admin panel

- **Login and protection:** as Cindy (ARCHITECTURE §7 there). Cookie name `rs_admin`, `path=/admin`, value `<expiry>.<version>.<hmac>`. The proxy checks the signature and expiry; `requireAdmin()` also checks the version against `Admin.sessionVersion`.
- **Password screen (Phase 2 kickoff):** change the password (current, new, repeat; min 12 characters); the new hash goes to `Admin.passwordHash` and the version goes up, so other sessions end and this browser gets a new cookie. `ADMIN_PASSWORD_HASH` is the password until the first change. "Log out everywhere" bumps the version. Changing `SESSION_SECRET` still ends every session.
- **Look:** forms on the site tokens in all three views, with the mat layer in the mat view. Every input, textarea, select and modal is shadcn (`components/ui/`), restyled to the site: square, 2px ink border, `--field` fill, set apart from the card in each view (blueprint #1F4FB0, lighter than the card; paper #EEF1FB, a cool blue-white, not the paper colour; mat #E4DCC5, a darker kraft than the cream card). Native form controls are not used, here or on the public site. Card titles are folder tabs on the top-left edge. The admin has no top strip or footer, so it sets `--top` and `--bot` to 0 and the mat rulers sit at the screen edges. Every reorder is drag (dnd-kit), with keyboard support. Profile is the first tab; `/admin` opens it.
- **Case-study preview:** a Preview button on the project form shows the form as it is now (saved or not) in a modal. Phase 7 points it at the real page in draft mode (7.5b).
- **Screens:**
  - Profile: name, role line, intro, location, timezone, availability, education, short and long bio, taglines (one per line, ordered), skills (up to 8 picked from the stack bank, ordered), email, phone, socials, portrait + alt, résumé PDF.
  - Projects: list with Live/Draft toggle, "View on site" link on published rows; "Set order" dialog (dnd-kit, vertical list for 50+); "Featured" dialog (pick up to 4 published projects, drag to order, one transaction resets and writes `featured`).
  - Project form: title, slug (follows the title until edited), subtitle, summary, type, role, company, years, stack chips with a bank of every stack item in use, live/repo URLs, link status, proof (one per line), cover + alt (required), media list (images ≤ 10 MB, mp4/webm loops ≤ 25 MB, alt, arrows to order), design note, test note, case sections (add, remove, reorder; kind, heading, body, optional media).
  - Inbox: New / Read / Archived with counts, WO number, idea, Reply link, "email not sent" flag (Cindy's).
- **Delete project:** row first, then its R2 files. A failed remote delete is logged.
- **Every action:** `requireAdmin()`, zod, `updateTag`.

---

## 10. Contact

1. Fields: name, email, job type (4 values), message, optional `idea` (from `lib/state.ts`, with REMOVE), hidden honeypot `fax` (not `website`: autofill fills that), `elapsed` (ms on the page, browser clock only), Turnstile token.
2. Submit starts the send animation (about 6 s: roll 1.2, to capsule 1.0, cap 0.3, tube 2.0, lamp 0.6) and calls the server action at the same time.
3. Server action (Cindy's `sendInquiry`, adapted): zod → honeypot or < 3 s → fake success → Turnstile → rate limit (3 per IP hash in 10 min) → save → EmailJS → `{ ok: true, no }`.
4. The press (`ORDER RECEIVED`) and the punch ticket wait for the result. The ticket shows `WO-` + the 4-digit `no`, the punched message letters, the job type and its phrase.
5. Failure: the form comes back with the draft kept, a plain error and the email with COPY. If the row was saved but the email failed, the inbox still has it.
6. The email and COPY show in every state. Reduced motion: straight to the ticket.

---

## 11. Files from Cindy

| File | Status |
|---|---|
| `lib/session.ts` | Copied; only `COOKIE = "rs_admin"` changes |
| `lib/auth.ts`, `lib/human.ts`, `lib/r2.ts`, `lib/db.ts`, `proxy.ts`, `lib/actions/auth.ts`, `scripts/hash-password.ts`, `components/seo/json-ld.tsx`, `prisma.config.ts` | Copied as-is (`lib/human.ts` is needed by the login and contact actions) |
| `app/robots.ts` | Copied; `SITE` comes from `lib/site.ts` |
| `lib/actions/upload.ts` | Adapted: kinds `portrait`, `resume`, `cover`, `media` (images and mp4/webm); no poster, still or captions |
| `lib/actions/contact.ts` | Adapted: job type enum, `idea` field, returns `no`, copy says "Rey" |
| `components/admin/fields.tsx` | Adapted: new token classes; shadcn `Input`, `Textarea`, `Select` restyled on the site tokens |
| `components/admin/login-form.tsx` | Adapted: classes and Turnstile theme |
| `components/admin/order-dialog.tsx` | Adapted: no category, vertical drag list in a shadcn `Dialog`, reused by the Featured dialog; Cindy's `track.tsx` became the shared `sortable.tsx` |
| `app/sitemap.ts`, `app/llms.txt/route.ts`, `lib/seo.ts` | Adapted: new routes, Person (software engineer, USF, sameAs), ProfessionalService, CreativeWork per project; no VideoObject |
| `lib/data.ts`, `next.config.ts`, `lib/media.ts` → `lib/site.ts` | Rewritten on the same pattern (cached reads; headers and R2 image host; `SITE`, `mediaUrl`) |
| Stream, hls.js, tus, peaks, markers, categories, Recent Work, bay, monitor, shadcn | Not copied |

---

## 12. Environment variables

`.env.example` is the checked-in list. Each phase adds its keys with a placeholder.

| Name | Used by |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | Metadata, sitemap, robots, llms.txt, JSON-LD |
| `DATABASE_URL`, `DATABASE_URL_UNPOOLED` | Prisma (pooled for the app, direct for migrations) |
| `ADMIN_PASSWORD_HASH`, `SESSION_SECRET` | Admin login |
| `CF_ACCOUNT_ID`, `R2_BUCKET`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `NEXT_PUBLIC_MEDIA_URL` | R2 uploads and public URLs |
| `EMAILJS_SERVICE_ID`, `EMAILJS_TEMPLATE_ID`, `EMAILJS_PUBLIC_KEY`, `EMAILJS_PRIVATE_KEY` | Contact |
| `TURNSTILE_SECRET_KEY`, `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Contact and login (optional, as Cindy) |

---

## 13. New dependencies

Versions as in Cindy's `package.json` unless noted.

| Package | For |
|---|---|
| `next` 16.4.5, `react` / `react-dom` 19.3.0, `typescript` 5, `tailwindcss` 4 + `@tailwindcss/turbopack`, `eslint-config-next` | The app (as Cindy) |
| `prisma`, `@prisma/client`, `@prisma/adapter-pg` 7.10.1 (brings `pg`) | Database |
| `zod` 4 | Validation |
| `aws4fetch` | R2 presigned URLs |
| `@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/utilities` | Every drag reorder in the admin |
| `radix-ui`, `cn` | shadcn parts in `components/ui/` (added with the Phase 2 edits) |
| `server-only`, `tsx` (dev) | As Cindy; tsx runs seed, hash and test scripts |
| `three` + `@types/three` (dev), pinned to the version current at install | Hero 3D view, case layers. Loaded by dynamic import only |

Not taken from Cindy: `hls.js`, `tus-js-client`, `class-variance-authority`, `lucide-react`, `tw-animate-css`.

---

## 14. Risks and fallbacks

| Risk | Fallback |
|---|---|
| The 3D view still flickers or stutters in Rey's Chrome | Real-Chrome sessions with Rey (GAMEPLAN 5.6), DPR 1 on drag, fewer draw calls. If it still fails, ship D without VIEW IN 3D; D is complete without it |
| 200 KB first-load budget on `/` (React + Next + 2D engine + overlays) | Measure in 4.10. Patent PNG code and three.js are dynamic imports. Cut dev-only debug code from production builds. If still over: split the gear units and mini-map into an idle import |
| Scroll-driven sticky hero on iOS Safari (toolbar resize, momentum scroll) | Use `svh` units and read scroll in rAF. Phones use the crank engine, not the scroll hero. Test on a real iPad and iPhone in 13.5 and 12.5 |
| Porting about 6 000 lines of prototype JS | Port one page per phase; pure parts first, each with a temp test; keep the prototype open beside the port; same `?dbg=` hooks for screenshots |
| View Transition features differ in Safari / Firefox | They fall back to a plain navigation; nothing breaks. Belt strip is optional |
| Activity keeps hidden routes mounted | All loops and listeners in effects with cleanups; tested by leaving and coming back to each page |
| Content gaps (years, types, roles, case text, featured) | FPO text in square brackets in the seed (`[FPO role]`); empty number fields hide; Rey edits in the admin; launch check finds no `[FPO` on public pages |
| 25–50+ projects in the rack, footer queue and map counts | Layouts computed from the count and tested with 8, 25 and 50 seeded rows in a temp script (no DB write) |
| Fonts in the patent PNG (next/font renames families) | Read the family names from the CSS variables before drawing |

---

## 15. Open questions

Answered 2026-11-19:
- Location: Atlanta, GA, `America/New_York`. Change any "Florida" copy from the prototype, except the USF education line.
- Availability "Available for freelance and full-time", résumé `Portfolio/public/resume.pdf`, portrait `rey.jpg`: defaults for now; Rey changes them in the admin.
- Phone: hidden. Possible later unlock egg (§8).
- Project years, types, roles, companies, VRNL, case-study text: FPO data in square brackets in the seed (`[FPO …]`); Rey fills in real data later in the admin. VRNL is published.
- Featured four: Cuts By Cindy, Service.ly, GAT NFT, Clari's Cleaning (Rey may change it later).
- Full case studies first: the four featured + the site itself, with FPO text.
- Domain: registered at Squarespace, DNS managed by Vercel. v2 gets `reysanchez.dev`; v1 moves to a subdomain (default `v1.reysanchez.dev`).
- Env: same accounts, unique values for this site (new Neon database, R2 bucket, EmailJS template, Turnstile widget, Vercel project).
- Git: repo initialised; `design/`, `AGENTS.md` and `CLAUDE.md` are ignored.
- AI feature and sound: later. The AI feature is scoped during dev (§8 register).

Still open:
1. ~~Loader~~: answered in kickoff 4.1: no loader at launch, draw-on only.
2. Git status and the viewing count: real, or cut? Kickoff 3.1.
3. Other sample numbers ("Shipped by all visitors today", "TRUCK 02", reply time): real, or cut? Kickoff of their phase.
4. v1 subdomain name, if not `v1`.
