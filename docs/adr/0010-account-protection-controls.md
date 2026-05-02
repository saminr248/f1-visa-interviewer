# ADR 0010: Account Protection Controls

- **Status:** Accepted
- **Date:** 2026-05-01
- **Deciders:** Samin
- **Relates to:** [ADR 0007 — Forced Login with Public Landing Page](0007-forced-login-landing-page.md)
- **See also:** [ADR 0008 — User Identifier, Verification & SSO Strategy](0008-identifier-verification-sso.md), [ADR 0009 — Password Policy](0009-password-policy.md)

## Context

With authentication required on all app routes (ADR 0007), the login and registration surfaces become the primary attack entry points. Four categories of abuse are in scope:

1. **Brute-force / credential stuffing** — repeated login attempts against known or guessed passwords
2. **Bot signups** — automated account creation at scale
3. **Account enumeration** — probing the registration/login flow to determine which email addresses have accounts
4. **Multi-account abuse** — bypassing per-user LLM usage limits by creating many accounts

Each control below is implemented via Clerk dashboard configuration with no custom code. The decisions reflect a calibration between security posture and proportionality to the app's threat model (hobby scale, non-critical data, solo operator).

## Decisions

### Brute-force lockout: 20 attempts, 1-hour timeout

**Decided:** Account lockout triggers after 20 consecutive failed login attempts. Lockout duration is 1 hour.

**Reasoning:**

*Why 20, not the Clerk default of 100:* 100 attempts gives an automated attacker meaningful room for credential stuffing before triggering a lockout. A legitimate user who has forgotten their password will realistically try 3–5 times before switching to password reset — not 20. A user reaching attempt 20 has either forgotten their credentials (and should reset) or is a bot. 20 is a defensible threshold that cuts off automated attacks early without locking out real users.

*Why 1 hour:* Long enough to disrupt automated attack tooling, which typically retries continuously. Short enough that a real user who is inadvertently locked out (e.g., a shared device with a cached wrong password) is not blocked from the app for a disproportionate duration. The app is not time-critical — missing access for one hour has no material consequence for a visa prep session.

---

### Bot signup protection: Enabled

**Decided:** Clerk's bot signup protection is turned on (CAPTCHA / device fingerprinting at registration).

**Reasoning:** Automated signups create three problems:
1. They inflate MAU counts against Clerk's free-tier limit (10k MAU), consuming capacity without representing real users.
2. Each account can trigger LLM API calls, directly inflating cost.
3. Bot accounts create noise in session data and make abuse detection harder.

Since the app is login-required, every account activation has a potential cost attached. Bot protection at the registration step is the cheapest point to intercept this. Clerk's implementation handles the mechanism (CAPTCHA or fingerprint challenge) without additional infrastructure or code.

---

### User enumeration protection: Bulk mode

**Decided:** Bulk enumeration protection enabled. Strict mode not used.

**Two options available in Clerk:**
- **Bulk:** Rate limits prevent automated harvesting of the registered email list in bulk, but a targeted single-address probe (e.g., trying to register one specific email and observing the error) can still reveal whether that address has an account.
- **Strict:** Response timing and messaging are made identical regardless of account existence, preventing even single-address enumeration. Requires careful implementation across all auth flows (registration, login, password reset) to avoid timing side-channels.

**Reasoning for Bulk:** The realistic attacker profile for this app is opportunistic automated scanning — bots looking for registered addresses to target with credential stuffing or phishing campaigns. Bulk protection defeats this class of attack. Strict mode would be warranted for apps whose user base includes high-risk individuals (domestic violence survivors, journalists, activists) where a targeted adversary knowing "does this person have an account here" is itself a security concern. For a visa interview prep app, that scenario is not a realistic threat. Bulk is proportional; Strict is overhead without meaningful risk reduction at this scale.

Can be upgraded to Strict if the threat model changes (e.g., the app gains a large user base, or the nature of the data stored changes).

---

### Disposable email addresses: Blocked

**Decided:** Registrations using disposable / temporary email providers (Mailinator, Guerrilla Mail, 10MinuteMail, etc.) are rejected.

**Reasoning:** Disposable addresses are the primary tool for multi-account creation without tracing. Each additional account:
- Counts against Clerk's MAU free-tier limit
- Represents a separate LLM usage budget that can be exhausted by a single abusive user cycling through accounts

Blocking disposable addresses does not affect legitimate users, who uniformly have persistent email addresses (personal or institutional). The cost is zero — Clerk maintains a blocklist of known disposable domains. This is the cheapest available control against multi-account abuse.

## Consequences

**Positive**
- Brute-force window narrowed from 100 to 20 attempts — meaningful reduction in credential stuffing viability.
- Bot signup protection prevents free-tier MAU exhaustion and LLM cost inflation from automated accounts.
- Bulk enumeration protection stops automated email harvesting against the user base.
- Disposable email blocking removes the easiest multi-account creation path.
- All controls are Clerk configuration — zero custom code, zero maintenance surface.

**Negative / accepted tradeoffs**
- 1-hour lockout could frustrate a legitimate user on a shared device with a cached wrong credential. Accepted; password reset is available as an immediate workaround.
- Bulk (not Strict) enumeration leaves single-address probing possible. Accepted as proportional to threat model; revisit if threat model changes.
- Disposable email blocking may rarely catch a legitimate user who habitually uses a disposable alias for all signups. Accepted — the app requires persistent account access, making a disposable address a poor fit regardless.
