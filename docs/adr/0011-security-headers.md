# ADR 0011: Security Response Headers

- **Status:** Accepted
- **Date:** 2026-05-02
- **Deciders:** Samin

## Context

The application serves no HTTP security headers beyond `poweredByHeader: false` (which suppresses the `X-Powered-By: Next.js` header). Without explicit security headers, browsers apply permissive defaults that leave users vulnerable to:

- **Clickjacking** — an attacker embeds our app in a hidden iframe on their site, tricking users into performing actions (e.g., deleting a chat, submitting PII) without realizing it.
- **MIME-type sniffing** — a browser misinterprets an uploaded file's content type, potentially executing it as JavaScript.
- **Protocol downgrade** — an attacker on a shared network (airport WiFi, coffee shop) forces the connection from HTTPS to HTTP, exposing session cookies and interview transcripts in plaintext.
- **XSS (Cross-Site Scripting)** — without a Content Security Policy, a successful injection can load arbitrary scripts from any domain.
- **Cross-origin data leaks** — without explicit cross-origin policies, other sites can reference our window object or embed our resources.

This maps to threat **I-4** in the application's threat model (missing security headers enable clickjacking and content sniffing).

## Decision

Add 10 security response headers to every route via `next.config.ts`'s `headers()` function. This is Next.js's built-in mechanism for static header configuration — no custom middleware needed, works on both Vercel and self-hosted deployments.

### Headers added

| Header | Value | Attack it mitigates |
|--------|-------|---------------------|
| `Strict-Transport-Security` | `max-age=63072000; includeSubDomains; preload` | Protocol downgrade, cookie theft over HTTP |
| `X-Content-Type-Options` | `nosniff` | MIME-type confusion attacks |
| `X-Frame-Options` | `DENY` | Clickjacking (legacy browser fallback) |
| `Content-Security-Policy` | See below | XSS, unauthorized script/resource loading |
| `Referrer-Policy` | `strict-origin-when-cross-origin` | Referrer URL leaking interview paths to external sites |
| `Permissions-Policy` | `camera=(), microphone=(), geolocation=(), payment=()` | Malicious scripts activating device APIs |
| `X-DNS-Prefetch-Control` | `on` | (Performance) Allows DNS prefetch for external resources |
| `Cross-Origin-Opener-Policy` | `same-origin` | Cross-origin window reference attacks (Spectre-class) |
| `Cross-Origin-Resource-Policy` | `same-origin` | Hotlinking, cross-origin data exfiltration |
| `X-Permitted-Cross-Domain-Policies` | `none` | Legacy Flash/PDF cross-domain policy loading |

### Content-Security-Policy breakdown

```
default-src 'self';
script-src 'self' 'unsafe-inline' 'unsafe-eval' https://clerk.accounts.dev https://*.clerk.accounts.dev;
style-src 'self' 'unsafe-inline';
img-src 'self' blob: data: https://avatar.vercel.sh https://*.public.blob.vercel-storage.com https://img.clerk.com;
font-src 'self';
connect-src 'self' https://clerk.accounts.dev https://*.clerk.accounts.dev https://api.openai.com wss:;
frame-src https://clerk.accounts.dev https://*.clerk.accounts.dev;
frame-ancestors 'none';
base-uri 'self';
form-action 'self';
upgrade-insecure-requests;
```

**Why each directive:**
- `default-src 'self'` — everything not explicitly listed can only load from our own origin
- `script-src` includes `unsafe-inline` and `unsafe-eval` because Next.js App Router injects inline scripts for hydration and uses eval in development. Clerk's auth widgets also load scripts from their domain.
- `style-src 'unsafe-inline'` — Next.js and Tailwind inject styles via `<style>` tags
- `img-src` whitelists our image sources: Vercel avatars, blob storage for uploads, Clerk profile pictures
- `connect-src` allows API calls to Clerk (auth) and OpenAI (LLM inference), plus WebSocket for streaming
- `frame-src` allows Clerk's auth iframe (used for session management)
- `frame-ancestors 'none'` — no site may embed us in an iframe (modern clickjacking protection, supersedes X-Frame-Options)
- `upgrade-insecure-requests` — forces all subresource requests to HTTPS even if originally HTTP

### Headers intentionally NOT included

| Header | Reason |
|--------|--------|
| `X-XSS-Protection` | Deprecated. The XSS auditor in older Chrome was removed in 2019 because it could be weaponized to *create* vulnerabilities. CSP is the correct replacement. |
| `Cross-Origin-Embedder-Policy` | Requires all subresources to opt in via CORP. Would break Clerk iframes and external images. Not needed without SharedArrayBuffer usage. |

## Consequences

**Positive**
- Immediate protection against clickjacking, protocol downgrade, and MIME confusion — zero application code changes required.
- CSP restricts where scripts/resources can load from, significantly reducing XSS blast radius.
- securityheaders.com score moves from F to A/A+.
- Strong interview talking point: demonstrates understanding of defense-in-depth at the transport layer.

**Negative / accepted tradeoffs**
- CSP uses `unsafe-inline` and `unsafe-eval` for Next.js compatibility. This weakens XSS protection compared to a nonce-based policy. Accepted because Next.js App Router doesn't support per-request nonces without custom middleware. Can be tightened in a future ADR if Next.js adds nonce support.
- HSTS with `preload` is irreversible once submitted to the preload list. We include the directive but will not submit to hstspreload.org until the production domain is finalized.
- `Cross-Origin-Resource-Policy: same-origin` means our images cannot be hotlinked by other sites. This is intentional — interview data should not be embeddable elsewhere.
