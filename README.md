# Casa la Abuela – Vacation Rental Website

A booking-enabled vacation rental site for **Casa la Abuela** (Dominio Vacavila), a 5-bedroom house in Torre Val de San Pedro, Sierra de Guadarrama, Spain.

## Architecture

- **Frontend**: Single-page app served from `public/index.html`
- **Backend**: Vercel serverless functions (`api/` directory)
- **Database**: Supabase (PostgreSQL)
- **Payments**: Bizum (manual transfer)

## Setup

### 1. Create a Supabase project

1. Go to [supabase.com](https://supabase.com) and create a free project.
2. Open the **SQL Editor** in the Supabase dashboard.
3. Paste the contents of `supabase-setup.sql` and run it.
4. Go to **Settings → API** and copy:
   - **Project URL** (e.g. `https://abc123.supabase.co`)
   - **anon public key**
   - **service_role secret key**

### 2. Configure environment variables

Copy `.env.example` to `.env` and fill in:

```
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_KEY=your-service-role-key
ADMIN_PASSWORD=choose-a-strong-password
```

### 3. Deploy to Vercel

```bash
# Install Vercel CLI (if not already)
npm i -g vercel

# From the project root:
vercel

# Set environment variables in Vercel dashboard:
# Settings → Environment Variables → add all four from .env
```

### 4. Custom domain (optional)

1. Purchase your domain (e.g. `casalaabuela.com`) from any registrar.
2. In the Vercel dashboard: **Settings → Domains → Add** your domain.
3. Update DNS records at your registrar as Vercel instructs (usually a CNAME or A record).

## Admin Usage

1. Click the lock icon (bottom-right of the site) to open the admin login.
2. Enter the password you set in `ADMIN_PASSWORD`.
3. Use the admin panel to:
   - **Set a default nightly price** (applies to all dates without a custom price)
   - **Set custom prices** for specific dates (select dates → enter price → Aplicar)
   - **Mark dates unavailable** (e.g. already booked, maintenance)
   - **Mark dates available** again (reverts to default price)

## Project Structure

```
casa-la-abuela/
├── public/
│   └── index.html          # Full SPA frontend
├── api/
│   ├── admin.js             # Admin password verification
│   ├── bookings.js          # Create & list bookings
│   └── pricing.js           # Get & set pricing
├── supabase-setup.sql       # Database schema
├── vercel.json              # Vercel deployment config
├── package.json             # Dependencies
├── .env.example             # Environment variable template
└── README.md                # This file
```

## Booking Flow

1. Guest selects check-in and check-out dates on the calendar.
2. Price breakdown shows per-night cost and total.
3. Guest fills in contact details and confirms via Bizum payment.
4. Booking is saved to Supabase with status `pending`.
5. Guest receives a confirmation code (CLA-xxx) on screen.
