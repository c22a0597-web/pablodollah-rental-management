# Pablodollah Rental Game — Full-Stack Website & Business Management System

**Tagline:** PLAY MORE, PAY LESS.  
**Location:** Bandar Mahkota Cheras, Selangor  
**Service Coverage:** Selangor & Kuala Lumpur ONLY  
**WhatsApp:** [01165252900](https://wa.me/601165252900)  
**Socials:** TikTok `@pablodollahrentalservices` | Instagram `@pablodollahrentalservices`

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Tailwind CSS v4, Vite, Poppins Typography, Recharts, jsPDF
- **Backend & Database:** Supabase (Postgres 17, Auth, Row Level Security, Storage, Edge Functions)
- **Hosting:** Cloudflare Workers (Static Assets with SPA fallback)
- **Source Control:** GitHub

---

## Features

### Public Customer Website
- Gaming-inspired responsive mobile-first storefront (Red, Blue, Black & White)
- Live DB-synced catalogue:
  - **Personal Rental:** Nintendo Switch OLED (RM49/day), PlayBox PS4 (RM49/day), PlayStation 5 (RM100/day)
  - **Event Rental:** Nintendo Switch (RM250), PlayStation 4 (RM250), PlayStation 5 (RM300), Projector (RM100)
  - **Add-on:** Projector Add-on (RM30)
- Multi-select checkbox booking form with quantity controls, Selangor & KL-only validation, date validation, automatic rental duration & estimated total calculation, and event details capture
- Server-side validated booking submission via `submit-booking` Supabase Edge Function (generates unique `PD-YYMMDD-XXXX` reference BEFORE opening WhatsApp with a pre-filled inquiry message)

### Admin Business Management Portal (`/admin`)
- Protected by Supabase Auth with role-based access control (`super_admin` and `staff`)
- Dashboard overview with KPI cards and 6-month bookings & revenue charts (strictly from recorded receipts)
- Booking management with search, date/product/status filters, status updates, pricing adjustments, internal notes, and quick WhatsApp follow-up
- Customer management with normalized Malaysian phone deduplication, booking history, add/edit modal, and CSV export
- Branded PDF generators (`jsPDF` + `jspdf-autotable`) for **Quotations**, **Invoices**, and **Official Receipts** (download, print, WhatsApp share)
- Receipts can only be issued against actual recorded payments; Postgres triggers automatically reconcile invoice totals, balances, and booking payment statuses
- Business reporting with date range filters, top rented products, event performance, and CSV export
- Product & pricing management with Supabase Storage image uploads (`product-images`) — edits reflect live on the public site
- Team management & audit activity logs

---

## Environment Variables

Copy `.env.example` to `.env.local` and configure:

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_YOUR_KEY_HERE
VITE_WHATSAPP_NUMBER=601165252900
```

> **Security:** Never expose `SUPABASE_SERVICE_ROLE_KEY` or any secret key in frontend `VITE_*` variables.

---

## Initial Super Admin Setup

Public admin registration is disabled. To activate your first **Super Admin** account:

1. Open your **Supabase Dashboard → Authentication → Users → Add User**.
2. Create an account with your admin email and a strong password (check **Auto Confirm User**).
3. Open `supabase/scripts/setup-first-admin.sql`, update `admin_email` and `admin_name`, and run it once in **Supabase SQL Editor**.
4. Visit `/admin/login` and sign in.
5. Once logged in, Super Admins can invite/create Staff accounts from **Settings & Logs**.

---

## Database & Edge Functions

Migrations are located in `supabase/migrations/`:
- `20261229000001_initial_schema.sql` — Tables, indexes, constraints, RBAC functions (`private.is_admin`, `private.is_super_admin`), payment reconciliation triggers, RLS policies, and Storage buckets
- `20261229000002_seed_products.sql` — Initial product catalogue
- `20261229000003_fk_indexes.sql` — Covering indexes for foreign keys

Edge Functions are located in `supabase/functions/`:
- `submit-booking` (`verify_jwt: false`) — Validates public booking inquiries, computes authoritative prices from DB, deduplicates customers, saves booking & items, returns reference
- `admin-create-staff` (`verify_jwt: true`) — Super Admin-only endpoint to create/invite staff accounts

---

## Local Development

```bash
npm install
npm run dev
```

## Production Build & Cloudflare Workers Deployment

This project deploys as **Cloudflare Workers Static Assets** configured via `wrangler.jsonc` with SPA fallback routing (`not_found_handling: "single-page-application"`) and observability enabled.

```bash
# Typecheck + build
npm run build

# Dry-run verification
npm run cf:dry-run

# Deploy to Cloudflare Workers (after `npx wrangler login` or setting CLOUDFLARE_API_TOKEN)
npm run cf:deploy
```

### Cloudflare Continuous Deployment from GitHub
1. In **Cloudflare Dashboard → Workers & Pages → Create → Workers → Connect to Git**.
2. Select the `pablodollah-rental-management` GitHub repository.
3. Build command: `npm run build`
4. Deploy command: `npx wrangler deploy`
5. Add Build Environment Variables: `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_WHATSAPP_NUMBER`.
