# AGENTS.md

This document describes the project for developers and AI agents working on this codebase.

## Project Overview

**SIMPR** — Sistem Informasi Manajemen Peminjaman Ruangan, Sarpras & Guest House. An internal, admin-only web app (UI language: Indonesian, timezone: Asia/Jakarta/WIB) for recording and monitoring bookings of rooms, facilities (sarpras), and guest houses. Every booking is entered once and projected to the database, **Spreadsheet 1** (flat recap), **Spreadsheet 2** (one tab per location, monthly sections), and calendars.

The full product spec is `docs/PRD-SIMPR.pdf`. **Continue from `PLAN.md`** — milestone 1 (the clickable product surface on stubbed data) is done; start the next unchecked milestone.

### Current architecture (milestone 1)

- `src/lib/types.ts` — domain types mirroring the PRD data model.
- `src/lib/fixtures.ts` — **all stubbed data** (master data, bookings generated relative to today WIB, sync jobs, audit log, demo login `admin` / `sarpras2026`). Replace with Netlify Database queries in milestone 2.
- `src/lib/simpr-store.tsx` — `SimprProvider` + `useSimpr()` hook: session (sessionStorage), bookings/sync/audit (in memory), settings incl. Spreadsheet 1/2 URLs and calendar embed URL (localStorage). Mounted in `__root.tsx`. Keep the hook's public shape when swapping in server functions so screens don't change.
- `src/lib/booking-logic.ts` — pure rules: conflict detection, duplicate letter detection, type colours/labels, lookups.
- `src/lib/dates.ts` — WIB-pinned date helpers (always format with these, never device timezone).
- `src/components/simpr/common.tsx` — PageHeader, TypeBadge, StatusBadge, EmptyState.
- Routes: `src/routes/index.tsx` (login), `src/routes/_app.tsx` (pathless authenticated layout: sidebar, client auth guard, 30-min idle logout), `src/routes/_app/{dashboard,peminjaman,rekap,kalender,pengaturan}.tsx`.

### Non-obvious decisions

- The user asked for Firebase; persistence is planned on **Netlify Database (Postgres + Drizzle)** instead (relational PRD model, platform-native). Don't add Firebase.
- Login is username/password admin-only per PRD (no public signup). Milestone 1 auth is a client-side stub — real hashing, HttpOnly cookies and rate limiting come in milestone 3.
- The PRD's "Anthropic Calendar" is a translation artifact for **Google Calendar**; embed URLs are validated against `calendar.google.com`.
- Type colours (PRD): blue = Ruangan (`ruangan`), cyan = Sarpras (`sarpras`), green = Guest House (`gh`), red = conflict (`konflik`) — exposed as Tailwind colours via `src/styles.css`.
- Spreadsheet links are configured in Pengaturan and must match `docs.google.com/spreadsheets/d/…`.

### Tech Stack

| Layer         | Technology                                          |
| ------------- | --------------------------------------------------- |
| Framework     | TanStack Start                                      |
| Frontend      | React 19, TanStack Router                           |
| Build         | Vite 8                                              |
| Styling       | Tailwind CSS 4, theme variables in `src/styles.css` |
| UI Components | shadcn/ui (Radix UI + Tailwind)                     |
| Toasts        | sonner                                              |
| Icons         | lucide-react                                        |
| Language      | TypeScript 6.0 (strict mode)                        |
| Deployment    | Netlify, via `@netlify/vite-plugin-tanstack-start`  |

## Directory Structure

```
├── public
│   └── favicon.ico
├── src
│   ├── components
│   │   ├── error-pages.tsx # Themed 404 and route error pages with home/retry actions.
│   │   ├── simpr       # Shared SIMPR UI pieces (headers, badges, empty states).
│   │   └── ui          # shadcn/ui controls, overlays, feedback, forms, and tables.
│   ├── examples
│   │   └── validated-form.tsx # Unmounted form pattern with validation, pending, error, and success states.
│   ├── lib
│   │   ├── fixtures.ts      # Stubbed data (swap for Netlify Database).
│   │   ├── simpr-store.tsx  # App state provider + useSimpr().
│   │   ├── booking-logic.ts # Conflict/duplicate rules, labels, lookups.
│   │   ├── dates.ts         # WIB date helpers.
│   │   ├── types.ts         # Domain types.
│   │   └── utils.ts    # cn() helper for merging Tailwind classes.
│   ├── routes
│   │   ├── __root.tsx  # HTML shell, <head> metadata (siteName, siteDescription), the tooltip provider, and the toast container.
│   │   ├── index.tsx   # Login page (/).
│   │   ├── _app.tsx    # Authenticated layout with sidebar.
│   │   └── _app/       # dashboard, peminjaman, rekap, kalender, pengaturan.
│   ├── router.tsx      # Creates the router from the generated route tree.
│   └── styles.css      # Tailwind import, theme variables for light and dark mode, base styles.
├── components.json     # shadcn/ui config, used by `npx shadcn add`.
├── netlify.toml        # Build command, publish directory, dev server ports.
├── package.json
├── tsconfig.json
└── vite.config.ts      # Vite path aliases and Tailwind, Netlify, TanStack Start, React plugins.
```

`src/routeTree.gen.ts` is generated by the router plugin when the dev server or build runs. Don't edit it.

Shared framework skill source lives in `frameworks/tanstack-start-react/.claude/skills` in this repository, separate from the standalone starter. Consult the matching framework/Netlify skills when available in a generated app; don't assume the starter contains a `.claude` directory.

## Key Concepts

### File-Based Routing

Route files in `src/routes/` define pages and endpoints:

