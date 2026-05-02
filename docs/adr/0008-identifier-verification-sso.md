# ADR 0008: User Identifier, Verification & SSO Strategy

- **Status:** Accepted
- **Date:** 2026-05-01
- **Deciders:** Samin
- **Relates to:** [ADR 0007 — Forced Login with Public Landing Page](0007-forced-login-landing-page.md)
- **See also:** [ADR 0009 — Password Policy](0009-password-policy.md), [ADR 0010 — Account Protection Controls](0010-account-protection-controls.md)

## Context

With forced login adopted in ADR 0007, concrete decisions were needed about how users identify themselves to the system and through which channels they are allowed to authenticate. These decisions determine the registration experience, the login UX, and how user identity is established and verified.

Goals:
- Maximize the chance a returning user can find their account without support
- Verify that the identity being registered actually belongs to the person registering it
- Allow low-friction alternative authentication paths without expanding the attack surface unnecessarily

## Decisions

### Identifier: Email address only

**Decided:** Email address is the sole account identifier. No username field.

**Reasoning:** The app's use pattern is infrequent — a user typically goes through one or two visa application cycles, with gaps of months between sessions. In that context, a chosen username is very likely to be forgotten. An email address, by contrast, is the one identifier people reliably remember across long gaps. Removing username also eliminates a second lookup surface with no compensating benefit for this audience.

Phone number was considered and rejected — see below.

---

### Phone number: Disabled

**Decided:** No phone number collection. No SMS-based authentication or verification.

**Reasoning:** SMS verification adds per-message cost (billed via Twilio through Clerk), complicates the registration form, and is unnecessary given that email verification already covers the account ownership goal. For an app at hobby scale with no time-critical access requirement, the cost and complexity of SMS is not justified.

---

### Email verification: Mandatory

**Decided:** Email verification is required before account activation. The user must click a confirmation link sent to the registered address before they can log in.

**Reasoning:**
- **Ownership proof:** Prevents registration with someone else's email address, which would lock the real owner out of the address for account recovery.
- **Typo catch:** A mistyped email at registration is caught immediately, before it becomes a support problem at login or password reset.
- **Lightweight second factor:** Since no TOTP or hardware-key MFA is configured (accepted tradeoff at this scale), email verification is the only out-of-band confirmation step. The user must have access to both the password and the inbox to activate an account — a meaningful but low-friction security property.

---

### SSO: Google and Apple only

**Decided:** Two SSO providers are offered alongside email/password: Google and Apple. No others.

**Why SSO at all:** One-click login via a trusted third-party significantly reduces signup friction. Users who already have Google or Apple accounts get into the app faster, and the identity verification burden is delegated to providers who already enforce it rigorously.

**Why only two providers:** Each additional OAuth provider is an additional attack surface — misconfigured redirect URIs, provider-side credential breaches, consent-screen phishing, and OAuth flow edge cases all multiply with provider count. Two is the minimum viable set for broad coverage without unnecessary complexity for a solo-maintained app.

**Why Google:** The dominant global identity provider. High adoption among the target user base — Bangladeshi and international students applying to US universities are overwhelmingly Google Workspace or Gmail users.

**Why Apple:** Apple mandates that any iOS/macOS app offering third-party sign-in must also offer Sign in with Apple. Including it now, at zero marginal cost, avoids a forced migration if a native mobile wrapper is added later. Apple also has meaningful device-level market share in the target geography.

**Why not Facebook, GitHub, LinkedIn, Microsoft, etc.:**
- Facebook: brand trust concerns; users increasingly reluctant to link Facebook identity to new services.
- GitHub: developer-skewed; not relevant to the visa applicant audience.
- LinkedIn: professional context mismatch; adds friction without coverage gain.
- Microsoft: low prevalence in target demographic relative to Google.
- Each additional provider is one more OAuth integration to monitor for security advisories and breaking changes.

## Consequences

**Positive**
- Email-only identifier removes a common UX failure mode (forgotten username) at no cost.
- Mandatory email verification gives meaningful account ownership assurance with minimal extra friction.
- Two SSO options cover the vast majority of target users while keeping OAuth attack surface minimal.
- Apple SSO included proactively costs nothing now and prevents a breaking change later.

**Negative / accepted tradeoffs**
- No phone number means no SMS-based MFA. Email verification is the only out-of-band step. Acceptable at current scale; revisit if the app stores more sensitive personal data.
- Requiring email verification adds a one-time extra step at signup. Accepted as a worthwhile security and data-quality tradeoff.
- Two SSO providers only — users who prefer other providers (Microsoft, Facebook) must use email/password. Accepted as proportional to threat model and maintenance burden.
