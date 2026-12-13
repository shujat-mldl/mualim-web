# SpeakUp by Mualim — Design System & Branding Guide

**Document Path (Target Repository Location):** `docs/handoff/DESIGN_SYSTEM_AND_BRANDING.md`  
**Audience:** Product Designers, Frontend Engineers & Carbon 4  
**Official Brand Name:** **SpeakUp by Mualim** *(primary product: **SpeakUp**; parent attribution: **by Mualim**)*  
**Status Date:** December 2026  

---

## 1. Official Brand Identity & Logo Specification

### 1.1 Definitive Reference Asset
- **Supplied Source File:** `Gemini_Generated_Image_fq4yd3fq4yd3fq4y.jpeg`
- **Recommended Repository Paths:**
  - Full master raster: `public/brand/speakup-by-mualim-logo.jpeg`
  - Production transparent horizontal lockup (vectorized/cropped from supplied master): `public/brand/speakup-by-mualim-lockup.png` (or `.svg`)
  - Compact icon-only mark (cropped left emblem only, for 64px collapsed sidebar & favicon): `public/brand/speakup-mark.png` + `src/app/favicon.ico`
- **Non-Negotiable Rule:** Treat the supplied logo as the sole authoritative brand mark. **Never invent an alternative logo or replace the megaphone-speaker emblem.**

### 1.2 Measured Dimensions & Proportions
Measured directly from the supplied high-resolution master (`2496×1664 px`, `3:2` canvas):
- **Lockup Bounding Box:** `2185×532 px` (`4.11 : 1` horizontal aspect ratio)
- **Visual Anatomy:**
  1. **Left Emblem (~30% width):** Right-facing human head-and-shoulders silhouette speaking aloud, morphing seamlessly into a layered megaphone/soundwave horn containing **three white horizontal speech-bubble dots (`•••`)** inside the bell and **three upward-right burst rays** at the top-right crest. Smooth left-to-right gradient from Deep Forest Teal (`#04483C`) through Mid Emerald (`#149868`) to Vibrant SpeakUp Emerald (`#20A854` / `#28B064`).
  2. **Right Wordmark (~68% width, top 65% height):** Bold, rounded geometric sans-serif **`SpeakUp`** with a deliberate two-tone split:
     - **`Speak`** in **Deep Forest Teal (`#04483C`)**
     - **`Up`** in **Vibrant SpeakUp Emerald (`#20A854`)**
  3. **Sub-Label (centered below `SpeakUp`):** **`by Mualim`** in **Deep Forest Teal (`#084438`)** (`by` regular/medium weight, `Mualim` bold), flanked symmetrically by thin horizontal **Sage Hairline (`#70BCA0`)** divider lines.

### 1.3 Logo Usage Guidelines
- **Surface Contrast:** The official lockup is designed for **pure white (`#FFFFFF`) or ultra-light neutral (`#F8FAFC` / `#F4F6F8`) backgrounds**.
  - *Dark-Surface Rule:* If the sidebar uses a dark Midnight Navy chrome (`#0B1220`), **do not** place the dark-teal `#04483C` lockup directly onto dark navy (it will fail contrast). Either render the lockup inside a crisp white rounded brand container (`background: #FFFFFF; border-radius: 10px; padding: 6px 10px;`) or keep the sidebar brand header on a clean white surface until an official white-text dark-mode logo variant is approved by the founder.
- **Clear Space:** Maintain a minimum clear space equal to the cap-height of the `M` in `by Mualim` (at least `8px` in compact chrome, `16px` on `/login`) around all four sides of the lockup.
- **Minimum Sizes:**
  - Full horizontal lockup (emblem + `SpeakUp by Mualim`): **minimum width `140px`** (below `140px`, `by Mualim` loses legibility).
  - Compact sidebar rail (`64px` collapsed) & browser favicon (`16px–32px`): use the **emblem-only mark** (head + megaphone + 3 dots) at `32×32 px` to `36×36 px`.
