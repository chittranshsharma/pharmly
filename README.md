# Pharmly by Sunniva AI

Bilingual pharmacy websites, medicine availability and counter QR codes for independent and hospital pharmacies in Uttar Pradesh. The software publishes information only. It does not take medicine orders, handle prescriptions or provide medical advice.

## Try it locally

Use Node.js 24 and npm. From a fresh clone in PowerShell run:

```powershell
npm ci
Copy-Item .env.example .env.local
npm run dev
```

Open [the homepage](http://localhost:3000/en), [the Hindi version](http://localhost:3000/hi) or [the sample shop](http://localhost:3000/en/store/sample). The scripts bind to loopback. Do not expose the preview through a tunnel or server on a shared network.

1. Register with fictional information, an unused ten-digit test number and a new password. The verification code appears in the local test inbox. Seven days of Standard begin on verification. No card is requested.
2. Use **Store details** to set a permanent address, enter synthetic licence data and upload a non-personal JPG or PNG. Local profile review is simulated. Save and preview privately.
3. In **Stock**, use [sample.csv](public/sample.csv) to try mapping, comparison and publication. A full file replaces the list. Missing entries need explicit removal acknowledgement. Zero means unavailable. Unknown quantity remains distinct. Manual changes do not reset the full check date.
4. Publish via Store details, test search from the shop link and print a counter poster. A localhost QR resolves on the same host only. Generate fresh posters from the real HTTPS origin after deployment.
5. Try the clearly labelled simulated checkout under **Plan & billing**. To try staff seats, activate the local Premium plan and reserve a new test number in Settings. Register that number in a second browser.
6. To inspect restricted operations, set OPS_MOBILES to a separate unused synthetic number, restart and register that number locally. Use the operations page to review profiles and support cases. Never put a real operator list in source control.

Local mode uses Node SQLite in .data, with an in-memory database in tests. The preview returns simulated codes and payments and does not send outbound messages. Hosted mode will not enable this simulation when VERCEL or DATABASE_URL is set. Always use separate deployments and separate databases for real and test services.

## Public enquiries and search

Pharmly enquiries use the approved public number **+91 80811 38435**. `SUPPORT_NUMBER` can override it with a full international number including country code. The WhatsApp button opens a draft in the selected language. The visitor sends it. This is separate from automated verification, reminders and pharmacy customer links.

The public site needs an HTTPS `SITE_URL` at the origin, local mode off and a production environment. Preview and loopback builds are excluded from search. After launch, verify the live sitemap, English and Hindi canonical links, real chat handoff and link previews on a phone. The trial and example shop can be inspected locally without sending messages.

## Plan rules

| Annual introductory price | Items | Layouts | Update history | Additional access |
|---|---:|---:|---|---|
| Basic ₹1,499 | 5,000 | 2 | 7 days | Public shop, credentials, bilingual catalogue, hospital price pairs, import, QR |
| Standard ₹2,999 | 15,000 | 6 | 90 days | Brand controls, WhatsApp enquiry and optional reminders, visit counts |
| Premium ₹4,999 | 20,000 | 12 | 365 days | Five staff seats, reduced branding, aggregated matches, low-stock indicators |

Manual renewal. A purchase replaces a trial immediately. Early paid renewal extends the existing term, with the selected tier taking effect on payment. Lower limits can block a change. No stored card details. Assistance and priority support require human staffing.

## Verification

```sh
npm run lint
npm run typecheck
npm test
npm run build
npm start
```

In another terminal, with the same **local** server on port 3000:

```sh
npx playwright install chromium
npm run test:e2e
node e2e/public.mjs
```

The browser journey creates a disposable test account and unpublishes its shop. The public checks exercise both locales, responsive layouts and navigation. All fixtures are synthetic. Use npm run dev or npm start, one at a time.

## Architecture

Next.js App Router, React and TypeScript with scoped CSS, local font packages and Lucide icons. Server components render public pages. Server actions and same-origin handlers check sessions and permissions. The PostgreSQL adapter uses a private table with transaction-scoped advisory locks for atomic per-record updates. The database role is a trusted server role. Authorization is enforced by application code, not individual database user policies. Never expose the table or role to browser clients.

A shop record stores its profile, normalized portrait, inventory and change summaries. Public views select specific fields. The server reads CSV using Papa Parse and Excel using @e965/xlsx in bounded worker threads. File transfer is manual, with no direct ERP connection. Review tokens bind the input file, user, shop, mapping, version and expiry. Large files use temporary upload fragments. Keep stock files free of patient and supplier contact data.

See [operations and launch checks](docs/operations.md) for environment setup, limitations and recovery. No government approval or compliance certification is implied.
