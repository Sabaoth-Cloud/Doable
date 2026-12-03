# Doth repository rules

Doth is an AI app builder by SabaothCloud, built on a fork of Doable (MIT). This file is the rulebook for working in this repo; it is more current than `README.md` and `CONTRIBUTING.md`, which still describe upstream Doable.

## Commands

pnpm 9.15.4, Node 22, Turborepo, Postgres 16.

- `pnpm install --frozen-lockfile`
- `pnpm type-check`, `pnpm lint`, `pnpm test:contracts`: what CI runs (`.github/workflows/ci.yml`). All three must pass before a PR.
- `pnpm dev` (or `dev:web`, `dev:api`, `dev:ws`), `pnpm db:migrate`

Workspaces: `apps/web` (Next.js 16, React 19, Tailwind v4), `services/api` (Hono), `services/ws` (Yjs), `packages/*`, `mcp-servers/*`.

## Branches, commits, releases

- Never push to `main`. Branch from `main` as `feat/…`, `fix/…`, `chore/…` and open a PR into `main`. One concern per PR.
- Conventional commits. semantic-release reads them on `main` to tag GitHub releases and versioned images (`feat` = minor, `fix` = patch). Never push `v*` tags by hand.
- No AI attribution in commits, PRs, comments or docs.

## License

- Keep `LICENSE` (upstream MIT copyright and permission notice) and `NOTICE.md` (third-party attributions) intact. These are the only places the upstream name may remain once the rename is complete.

## Brand: Botanical Signal

- Tokens live in `apps/web/src/app/globals.css` (HSL `--brand-*` scale, semantic light/dark tokens, `--doth-chartreuse`). Use tokens and Tailwind classes, never raw hex in components.
- Fonts come from `next/font/google` in `apps/web/src/app/layout.tsx`: `font-display` (Bricolage Grotesque), `font-sans` (Plus Jakarta Sans), `font-mono` (IBM Plex Mono).
- Acid Chartreuse is a fill (with chartreuse-ink text) or text on dark pine only, never text on light surfaces.
- Copy: the product is "Doth"; the company is "SabaothCloud", one word. No em dashes, no emoji or Unicode symbols in UI (use `lucide-react`), no unverifiable claims (uptime, regions).
- Check every page you touch at 360px width and on desktop.

## Engineering

- Next.js 16 differs from older versions: read `node_modules/next/dist/docs/` before using an API new to this repo.
- Reuse existing modules and components before adding code or dependencies. Keep diffs focused.
- Comments explain only what the code cannot (a reason or constraint), never narrate a change.
- Review changed code for security before opening a PR: auth and workspace checks on every route, validated input, no secrets in code or logs, isolation of generated apps preserved.
