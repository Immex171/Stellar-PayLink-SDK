# Contributing to Stellar PayLink SDK

Thank you for your interest in contributing! This project is designed to be modular and PR-friendly — each part can be worked on independently.

---

## Getting started

### 1. Fork the repository

Open the repository on GitHub and click **Fork**. Keep the default fork name
unless you have a reason to rename it.

### 2. Clone your fork

```bash
git clone https://github.com/your-username/Stellar-PayLink-SDK
cd stellar-paylink-sdk
git remote add upstream https://github.com/Immex171/Stellar-PayLink-SDK.git
```

### 3. Install dependencies

```bash
npm install
```

### 4. Set up environment

```bash
cp .env.example apps/web/.env.local
```

### 5. Run the frontend

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### 6. Run SDK tests

```bash
cd packages/sdk
npm test
```

---

## Project structure

The repo is a monorepo with two workspaces:

| Workspace | Path | What to change |
|-----------|------|----------------|
| SDK | `packages/sdk/` | Core TypeScript SDK, types, validation |
| Frontend | `apps/web/` | Next.js pages, components, hooks |

Stellar integration lives in `apps/web/lib/stellar/`.

---

## How to pick an issue

1. Browse [open issues](https://github.com/stellar-paylink/stellar-paylink-sdk/issues)
2. Look for issues labelled **good first issue** if you're new to the project
3. Comment on the issue to let others know you're working on it
4. Open a PR when ready

---

## First PR walkthrough

Use this flow for small documentation, SDK, or frontend issues.

### 1. Sync your fork

Before starting, make sure your local `main` branch matches upstream:

```bash
git checkout main
git fetch upstream
git merge --ff-only upstream/main
git push origin main
```

### 2. Create a feature branch

Name the branch after the issue or task:

```bash
git checkout -b docs/issue-134-contributing-guide
```

Examples:

```bash
git checkout -b sdk/validate-custom-assets
git checkout -b frontend/checkout-empty-state
git checkout -b docs/nextjs-integration-guide
```

### 3. Make a focused change

Keep the PR scoped to one issue. If you notice unrelated cleanup while working,
open a separate issue or PR for it.

Common paths:

| Change type | Primary files | Typical validation |
|---|---|---|
| SDK behavior | `packages/sdk/src/`, `packages/sdk/tests/` | `npm test --workspace=packages/sdk -- --runInBand` |
| SDK examples | `packages/sdk/examples/` | SDK build and tests |
| Frontend UI | `apps/web/app/`, `apps/web/components/` | `npm run build --workspace=apps/web` |
| Docs | `README.md`, `docs/`, `packages/sdk/README.md` | `git diff --check` and link review |

### 4. Run the right checks

Run the smallest checks that cover your change, plus any broader build that is
affected.

For SDK changes:

```bash
npm test --workspace=packages/sdk -- --runInBand
npm run build --workspace=packages/sdk
```

For frontend changes:

```bash
npm run build --workspace=apps/web
```

For all changes:

```bash
git diff --check
```

If a check fails because of an existing unrelated issue, mention that in the PR
body and include the command output summary.

### 5. Commit and push

Use a short commit message that describes the change:

```bash
git status --short
git add README.md docs/NEXTJS_INTEGRATION.md
git commit -m "docs: add Next.js integration guide"
git push -u origin docs/nextjs-integration-guide
```

### 6. Open the pull request

Open a PR from your fork branch into `Immex171/Stellar-PayLink-SDK:main`.
Use a clear title and include:

```markdown
## Summary
- what changed
- why it matters

## Validation
- npm test --workspace=packages/sdk -- --runInBand
- npm run build --workspace=packages/sdk
- git diff --check

Closes #123
```

If the PR touches UI, include screenshots or a short screen recording when
possible. If you cannot include media, describe the viewport and state you tested.

### 7. During review

After opening the PR:

- Watch for maintainer comments and requested changes.
- Keep follow-up commits on the same branch.
- Do not force-push after review starts unless you need to clean a broken branch.
- If Vercel asks for team authorization, wait for a maintainer; that is a repo
  permission step, not a code failure.
- When a reviewer asks for a change, reply after pushing the fix and list the
  validation commands you reran.

---

## PR guidelines

- Keep PRs focused — one feature or fix per PR
- Write or update tests for any SDK changes
- Follow the existing code style (TypeScript strict mode)
- Add a clear description to your PR explaining what and why
- Reference the related issue with `Closes #123`

---

## SDK changes

When adding or changing SDK behaviour:

1. Edit `packages/sdk/src/`
2. Add or update tests in `packages/sdk/tests/`
3. Run:

   ```bash
   npm test --workspace=packages/sdk -- --runInBand
   npm run build --workspace=packages/sdk
   ```

4. Update `packages/sdk/README.md` if the public API changes

---

## Frontend changes

When adding or changing frontend pages or components:

1. Edit `apps/web/app/` or `apps/web/components/`
2. Keep to the design system in `tailwind.config.ts` (colors, fonts, spacing)
3. Test on mobile viewport (the app must be responsive)
4. Run:

   ```bash
   npm run build --workspace=apps/web
   ```

5. Add screenshots or a GIF to the PR when the visual state changes

---

## Design system

All UI must follow the design tokens defined in `tailwind.config.ts`:

| Token | Value | Use for |
|-------|-------|---------|
| `bg-bg-primary` | `#050816` | Page backgrounds |
| `bg-bg-secondary` | `#080D1F` | Section backgrounds |
| `bg-bg-card` | `#0F172A` | Cards |
| `brand-primary` | `#6D5DFB` | Primary buttons, active states |
| `brand-accent` | `#00D1FF` | Accent highlights |
| `text-text-primary` | `#F8FAFC` | Main text |
| `text-text-secondary` | `#CBD5E1` | Body text |
| `text-text-muted` | `#94A3B8` | Labels, captions |
| `status-success` | `#22C55E` | Success states |
| `status-warning` | `#F59E0B` | Expiry warnings |
| `status-danger` | `#EF4444` | Errors |

---

## Commit style

```
feat: add QR code download button
fix: reject USDC payment without issuer
docs: update TESTNET_SETUP.md
test: add validateMemo edge cases
```

---

## Questions?

Open a [GitHub Discussion](https://github.com/stellar-paylink/stellar-paylink-sdk/discussions) or file an issue. All skill levels welcome.
