# ADR 0012: CI/CD Security Pipeline

- **Status:** Accepted
- **Date:** 2026-05-02
- **Deciders:** Samin

## Context

The application has no CI/CD pipeline. Vercel auto-deploys every push to `main`, which means broken code, leaked secrets, or known-vulnerable dependencies can ship to production unchecked. The threat model (`docs/threat-model.md`) documents risks like prompt injection (T-1, T-2) and PII exposure (I-1), but nothing enforces code-level security checks before deployment.

For a security-focused portfolio project, the absence of automated scanning is the first thing an interviewer would notice. Industry standard is to "shift left" — catch issues at the pull request stage, not in production.

## Decision

Add a single GitHub Actions workflow (`.github/workflows/security.yml`) with four parallel jobs, plus a Dependabot configuration for automated dependency updates.

### Pipeline jobs

| Job | Tool | What it catches |
|-----|------|-----------------|
| `quality` | TypeScript (`tsc --noEmit`) + Biome | Type errors, lint violations, formatting drift |
| `semgrep` | Semgrep (rulesets: `p/default`, `p/nextjs`, `p/typescript`) | Code-level vulnerabilities: injection, XSS patterns, unsafe API usage, Next.js-specific issues |
| `gitleaks` | gitleaks v2 | Accidentally committed secrets (API keys, tokens, passwords) in any commit |
| `dependency-audit` | `pnpm audit --prod` | Known CVEs in production dependencies |

### Tool choices

**Semgrep** over CodeQL (GitHub's built-in SAST): Semgrep has stronger JavaScript/TypeScript rule coverage out of the box, including a dedicated `p/nextjs` ruleset. Its rule syntax (YAML with code patterns) is more approachable for learning than CodeQL's query language. Both are free; Semgrep's managed rulesets require no account.

**gitleaks** over truffleHog: gitleaks has a simpler GitHub Action integration (one step, no config file needed) and a lower false-positive rate. truffleHog is more powerful for enterprise use but overkill for a solo project.

**`pnpm audit --prod --audit-level=critical`** over Snyk or npm audit: `pnpm audit` works natively with the existing lockfile and requires no external account. Snyk offers a richer UI but requires signup. `npm audit` would work but adds confusion when the project uses pnpm. `--audit-level=critical` blocks merges on critical CVEs only — current high-severity findings are all in transitive dependencies (e.g., `drizzle-orm → kysely`, `@streamdown/mermaid → mermaid → lodash-es`) with no direct fix path available until upstream packages publish updates.

**Dependabot** for both npm packages and GitHub Actions versions: free, built into GitHub, zero-config beyond a YAML file. Monitors for new CVEs and opens PRs automatically. Covers supply chain risk in the CI pipeline itself (pinned Action versions).

### Structural decisions

**One workflow, four parallel jobs** rather than four separate workflow files. The jobs run concurrently (total time = slowest job, not sum of all), and a single file is easier to explain in an interview walkthrough. Branch protection checks are simpler to configure against one workflow.

**Playwright e2e tests excluded** from this pipeline. They require a running database and environment variables (Clerk keys, Neon connection string) that should not be stored in CI secrets for a portfolio project. E2e tests remain a local concern for now.

**`permissions: contents: read`** at the workflow level — principle of least privilege. The pipeline only needs to read code; it should never write to the repo, create issues, or modify deployments.

## Consequences

**Positive**
- Every PR is automatically scanned for type errors, lint violations, known CVEs, leaked secrets, and code-level security patterns before it can merge.
- Defense-in-depth: four independent tools cover different attack surfaces. No single tool catches everything, but together they form a meaningful security gate.
- Strong portfolio signal: demonstrates understanding of shift-left security, SAST, secret scanning, dependency management, and CI/CD pipeline design.
- Dependabot keeps dependencies current without manual effort, reducing the window of exposure to known vulnerabilities.

**Negative / accepted tradeoffs**
- Semgrep's free rulesets may produce false positives. Accepted — individual findings can be suppressed with `# nosemgrep` comments plus a justification (e.g., `unsafe-inline` in CSP is documented in ADR 0011).
- `pnpm audit` flags vulnerabilities in transitive dependencies with no available fix. Accepted — the gate uses `--audit-level=critical` so high-severity transitive dep issues don't block merges. If/when upstream packages publish fixes, Dependabot will open a PR and the audit will pass automatically.
- gitleaks' first run scans full git history (`fetch-depth: 0`) and may take several minutes. Subsequent PR runs are incremental. If old commits contain rotated secrets, a `.gitleaks.toml` allowlist can be added. The `gitleaks-action@v2` wrapper requires a paid license key even for free tiers; we install the gitleaks CLI directly instead to avoid this.
- Biome's formatter is excluded from `.vscode/` — those files use Windows CRLF line endings that fail Biome's LF check on Linux CI runners. They are editor config, not source code.
- The `semgrep/semgrep` container image is ~1.5 GB. First workflow run will be slower while GitHub caches the image. No action needed — this is a one-time cost.
