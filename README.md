# Outreach Tracker

A lightweight outreach / follow-up tracker for solo BD work. Single user, dark mode, mobile-first. Designed for fast logging — should take ~5 seconds to log a "No Answer" call.

**Stack:** React (Vite) · Supabase (Postgres + Auth) · Tailwind CSS · deploys to GitHub Pages.

---

## Quick start (local)

```bash
npm install
cp .env.example .env
# fill in VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY
npm run dev
```

Then open the URL Vite prints (usually `http://localhost:5173`).

---

## One-time setup

### 1. Create a Supabase project

1. Go to <https://supabase.com> → new project (free tier is fine).
2. Once it's ready, go to **SQL Editor → New query**, paste the entire contents of `supabase-setup.sql`, and run it. This creates the three tables, indexes, and row-level security policies.
3. Go to **Settings → API**. Copy:
   - **Project URL** → `VITE_SUPABASE_URL`
   - **anon public** key → `VITE_SUPABASE_ANON_KEY`
4. Put both into your `.env` file.

### 2. Create your user account

Since the spec calls for a single-user app with no sign-up flow:

1. In Supabase, go to **Authentication → Users → Add user → Create new user**.
2. Enter your email and password. **Tick "Auto Confirm User"** so you don't need to verify an email.
3. That's your login.

### 3. Run it

```bash
npm run dev
```

Sign in with the email/password you just created.

---

## Deployment to GitHub Pages

1. Create a GitHub repository and push this folder to it.
2. Edit `package.json` and replace the `homepage` field:
   ```json
   "homepage": "https://YOUR_USERNAME.github.io/YOUR_REPO_NAME"
   ```
3. The app uses `HashRouter` and a relative `base` in `vite.config.js`, so it works out of the box on Pages without needing a custom `base` path.
4. Build and deploy:
   ```bash
   npm run deploy
   ```
   This runs `vite build`, then pushes `dist/` to the `gh-pages` branch.
5. In your GitHub repo → **Settings → Pages**, set the source to the `gh-pages` branch (root). It takes ~1 minute to publish.

**Important:** GitHub Pages serves static files only. Your `.env` values are baked into the production bundle at build time. The Supabase `anon` key is meant to be public — RLS protects your data. Just **never commit your `.env` file** (`.gitignore` already excludes it).

### Optional: keep env vars private with GitHub Actions

If you want CI to inject the env vars instead of building locally, add them as repository secrets and use a workflow that runs `npm ci && npm run build` then deploys. The keys still end up in the bundle either way — the anon key is designed to be safely exposed.

---

## How it works

### Today view (home)
Shows every contact whose `next_follow_up` is today or earlier (plus any with no follow-up date set), sorted by priority then most-overdue first. Each card has Call / Log Activity / Email / Snooze buttons. Logging an activity bumps the contact out of the Today list.

### Activity logging modal
Designed for speed. Tap an outcome button (Connected, No Answer, etc.), a smart default follow-up date populates, tap Save. Optional notes field for context.

**Smart follow-up defaults:**
- No Answer / Voicemail, attempt < 2 → 3 business days
- No Answer / Voicemail, 2 ≤ attempt < 4 → 2 weeks
- No Answer / Voicemail, attempt ≥ 4 → 1 month
- Connected → 1 week (you'll usually override)
- Follow Up Later → 1 week
- Meeting Booked → no default (set manually)
- Not Interested → archives the contact, no follow-up

**Stage auto-transitions:**
- New Lead + any activity → Attempting Contact
- Outcome "Connected" → In Conversation
- Outcome "Meeting Booked" → Meeting Scheduled
- Outcome "Not Interested" → Lost

`attempt_count` increments only for Call and Email activity types.

### Contacts view
Full list with search (name, company, email, phone, notes), filters (stage, priority, tag), sort, archive toggle, Add, Import CSV, Export CSV.

### CSV import
Upload a CSV, the app auto-maps common header names (first name, email, company, etc.), shows a preview, you confirm. New contacts default to "New Lead" / "Medium" priority.

### Email compose
"Email" button shows your saved templates (plus "Blank email"). Picking one merges `{{first_name}}`, `{{last_name}}`, `{{company}}` into the subject and body, then opens Gmail compose in a new tab with everything pre-filled.

### Templates
Add/edit/delete reusable subject + body templates. The body field supports the merge fields above.

---

## Notes / gotchas

- **Mobile dialer:** the Call button uses `tel:` on mobile (opens dialer) and copies the number to clipboard on desktop.
- **Date pickers** are native HTML5; on mobile they use the OS's picker.
- **Optimistic updates** are used for Snooze. Activity logging waits for the server response (so the stage / attempt count is accurate before the card disappears).
- **Single-user only.** The schema is multi-tenant via RLS, but there's no sign-up form. Add additional users from the Supabase dashboard if needed.
- **GitHub Pages + HashRouter:** the app uses URL hashes (`/#/contacts`) so deep links work on Pages without a 404 rewrite.

---

## File map

```
src/
  main.jsx                 # entry, wraps in HashRouter + AuthProvider
  App.jsx                  # routes, auth gate
  index.css                # Tailwind + component classes
  lib/
    supabase.js            # Supabase client
    helpers.js             # dates, follow-up logic, stage transitions, CSV, etc.
  contexts/
    AuthContext.jsx        # session, signIn, signOut
  components/
    Login.jsx
    Layout.jsx             # sidebar / bottom nav + Today badge
    ContactCard.jsx        # used in Today view
    ActivityModal.jsx      # the fast-logging modal
    EmailPickerModal.jsx   # template picker → Gmail compose
    ContactForm.jsx        # shared add/edit form
  views/
    TodayView.jsx
    ContactsView.jsx       # list, search, filter, add, import, export
    ContactDetailView.jsx
    TemplatesView.jsx
supabase-setup.sql         # paste into Supabase SQL editor
```
