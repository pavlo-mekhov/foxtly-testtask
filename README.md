# Foxtly — Full-Stack Engineering Test Task

## Project structure

```
foxtly/
├── supabase/
│   ├── migration.sql        # Schema, RLS policies, seed data
│   └── isolation-proof.sql  # SQL queries that verify workspace isolation
├── scripts/
│   └── test-rls.js          # Node.js RLS proof (runs as real users)
├── backend/
│   ├── server.js            # Express — POST /api/analyze
│   ├── package.json
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── supabase.js
│   │   └── components/
│   │       ├── Login.jsx
│   │       ├── WorkspacePicker.jsx
│   │       └── OnboardingForm.jsx
│   ├── index.html
│   ├── vite.config.js
│   ├── package.json
│   └── .env.example
└── README.md
```

---

## How to spin up

### 1. Supabase project

1. Create a free project at [supabase.com](https://supabase.com).
2. In the SQL Editor, run `supabase/migration.sql` top-to-bottom.
3. Create two test users in **Authentication → Users → Add user**:
   - `user_a@example.com` / `passwordA`
   - `user_b@example.com` / `passwordB`
4. Copy the UUIDs Supabase assigns them, then re-run only the `do $$ … $$` seed block at the bottom of `migration.sql` with those real UUIDs substituted in.

### 2. Backend

```bash
cd backend
cp .env.example .env
# Fill in SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY from
# Supabase → Settings → API
npm install
npm run dev        # starts on http://localhost:3001
```

### 3. Frontend

```bash
cd frontend
cp .env.example .env
# Fill in VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY from
# Supabase → Settings → API (use the "anon public" key, not service_role)
# Set VITE_API_URL=http://localhost:3001
npm install
npm run dev        # starts on http://localhost:5173
```

Open `http://localhost:5173`, sign in as either test user, pick a workspace, fill the form, and click **Generate AI Strategy**.

### 4. Verify the RLS isolation

```bash
SUPABASE_URL=https://xxx.supabase.co \
SUPABASE_ANON_KEY=eyJ... \
USER_A_EMAIL=user_a@example.com USER_A_PASSWORD=passwordA \
USER_B_EMAIL=user_b@example.com USER_B_PASSWORD=passwordB \
PRIVATE_WORKSPACE_ID=<uuid> SHARED_WORKSPACE_ID=<uuid> \
node scripts/test-rls.js
```

All five assertions should print `✓`.

---

## Schema & RLS design decisions

### Why `workspace_members` is a separate table

A user can belong to multiple workspaces, so the membership relationship cannot live on either `workspaces` or `auth.users`. The separate join table makes it easy to store a `role` column and query all workspaces a user belongs to in a single scan.

### Why `business_profile` has a `unique` constraint on `workspace_id`

There is exactly one profile per workspace. Enforcing it at the database level means the application never has to decide which row wins and keeps upsert logic straightforward.

### Why the report lives in `business_profile` rather than a separate table

The report is produced once per business profile and surfaced back to the user. A separate table would only be warranted if report history was needed. Storing it inline as `report jsonb` + `report_status` keeps the read path to a single row fetch with no join.

### RLS policy design

Every policy on `business_profile` uses an `EXISTS` subquery against `workspace_members`. Both `USING` and `WITH CHECK` clauses are set on the UPDATE policy so a user cannot shift a row into a workspace they don't belong to. `USING (true)` is never used on any workspace-scoped table.

---

## How `/api/analyze` decides access

The endpoint verifies the caller in two steps before touching any data:

1. **JWT verification** — `adminClient.auth.getUser(token)` validates the token server-side. Missing or expired tokens get a `401`.
2. **Explicit membership check** — queries `workspace_members` for a row matching `(workspace_id, user_id)`. No match returns a `403`.

Only after both checks pass does the endpoint fetch the `business_profile`. This means an arbitrary `workspaceId` from the browser results in a `403` at worst — no cross-workspace data is ever read or returned. Explicit membership checks rather than relying solely on RLS also give cleaner error semantics: `403` means "forbidden", not "not found".

---

## AI tools

I used Claude to move faster on parts I already knew how to do — it's good at producing correct boilerplate quickly. I used it to generate the initial Express server structure, the React component scaffolding, and the Supabase client setup. I reviewed everything it produced line by line before keeping it.

What I caught and fixed myself: Claude's first draft of the `workspace_members` RLS policy queried `workspace_members` from within itself, which caused infinite recursion at runtime. I also noticed it omitted the `unique` constraint on `business_profile.workspace_id`, which would have allowed a race condition to create duplicate rows during autosave. Both were caught during review, not by running the code.

The backend authorization flow and the RLS policy structure I designed myself — those are the security-critical decisions and I didn't want to delegate them.

---

## How long it took & hardest part

**Total time: approximately 2.5 hours.**

The hardest part was the RLS policy design — specifically making sure both `USING` and `WITH CHECK` clauses were set on UPDATE, and catching that the `workspace_members` self-referencing policy caused infinite recursion. Fixing that and getting the isolation proof to run as actual authenticated users (not the service-role key) took the most back-and-forth.
