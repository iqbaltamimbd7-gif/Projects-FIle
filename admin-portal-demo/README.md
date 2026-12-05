# Construction company admin portal (demo build)

**Live demo:** https://titechinc.com/tamim/demo/admin-portal/login.html. Click **Continue as Guest**, pick **Guest Admin** or **Guest Worker**, tick the agreement and continue.

An admin system I designed and built for a construction company to run its workforce. This public build is a **sample website for showcase only**: the company is shown as "Your Company", and all names, photos, passport numbers (masked) and PDFs are samples. No real company or worker records are included, and nothing you change is saved.

## What it does
- **Executive summary:** workforce, CIDB card status, monthly profit, cash flow (claims vs salaries), headcount by site
- **Workforce and office:** worker cards and table, passport/visa/CIDB documents, permit payment tracking
- **Attendance:** GPS site geofences, verified entry/exit records, face verification, leave requests, worker QR cards, hourly salary rates
- **Worker requests and salary slips:** payments, bank-account requests and the salary slip archive
- **Company documents:** SSM, CIDB, LHDN, EPF and bank statements, with expiry tracking and categories
- **Tax and revenue, letter generator, password vault**
- A separate mobile admin app (`mobile/`)
- A worker self-service app (`worker/`): permit payments, payment proof upload, payslip archive, bank account and profile

## How the demo works
- `login.html`: the real sign-in screen, plus a guest button. Guests must accept a "sample website, show only" agreement, which then sets a demo session cookie (admin or worker)
- `desktop`: the full admin dashboard (single-page app), served by `desktop.php`
- `api.php`: **demo API**. It returns sample data from memory in the same JSON shapes as the production API, and accepts writes without saving them. The production backend (PHP + MySQL, Google sign-in, OTP, document AI) is not published, because it runs a live business.
- `demo-data/`: sample worker photos (Pexels, see `photos/CREDITS.txt`) and sample PDFs marked "SAMPLE"

**Tech:** HTML, Tailwind-style utility CSS, vanilla JavaScript, PHP 8 (API), MySQL (production).

Run it locally with `php -S 127.0.0.1:8000`, then open http://127.0.0.1:8000/login.html.
