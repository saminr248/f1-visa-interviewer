# ADR 0009: Password Policy

- **Status:** Accepted
- **Date:** 2026-05-01
- **Deciders:** Samin
- **Relates to:** [ADR 0007 — Forced Login with Public Landing Page](0007-forced-login-landing-page.md)
- **See also:** [ADR 0008 — User Identifier, Verification & SSO Strategy](0008-identifier-verification-sso.md)

## Context

The app requires a password (alongside SSO as an alternative — see ADR 0008). With a password requirement established, concrete policy decisions were needed: what makes a password acceptable, and how do we guide users toward stronger choices without creating unnecessary friction.

The primary reference is **NIST Special Publication 800-63B** (Digital Identity Guidelines, 2017; updated 2024), which represents current US federal guidance on password policy and is widely adopted as the industry baseline.

## Decisions

### Password authentication: Required

**Decided:** Password-based login is enabled. Passwordless-only (magic link / OTP) is not used.

**Reasoning:** A passwordless flow requires inbox access on every login. For a returning user on their own device, this is slower than typing a remembered password. SSO (Google, Apple) already covers the "no password to remember" use case for users who prefer it. Password remains available as a reliable fallback that works without inbox access.

---

### Complexity rules: None

**Decided:** No character-class requirements — no mandatory uppercase, lowercase, number, or special character rules.

**Reasoning:** NIST SP 800-63B explicitly recommends against complexity rules. The research basis: complexity requirements produce predictable substitution patterns (`P@ssw0rd!`, `Tr0ub4dor&3`) that are well-known to cracking tools, while generating genuine user frustration. The security gain is marginal; the friction is real. Removing them aligns policy with current NIST guidance and reduces unnecessary registration abandonment.

---

### Minimum length: 8 characters

**Decided:** 8-character minimum password length.

**Reasoning:** NIST recommends a 15-character minimum for user-chosen passwords in standard-assurance scenarios. For a hobby app whose threat model does not include high-value targets, 15 characters is disproportionate friction. The tradeoff: 8 characters is a widely understood baseline that significantly narrows brute-force space compared to no minimum, while remaining achievable for all users. This deviation from NIST's recommendation is accepted and documented explicitly rather than left implicit.

The gap between 8 and 15 is partially compensated by the compromised password check and strength estimation (see below), which catch weak passwords within the 8+ character range.

---

### Compromised password rejection: Enabled

**Decided:** Passwords found in known breach databases are rejected at registration and password reset.

**Reasoning:** Credential stuffing — reusing passwords leaked from other services — is the most common real-world account takeover vector. NIST SP 800-63B explicitly recommends checking new passwords against breached credential lists. Clerk's built-in check (backed by HaveIBeenPwned or equivalent, using k-anonymity to avoid sending the full password hash) covers this with no additional infrastructure. A user choosing a breached password is warned and must choose another; this happens at the only two moments it matters (registration and reset), not at every login.

---

### Strength estimation: zxcvbn

**Decided:** Client-side password strength is estimated using zxcvbn and shown to the user during registration as a visual meter.

**Reasoning:** zxcvbn (Dropbox, open source) models real-world cracking patterns — dictionary words, keyboard walks, common substitutions, names, dates — rather than naive entropy calculations based on character class counts. Showing the estimate in real time guides users toward genuinely stronger passwords without hard-blocking them above the minimum length threshold. It is advisory, not a gate (the gate is minimum length + breach check). This avoids creating a confusing situation where a technically valid password is rejected by an opaque strength algorithm.

## Consequences

**Positive**
- Policy reflects current NIST SP 800-63B guidance — directly citable in security-engineer interviews.
- Compromised password check addresses the highest-probability real-world attack vector at zero operational cost.
- No complexity rules reduces registration friction and eliminates predictable substitution patterns.
- zxcvbn guidance nudges users toward stronger passwords without hard rejections.

**Negative / accepted tradeoffs**
- 8-character minimum is below NIST's recommended 15. Accepted for hobby-app scale; explicitly documented so the tradeoff is visible.
- zxcvbn is advisory only — a determined user can still set a weak-but-novel 8-character password that passes the breach check. Accepted as proportional to the app's threat model.
- No TOTP or hardware-key MFA to compensate for the lower minimum length. Email verification (ADR 0008) is the only out-of-band step. Revisit if threat model changes.