- `__root.tsx` wraps every page.
- `index.tsx` is `/`.
- `about.tsx` would be `/about`.
- `api.*.ts` files are server API endpoints. See the `tanstack-start-api-routes` skill.

### Theme Variables

Colors and corner radius are CSS variables in `src/styles.css` (`--background`, `--foreground`, `--primary`, `--secondary`, `--muted`, `--accent`, `--destructive`, `--border`, `--radius`, and more), with a second set under `.dark`. Tailwind exposes them as classes such as `bg-primary`, `text-muted-foreground`, and `border-border`.

Set these variables for the product before you build any page. In components, use the variable classes instead of raw colors like `bg-white` or `text-gray-600`, so the whole site changes when a variable changes.

### UI Components

Ready-made components are in `src/components/ui/`. Use them before writing your own, and restyle them through the theme variables or their variants. Add more with `npx shadcn add <name>`. Show a toast by calling `toast()` from `sonner`; the container is already mounted in `__root.tsx`. `TooltipProvider` is mounted there too, so `Tooltip` works anywhere without its own provider.

| Need               | Components                                                         |
| ------------------ | ------------------------------------------------------------------ |
| Actions and status | Button, Badge, Progress, Skeleton, Alert, Sonner                   |
| Forms              | Input, Textarea, Label, Checkbox, RadioGroup, Switch, Select, Form |
| Overlays and menus | Dialog, Sheet, Popover, DropdownMenu, Tooltip                      |
| Content and layout | Card, Tabs, Accordion, Separator, Table                            |

Use `Form` with React Hook Form and the Zod resolver. Start from `src/examples/validated-form.tsx`; it isn't mounted or connected to a backend. Its required `onSubmit` callback must reject on failure. See [the form pattern](docs/forms.md) for HTTP submission and error handling.

Use Sheet for a mobile menu and DropdownMenu for short action lists. Give Dialog and Sheet an accessible title and description. Pair Checkbox, RadioGroup, Switch, and inputs with visible labels. Reserve tables for tabular data and wrap them in their provided scroll container.

### Design Choices

Palette: warm paper background, terracotta primary, dark ink sidebar. Fonts: Bricolage Grotesque (headings, `font-display`), Plus Jakarta Sans (body), JetBrains Mono (`font-mono`, for times, letter numbers, codes). Loaded from Google Fonts in `__root.tsx`.

- Set `--font-body` and `--font-heading` in `src/styles.css`. Use `font-display` for headings when the product needs a separate heading font.
- Use `max-w-content` for a page container and `max-w-reading` for long text. Keep consistent horizontal padding, such as `px-4 sm:px-6`, and a small repeated spacing scale, such as `gap-4`, `gap-6`, and `py-12`.
- Keep one main heading per page and a clear heading order. Use muted text for supporting copy, not essential low-contrast labels.
- Preserve focus rings. Give icon-only buttons an accessible name. Ensure actions work with a keyboard and on narrow screens.
- Use short color/opacity transitions. Add `motion-reduce:transition-none` or `motion-reduce:animate-none` when adding motion; don't make essential content depend on animation.
- Provide loading, empty, error, and success states for each data-driven screen. Skeletons should follow the shape of the content they replace.

### Routing and Server Data

Router types are registered in `src/router.tsx`, so use typed `Link` destinations and route parameters. The root route supplies the themed 404 page; the router's default error component supplies the safe retry/home page, including child-route SSR failures. Use `throw notFound()` for absent records; keep unexpected failures on the error path. See [routing conventions](src/routes/README.md).

Start with route loaders and server functions for server data. Validate server-function input with `.validator(...)`, keep secrets on the server, and handle HTTP failures before returning data. See [the data-fetching pattern](docs/data-fetching.md). Add TanStack Query only when client-side caching, mutations, or background refresh are needed.

### Browser Storage

Pages are rendered on the server first, where `window` and `localStorage` don't exist. Read `localStorage` inside `useEffect`, not during render or in a `useState` initializer, or the first render will differ from the server HTML and React will log a hydration error.

## Configuration Files

| File             | Purpose                                                                                          |
| ---------------- | ------------------------------------------------------------------------------------------------ |
| `vite.config.ts` | Vite path aliases and Tailwind, Netlify, TanStack Start, React plugins                           |
| `tsconfig.json`  | Strict TypeScript, with the `@/*` alias for `src/*`                                              |
| `netlify.toml`   | Builds with `vite build`, publishes `dist/client`, dev server on port 8888 proxying Vite on 3000 |

## Development Commands

Use Node 22.13+ on the Node 22 line, Node 24, or Node 26+. The installed lint and test tools set this minimum alongside the framework.

```bash
npm run dev        # Start the Vite dev server on port 3000
npm run build      # Production build
npm run typecheck  # Type-check with tsc; the build doesn't
npm run lint       # Check TypeScript and React Hooks rules
npm run format:check # Check formatting
npm run format     # Format project files
npm test           # Run local form, control, and error page tests
npm run preview    # Preview the production build
```

## Conventions

- Components: PascalCase. Utilities and hooks: camelCase. Route files: kebab-case.
- Import from `src` with the `@/` alias.
- TypeScript fails on unused locals and parameters, so remove what you don't use.
- Use React hooks for state.
- Run the dev server or build once to generate route types before type-checking a fresh copy.
- Run build, typecheck, lint, format:check, and tests before reporting completion. Verify changed user flows locally; a passing build doesn't prove an interaction works.

## Application Name

`siteName` / `siteDescription` in `src/routes/__root.tsx` are set to SIMPR. Pages set their own `<title>` via route `head()`.