- **Prohibited Treatments:** Never stretch/distort the `4.11:1` lockup ratio, never recolor `Up` to blue/cobalt, never remove `by Mualim` from primary hero/login lockups, and never add drop shadows behind the wordmark.

---

## 2. Official Brand Palette & Harmonization with Existing UI Tokens

### 2.1 Measured Official Logo Palette
| Brand Swatch | Measured HEX | Role in Official Logo | Recommended UI Token Usage |
| :--- | :--- | :--- | :--- |
| **Deep Forest Teal** | `#04483C` *(variants `#044C40`, `#084438`)* | `Speak`, `by Mualim`, emblem left shadow | Primary brand anchor, primary button hover (`--brand-800`), dark brand headings, sidebar active text |
| **SpeakUp Mid Emerald** | `#149868` *(variant `#108C68`)* | Emblem megaphone gradient transition | Primary interactive brand fill (`--brand-600`) — strong white-text contrast (`>= 4.5:1` when paired with `#04483C` or `#0B6E53`) |
| **Vibrant SpeakUp Emerald** | `#20A854` *(variants `#20AC54`, `#28B064`)* | `Up` wordmark, top-right burst rays | Positive energy accent, brand highlights, active progress indicators, secondary badges *(do NOT put white body text directly on `#20A854` — contrast is `3.1:1`, use dark `#04483C` text or restrict `#20A854` to large icons/accents)* |
| **Sage Hairline** | `#70BCA0` | Flanking rules around `by Mualim` | Subtle brand dividers, decorative borders, light tint accents |

### 2.2 Harmonizing Legacy `globals.css` Tokens with SpeakUp by Mualim
The existing application uses `--teal-700: #0D5C56`, `--teal-600: #0F766E`, `--teal-500: #14B8A6`, and `--emerald-600: #047857`. These are already in the same teal-to-emerald family and harmonize cleanly with the new logo. Recommended incremental token update in `src/app/globals.css`:
- Add official brand tokens alongside existing tokens (zero breaking changes):
  - `--brand-forest: #04483C;`
  - `--brand-teal: #0F766E;` *(legacy `--teal-600` retained for high-contrast primary buttons)*
  - `--brand-mid: #149868;`
  - `--brand-up: #20A854;`
  - `--brand-sage: #70BCA0;`
- Shift `--teal-700` from `#0D5C56` → `#04483C` (Deep Forest Teal) so primary button hovers and active links match the exact depth of the `Speak` wordmark.
- **Strictly Preserve Non-Brand Semantic Colors:**
  - **Cobalt (`#1D4ED8` / `#1E40AF`)** — **ONLY** active microphone recording states and keyboard `:focus-visible` outlines.
  - **Crimson (`#991B1B` / `#B91C1C`)** — **ONLY** failed mastery checks, wrong answers, and error alerts.
  - **Amber (`#92400E` / `#B45309`)** — **ONLY** warnings, L1 trap callouts, and Shared Lab idle alerts.

---

## 3. Complete Rebranding Touchpoint Checklist (Verified from Codebase Grep)

All user-facing locations across the repository have been updated to **SpeakUp by Mualim** (shipped in commit `fd0a9f8`, including `.brand-surface-pill` / `.brand-surface-mark` dark-surface containers, `src/app/icon.png`, `(student)/loading.tsx`, all 5 Groq prompts, and Unit 20 capstone copy):

