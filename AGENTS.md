# Pharmly contributor instructions

## Start here
- This is the pharmacy product by Sunniva AI. Keep it independent of the agency site. Read this file, the current README, approved decisions, relevant migrations and tests, then inspect git status and the scripts in package.json before editing. Preserve other people's changes.
- The approved scope and current source take precedence over historical screenshots. Distinguish observed behavior, proposals and unverified assumptions. Record consequential changes and regression tests. When requirements conflict, explain the impact before committing to a consequential decision.
- Use the smallest maintainable solution that meets the requirement. Prefer the existing stack and browser primitives. Document dependency need, maintenance, licence and security implications. No copied competitor assets, code or marketing text.
- Keep commits focused. No force pushes, destructive resets, unattended migrations, external outreach, live payment tests or production deployments without specific authorization.

## Never publish by accident
- Never put internal briefs, private proposals, identifiable records, real stock exports, personal data, support messages, secrets, session state, local databases, traces or screenshots containing real details in Git. Include placeholder-only .env.example. Inspect staged content and history before making a repository public.
- No unsupported claims of certification, government approval, legal compliance, uptime, outcomes, pricing, customers, partnerships or testimonials. Use clearly marked fictional stores in tests and demos. Never claim seamless ERP sync for a file import.
- No patient intake, medical advice, substitution suggestions, medicine ordering, medicine payments or delivery. The annual platform fee is for the website service. Label any test checkout, OTP or notification simulation. Never display success without the corresponding authoritative result.
- Do not assume a price, SLA, refund policy, legal identity, tax treatment, official phone, merchant account, approved domain or messaging credentials. Missing live configuration disables that action. Keep preview and support alternatives honest.

## Engineering invariants
- Strict TypeScript. Validate all server inputs. Resolve owner and tenant from the authenticated session. Check authorization on every action including image reads, exports, preview, billing and jobs. Restrict persistence to the server role and scope every application access by account. Scope caches by tenant and locale. Explicitly allowlist public fields. Never expose private contacts, raw files, internal notes, quantities or retail purchase prices through markup, API, caches, metadata or logs.
- Production and local simulations must be isolated. Use session expiry and revocation, secure host-only cookies, request origin validation, rate limits and vetted password hashing. One-time codes must expire, be purpose bound and have limited attempts. Never log codes, searches, credentials or raw uploads.
- Do not execute spreadsheet formulas or macros. Cap files and expansion. Reject ambiguous or unsafe data with actionable row errors. Decimal money uses integer paise. Preserve identifiers as text. Missing stock is unknown, zero is unavailable. Never guess a price or merge products across strengths, packs or companies.
- Full imports replace only after an explicit preview confirmation. Bind preview to tenant, digest and base version. Require removal acknowledgement. Refuse stale previews. Make publication atomic and idempotent. Manual additions preserve unrelated rows and the original full-check timestamp.
- Keep drafts private. Publication requires owner intent, complete authorized public data and an active trial or paid plan. Public pricing requires explicit hospital mode and both prices. Recheck expiry on every public surface including QR routes, directory, cache, images and sitemap. Keep store addresses stable.
- Verify provider signatures and payment amount, currency, order, tenant and capture before activation. Deduplicate callbacks and renewals. Respect reminder preferences. Limit retries, handle timeouts and make failures visible to authorized operators. Use synthetic data and local test transports by default.

## Product and design
- Serve retail owners, hospital pharmacies and customers in English and Hindi. Translate validation, emails, reminders, empty and error states as well as navigation. Keep medicine names, licence numbers and proper names intact. Use rupees and Asia/Kolkata for display.
- Keep the sales page grounded in the actual product. Show a sample store and safe stock preview. Use the approved identity and shared tokens. Keep typography readable on low-cost phones. Clear next action, labelled fields, keyboard access, visible focus, status text independent of color, native scrolling and reduced-motion support.
- Server-render indexable content with self-canonicals and reciprocal localized links. Exclude drafts, private routes, search queries, thin districts, test sites and expired content from discovery. Robots rules are never access control. Structured data must match visible, approved information.

## Definition of done
- Reproduce the issue or define the expected outcome first. Add a failing targeted test, implement the smallest complete change, run it again and check adjacent flows. Use the repository’s actual scripts. Required checks are npm run lint, npm run typecheck, npm test, npm run build and npm run test:e2e. Report unavailable checks honestly.
- For tenant, publication or payment changes exercise negative cases with two tenants, duplicate events, failure and retry. For imports verify malformed files, removals, empty results, unknown stock, conflicts and rollback. For UI changes inspect 320, 390, 768 and 1440 px, both languages, keyboard, zoom, reduced motion, console errors, links and print where applicable.
- Review changes and staged filenames. Keep setup, migrations, example configuration, recovery notes and tests in sync. State what changed, commands and results, assumptions, unverified integrations, blockers and any local preview URL. A successful build alone is insufficient evidence of a working flow.


## Approved product decisions
- Write the next action in plain language for first-time phone users. Keep the Hindi switch, tap-to-call and WhatsApp enquiry visible. Use the approved public Pharmly enquiry number only for the service, never as a fallback contact on customer stores. Use the shop’s own approved number there.
- Pharmly by Sunniva AI. Dark marketing site, light owner workspace and mobile-first shop. English with selective Hinglish on sales pages. Provide a Hindi route for each experience.
- One Vercel project with /en/store/<slug> and /hi/store/<slug>. No custom domain or subdomain required. No live deployment without approval.
- Seven days of Standard following successful verification. No trial card or automatic charge. Basic ₹1,499, Standard ₹2,999 and Premium ₹4,999 per year. Use plans from src/lib/model.ts. Enforce quotas on the server and never truncate stock silently.
- Loopback preview uses SQLite and labelled simulations. Hosted mode requires PostgreSQL. Keep simulators out of production. Ensure all tests are isolated from real billing, databases and outbound messages.
