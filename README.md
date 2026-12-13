# Authly

Prior authorization tracker for a provider office. Medical assistants, nurses, prior-auth coordinators, and front-desk staff can keep a queue for medications, imaging, procedures, and DME without sending chart notes anywhere.

Authly is a workflow aid. It is not a HIPAA-covered system. There is no account and no backend. Requests stay in this browser (localStorage, with a copy in IndexedDB). Use patient initials or an internal ID.

## Run it

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

```bash
npm test
npm run lint
npm run build
npm start
```

`npm run build` is a standard Next.js build. `npm start` serves it on port 3000. Vercel detects Next.js and needs no extra settings: install with `npm install`, build with `next build`, and leave the output directory and port on the defaults. The service worker and manifest ship with the app, so install and offline use the hosted HTTPS site.

## What you can do

- Track a request from draft through submitted, pending info, peer-to-peer, denied, appeal, and approved.
- See overdue and due-soon items. Clocks use editable timeframes. The defaults follow typical current rules: Medicare Part D coverage determinations are 72 hours standard and 24 hours expedited. Medicare Advantage service requests are 7 calendar days standard and 72 hours expedited. Medicare Advantage Part B drugs use 72 hours and 24 hours. Commercial and Medicaid defaults are common contractual or managed-care figures, not a promise about a specific plan.
- These dates are general. Verify them with the payer and the notice.
- Keep a documentation checklist, a follow-up date, and a call log with who you spoke to and the reference number.
- Fill a letter of medical necessity or an appeal letter from the request. Copy it, print it, or download a PDF. Templates are editable in Settings.
- Record a denial reason and an appeal deadline. A button can suggest 60 calendar days from the denial date. The notice controls.
- Export JSON, import JSON, and export CSV. Clear the fictional sample records in one click.

The first visit loads fictional sample records so the queue is not empty. Clear them before real work.
