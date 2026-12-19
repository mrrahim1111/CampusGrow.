# CampusGrow Mobile Design System (`DESIGN.md`)

**Tagline:** `Grow Beyond the Classroom.`  
**Source of Truth:** Derived from the exported Stitch mobile design artifacts (`stitch_campusgrow_mobile_app_ui.zip`) combined with CampusGrow's original brand logo assets and Graphite + Emerald dark mode tokens.

---

## 1. Platform & Layout Rules

- **Framework:** Next.js App Router + React + TypeScript + Tailwind CSS v4 (mobile-first responsive web application; never replace React/App Router routes with static HTML).
- **Mobile Viewport Baseline:** `390px` fluid single-column mobile shell (`max-w-md` centered container for focused mobile views, scaling cleanly on larger viewports).
- **Brand Assets (Original Project Files — Never Replace):**
  - App Icon: [`public/brand/campusgrow-icon.jpg`](public/brand/campusgrow-icon.jpg) (`/brand/campusgrow-icon.jpg`)
  - Wordmark Lockup: [`public/brand/campusgrow-lockup.jpg`](public/brand/campusgrow-lockup.jpg) (`/brand/campusgrow-lockup.jpg`)
  - Login Hero Illustration: [`public/brand/login-hero-scene.jpg`](public/brand/login-hero-scene.jpg) (`/brand/login-hero-scene.jpg`)
  - AI Mentor Vector Mascots: [`features/dashboard/mentor-robot.tsx`](features/dashboard/mentor-robot.tsx) (`MentorRobotThumbsUp`, `MentorRobotWave`)

---

## 2. Colours

All components consume CSS semantic variables from [`styles/tokens.css`](styles/tokens.css) so both light mode and Graphite + Emerald dark mode stay consistent and accessible (WCAG AA contrast).

### 2.1 Stitch Reference Palette (Light Canvas & Brand Accents)

| Token / Role | Hex | Usage |
| --- | --- | --- |
| Deep Navy (`--cg-navy`) | `#101C35` | Hero Learning Journey card, high-contrast headers, Student chat bubble, primary dark CTAs (`Chat Now`, `Open Workspace`) |
| Brand Emerald (`--cg-emerald`) | `#00A878` | Progress rings, active border hover highlights, brand accents |
| Light Primary (`--cg-primary`) | `#16865A` (app token) / `#006C4C` (Stitch AA link) | Primary links, text accents (`Campus` + `Grow`), action indicators |
| Mint Green (`--cg-mint-glow`) | `#B8F2D0` | Welcome & AI Mentor gradient banners, active nav pill container, mint CTA (`Continue Learning`, `Start a Project`) |
| Soft Mint (`--cg-mint-green`) | `#E8F5E9` | Quiet panels, selected tracks, light icon containers |
| Light Canvas (`--cg-background`) | `#F5FBF6` / `#F5F9F7` | Calm reading canvas |
| Pure Surface (`--cg-surface`) | `#FFFFFF` | Elevated interactive cards, frosted floating bottom nav |
| Surface Low (`--cg-surface-low`) | `#EEF5F2` | Inputs, nested stat tiles |
| Silver Grey (`--cg-border`) | `#CFDED3` / `#DCE5E2` | Hairline `1px` card & nav borders |
| Body Muted (`--cg-text-muted`) | `#557267` / `#434847` | Supporting metadata, subtitles |
| Deep Text (`--cg-text`) | `#102B24` / `#101C35` | High-contrast body copy and titles |

### 2.2 Semantic Status & Dark Mode

- **Light Status Tokens:** Success `#16865A`, Warning `#8A5B00`, Danger `#A33D3D` (also unread notification dot), Info `#286B70`.
- **Dark Mode (`[data-theme="dark"]` — Graphite + Emerald):**
  - Page background `#101214`, Main surface `#191C1F`, Muted surface `#23272A`, Highlight surface `#2B3134`
  - Main text `#F0F3F1`, Muted text `#AAB2AD`, Primary `#75C99A`, Primary Hover `#8BD5AA`, On-Primary `#102B24`
  - Soft Green `#B9E4C9`, Border `#39413C`, Progress track `#252A28`, Code bg `#080D0A`, Code text `#E8F5E9`

---

## 3. Typography

- **Display / Headlines / Titles (`font-display`, `font-headline`, `font-title`):** `"Plus Jakarta Sans"` with Apple SF Pro Display / sans fallback.
- **Body / UI Labels (`font-body`, `font-label`):** `"Instrument Sans"` with SF Pro Text / sans fallback.
- **Code / Metrics (`font-code`, `tabular-nums`):** `"Source Code Pro"` with monospace fallback; always apply `tabular-nums` on percentages, CG Points, streaks, and timestamps.