| Priority | File Path | Current Legacy Content | Required SpeakUp by Mualim Update |
| :--- | :--- | :--- | :--- |
| **P0** | `src/components/ui/BrandLogo.tsx` | 32×32 teal rounded-square SVG (`#0F766E`) | Replace with official **SpeakUp by Mualim** lockup (`variant="lockup"`) and emblem-only mark (`variant="mark"`) using the supplied asset. |
| **P0** | `src/app/layout.tsx` (line 40) | `title: 'Mualim — Speaking-First English Learning Platform'` | Update to `'SpeakUp by Mualim — Speaking-First English Learning Platform'` and update `description` + OpenGraph/icons metadata. |
| **P0** | `src/app/favicon.ico` | Default Next.js / legacy favicon | Generate multi-size `.ico` and `icon.png` from the official SpeakUp megaphone-speaker emblem. |
| **P0** | `src/components/layout/Sidebar.tsx` (line 136) | `<BrandLogo size={30} />` + `<span className="brand-name">Mualim</span>` | Render official horizontal lockup when expanded (`240px`) and emblem-only mark when collapsed (`64px`), with `aria-label="SpeakUp by Mualim"`. |
| **P0** | `src/app/(auth)/login/page.tsx` (lines 209, 319) | `Mualim` brand heading; `Sign in to Mualim` | Display official **SpeakUp by Mualim** horizontal lockup prominently above the auth card; update CTA/headings to `Sign in to SpeakUp by Mualim` / `Create your SpeakUp account`. |
| **P1** | `src/app/error.tsx` (line 51) & `src/app/not-found.tsx` (line 36) | `<span className="brand-name">Mualim</span>` | Update to **SpeakUp by Mualim** lockup. |
| **P1** | `src/components/features/speaking/TranscriptFeed.tsx` (lines 57, 66, 170) | `'Mualim AI Coach'`, `'Mualim Coach is preparing...'` | Update to `'SpeakUp AI Coach'` / `'SpeakUp Coach is preparing...'`. |
| **P1** | `src/components/features/speaking/RecordingDock.tsx` (lines 91, 95) | `'Connecting to Mualim Coach…'`, `'Mualim Coach is preparing...'` | Update to `'Connecting to SpeakUp Coach…'` / `'SpeakUp Coach is preparing...'`. |
| **P1** | `src/components/features/speaking/SpeakingStudioClient.tsx` (line 286) | `'Could not reach Mualim Coach right now...'` | Update to `'Could not reach SpeakUp Coach right now...'`. |
| **P1** | `src/components/features/speaking/SpeakingFeedbackClient.tsx` (line 235) | `'Mualim focuses on clear pronunciation...'` | Update to `'SpeakUp by Mualim focuses on clear pronunciation...'`. |
| **P1** | `src/lib/groq/prompts.ts` (lines 8, 22, 35) | `'You are Mualim, a warm, encouraging academic English speaking coach...'` | Update persona self-reference to `'You are SpeakUp by Mualim, a warm, encouraging academic English speaking coach...'`. |
| **P1** | `src/lib/audio/recorder.ts` (line 97) | `'...Ask your lab teacher to open Mualim in Chrome or Edge.'` | Update to `'...Ask your lab teacher to open SpeakUp by Mualim in Chrome or Edge.'`. |
| **P2 (Internal — Keep Backwards-Compatible First)** | `globals.css` (`.mualim-card`, `mualimPulseRing`), `student-events.ts` (`mualim:signout`, `mualim:fluency-xp-update`), `rate-limit.ts` (`mualim:rl:*`), `localStorage` (`mualim_draft_lesson_*`, `mualim_extra_draft_*`), `package.json` (`"name": "mualim-web"`) | Internal CSS classes, DOM events, Redis/storage prefixes, npm package name | **Do not rush-rename** in the same PR as user-facing branding; migrate cleanly in a dedicated refactor with test coverage so active user drafts and rate-limit keys are unaffected. |

---

## 4. Typography System