| Scale Token | Size / Line Height | Weight | Tracking | Usage |
| --- | --- | --- | --- | --- |
| `display-lg` | `36px / 42px` | `800` | `-0.75px` | Desktop/hero display |
| `display-lg-mobile` | `28px / 34px` | `800` | `-0.5px` | Welcome banner headline, page hero titles (`Studio`) |
| `headline-lg` | `24px / 30px` | `700` | `-0.3px` | Profile name, registration card heading |
| `headline-md` | `20px / 26px` | `700` | `-0.2px` | Hero card title (`Full Stack Web Engineering`), AI Mentor banner title |
| `title-lg` | `18px / 24px` | `700` | `-0.15px` | Brand header title, section headings (`Explore CampusGrow`, `Recommended for You`) |
| `title-md` | `16px / 22px` | `600` | `0px` | Course/activity card titles, preferences rows |
| `body-lg` | `16px / 24px` | `400` | `0px` | Primary reading copy |
| `body-md` | `14px / 20px` | `400` | `0px` | Banner subcopy, inputs, chat bubbles |
| `body-sm` | `12px / 16px` | `400` | `0.1px` | Tagline, metadata (`duration`, `CG Points`), helper labels |
| `label-lg` | `14px / 20px` | `600` | `0.1px` | Primary pill CTA text (`Continue Learning`, `Chat Now`) |
| `label-md` | `12px / 16px` | `600` | `0.2px` | Shortcut card labels, `See All` links |
| `label-sm` | `12px / 14px` | `600` | `0.3px` | Bottom nav labels, badges, uppercase section eyebrows |
| `code-sm` | `13px / 18px` | `500` | `0px` | Inline code blocks & file paths (`src / app`) |

---

## 4. Spacing, Shape & Elevation

- **Spacing Scale:**
  - `gutter-xs`: `4px` · `gutter-sm`: `8px` · `gutter-md`: `12px` · `gutter-lg`: `16px` · `gutter-xl`: `24px`
  - `section`: `28px` · `page-margin`: `20px` (`px-5`)
  - **Bottom Clearance:** Screens with the floating bottom navigation reserve `pb-28` (`112px`) so scroll content clears the tab bar cleanly.
- **Border Radii:**
  - `sm`: `8px` · `DEFAULT`: `12px` · `md`: `16px` · `lg`: `20px` · `xl`: `24px` · `2xl`: `28px` · `full`: `9999px`
- **Elevation & Depth:**
  - Tonal layering (`--cg-background` -> `--cg-surface` with `1px solid var(--cg-border)`) and soft ambient shadows (`0 8px 24px -4px rgba(16, 28, 53, 0.06)`).
  - Floating navigation bar uses frosted glass (`backdrop-blur-xl` with translucent surface + subtle shadow).
  - Ambient background layer uses soft blurred emerald/mint orbs + low-opacity vector waves/dot matrix behind scroll content (`pointer-events-none`).
- **Motion:**
  - State transitions: `120ms ease-out`, tactile press `active:scale-[0.98]`, subtle hover backlight glow, all respecting `prefers-reduced-motion: reduce`.

---

## 5. Core Components

### 5.1 Cards
- **Welcome & AI Mentor Banner (`card-gradient-banner`):** `rounded-[24px]`–`rounded-[28px]`, mint-to-emerald gradient (`from-[#B8F2D0]/85 via-[#E8F5E9]/85 to-[#75C99A]/30` in light mode; Graphite + Emerald soft gradient in dark mode), subtle emerald border, mascot illustration anchored right.
- **Hero Action Card (`card-action-navy`):** Deep Navy (`#101C35`) in light mode (highlighted Graphite card with emerald border in dark mode), `rounded-[24px]`, crisp white/mint text, embedded frosted metric strip (`bg-white/10 rounded-xl border border-white/10`), SVG radial progress ring, and footer action bar.
- **Interactive Shortcut Tile (`card-interactive`):** Crisp white (`--cg-surface`), `1px` border (`--cg-border`) highlighting to emerald on hover, centered `44px` (`w-11 h-11`) circular icon container (`--cg-mint-glow` / `--cg-surface-muted`) + `label-md` label.
- **Interactive Row Card (`card-interactive-row`):** `rounded-2xl`, leading icon/thumbnail (`48px–80px`), status pill badge + title + metadata, trailing play circle or chevron.

### 5.2 Buttons & Badges
- **Primary Mint CTA (on Hero Dark Card):** `rounded-full`, `#B8F2D0` background with `#101C35` text, leading icon, `px-4 py-2.5`.
- **Primary Navy / Emerald Pill CTA:** `rounded-full`, `#101C35` (light) / `#75C99A` (dark) fill with high-contrast label and trailing arrow.
- **Icon Button (`40px` circle):** Circular translucent surface + hairline border for Header Notifications and Theme Toggle.
- **Status / Level Badge:** `rounded-full`, compact `px-2.5 py-0.5`, semantic tint (`--cg-surface-muted` or `bg-white/10`).

---

## 6. Navigation Architecture

### 6.1 App Header
- Left: Original CampusGrow logo (`/brand/campusgrow-icon.jpg`), `CampusGrow` wordmark (`Grow` highlighted in primary emerald), and `"Grow Beyond the Classroom."` subtitle.
- Right: Theme toggle (`ThemeToggle`), Notifications trigger (honest status/activity popover), and Student Profile avatar linking to `/profile`.

### 6.2 Floating Bottom Navigation Bar (Exactly 4 Tabs)
Always renders **exactly 4** primary student tabs inside a floating frosted pill container (`fixed bottom-4 inset-x-4 max-w-[368px] mx-auto z-50 rounded-2xl backdrop-blur-xl`):

1. **Home** (`/dashboard`) — Learning Journey hero, quick shortcuts, AI Mentor CTA, real recommendations.
2. **AI Mentor** (`/mentor`) — Context-aware engineering mentor chat.
3. **Studio** (`/studio`, active on `/projects*` and `/assessments*`) — Distinguishes **Project Hub** (building projects with the AI agent) from **Workspace** (saved projects & coding workspace), plus challenges and assessments.
4. **Profile** (`/profile`) — Student profile, avatar, academic settings, preferences, and post-registration Role Explorer.

- **Security Rule:** Never place an Admin Login button or admin route shortcut inside student login or student bottom/header navigation.