| Role | Font Family | Weights | Size & Line-Height | Usage |
| :--- | :--- | :--- | :--- | :--- |
| **Display / Page Title** | `Plus Jakarta Sans` | `700`, `800` | `24px–28px` / `1.2`, `-0.015em` | Hero lesson titles, auth titles, stage headers |
| **Section / Card Title** | `Plus Jakarta Sans` | `700` | `16px–18px` / `1.3` | `.card-title`, modal headings, unit names |
| **Body / Interface** | `IBM Plex Sans` | `400`, `500`, `600`, `700` | `14px` / `1.5` | Paragraphs, transcripts, buttons, form labels |
| **Small / Metadata** | `IBM Plex Sans` | `500`, `600` | `12px–13px` / `1.4` | Breadcrumbs, badges, captions, helper text |
| **Numeric / Technical** | `IBM Plex Mono` | `500`, `600`, `700` | `12px–14px` / `1.3` | XP pills, speaking timers, school codes, IPA, word counts |
| **Urdu Gloss (RTL)** | `Noto Nastaliq Urdu` | `400`, `600`, `700` | `15px–16px` / `1.95` | `UrduGloss.tsx` translations & dialogue Urdu lines (`dir="rtl"`) |

---

## 5. Spacing, Radius, Elevation & Layout Grid

- **Spacing Scale:** `4px` base unit (`4, 8, 12, 16, 20, 24, 32px`). Standard card padding is `20px–24px`; grid gutters are `16px–20px`.
- **Border Radii:** `6px` (`--radius-sm` badges/inputs), `10px` (`--radius-md` buttons/nav items), `14px` (`--radius-lg` cards), `18px` (`--radius-xl` hero panels/modals).
- **Elevation:** Flat-bordered default cards (`1px solid #DCE3EC` + `--shadow-xs`), hovered/interactive cards (`--shadow-sm`), floating popovers (`--shadow-md`), modals & mobile drawer (`--shadow-lg`).
- **Grid & Breakpoints:** 12-column CSS Grid (`.grid-12`) with responsive transitions at `1200px`, `1180px`, `1120px`, `960px` (mobile drawer trigger), and `820px` (single-column stack).

---

## 6. Component Systems & States

- **Buttons (`.btn`):**
  - `.btn-primary`: Deep Forest Teal / Brand Teal fill (`#0F766E`, hover `#04483C`), white text.
  - `.btn-secondary`: White surface, `#CBD5E1` border, `#0F172A` text.
  - `.btn-outline-teal`: Transparent/soft teal surface, teal border & text.
  - `.btn-ghost`: Transparent hoverable utility button (topbar collapse, Sign Out).
  - `.btn-danger`: Crimson (`#B91C1C`) for destructive/reset confirmations.
  - **Sizes:** `.btn-sm`, default, `.btn-lg` (minimum `44px` height for primary mic & mobile actions).
  - **States:** `hover`, `active`, `:focus-visible` (`2px solid #1D4ED8`, `2px` offset), `:disabled` (reduced opacity, `cursor: not-allowed`).
- **Badges (`.badge`):** Semantic pills `.badge-teal`, `.badge-emerald`, `.badge-amber`, `.badge-crimson`, `.badge-neutral`.
- **Iconography:** `lucide-react` (`^1.82.0`) exclusively—`16px–18px` stroke icons (`strokeWidth: 2`) paired with `aria-hidden="true"` when next to visible labels.
- **Feedback Systems:** Inline validation banners (Crimson for errors, Emerald for verified school/mastery), `MasteryCriteriaBar` checklist chips, global `Toast` notifications, and `Modal` confirmations.

---

## 7. Accessibility & Token Extension Rules

1. **WCAG 2.1 AA Contrast Floor:** Minimum `4.5:1` for normal text and `3:1` for large text/UI components. Always verify white text on brand greens (use `#04483C` or `#0F766E`, never `#20A854`, as background for white text).
2. **Keyboard-First Lab Navigation:** Every interactive control must be reachable via `Tab`, display the Cobalt `:focus-visible` ring, and support `Escape` dismissal for modals/drawers.
3. **Live Regions:** Dynamic XP counters (`Topbar.tsx`), recording status announcements, and inline validation errors must use `aria-live="polite"` or `role="alert"`.
4. **Extending Tokens Safely:** Add new tokens under `:root` in `src/app/globals.css` and mirror them inside `@theme inline` so Tailwind v4 utility classes (`bg-*`, `text-*`, `border-*`) stay synchronized automatically.
