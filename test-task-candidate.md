# Foxtly — Full-Stack Engineering Test Task

**Time budget:** 2–3 hours. If you are past 3 hours, stop and document your next steps instead of pushing on. We'd rather see a smaller slice done correctly and verified than a complete slice that's broken or unproven. That said — if you're enjoying it and want to take it all the way to a complete, polished slice, you're welcome to spend more time. Either way, just be upfront in the README about how long it actually took.

We heavily encourage AI coding tools (Claude, Cursor, Copilot, etc.) to move fast — but we expect you to audit and verify everything they output. We're not testing whether you used AI; we assume you did. We're testing your judgment about when to trust it.

---

## Context

Foxtly is a multi-tenant SaaS dashboard for marketing agencies. Each client gets a **workspace**. Multiple users can belong to a workspace, and a user can belong to more than one. The core security rule of the entire product: **a user must never see another workspace's data.**

The attached spec (`onboarding-questionnaire-spec.md` — "05 · Onboarding Questionnaire") details a form where a business owner answers questions that become the foundation for an AI marketing strategy. You will build a small, **functional vertical slice** of this feature: the database layer, the security boundary, a Node.js API endpoint, and a basic frontend data flow.

---

## What to Build

### 1. Database & Row-Level Security (Supabase)

On a fresh, free Supabase project, design three tables:

- `workspaces`
- `workspace_members` — links a user to a workspace with a `role` (e.g. `admin`, `member`).
- `business_profile` — workspace-scoped. Model the fields for **Block 1 (Business basics)** and **Block 4 (Goals)** from the onboarding document. You'll also need somewhere to store the generated strategy report (a `report jsonb` + `status` column, or a separate table — your call, explain it).

**Security rule:** Enable RLS on `business_profile`. A user can **read or write a profile only if they are a member of that workspace.** Do **not** use `USING (true)` or `WITH CHECK (true)` on workspace-scoped tables.

### 2. Node.js Backend API

Build a minimal Node.js server (Express, Fastify, or similar) exposing one endpoint: **`POST /api/analyze`**.

- It receives a request from the authenticated frontend identifying a `workspaceId`.
- **The browser is untrusted — assume the frontend could send any `workspaceId`, including one the logged-in user does not belong to.** Your endpoint is responsible for ensuring the caller may actually access that workspace.
- It fetches the corresponding `business_profile` from Supabase.
- It constructs a **well-structured AI system prompt** instructing an LLM to analyze the business based on its industry, services, and goals.
- **The AI call:** by default, simulate the LLM with a 3-second `setTimeout` returning a mocked JSON strategy report. (Optionally, connect a free AI tier — Groq, Gemini free tier, OpenRouter — but don't spend your budget on API-key setup.) **Even if you mock the call, include in your code the actual system prompt you would send** — we want to see how you'd structure it.
- It saves the resulting report back to Supabase and returns a `200 OK` response to the client.

### 3. Frontend UI (Vite)

Build a minimal client app (React, Vue, or vanilla JS) that connects to your Supabase project and Node.js server. You'll need real Supabase Auth login so the user has a session/JWT.

- Renders a simple form for **Block 1 + Block 4**.
- **Autosave:** updates are saved to `business_profile` as the user fills it out.
- **Resume:** if the page reloads, it fetches and populates the existing data for that workspace.
- **Trigger:** a button at the end that calls your `POST /api/analyze` endpoint.

Styling is irrelevant — we're looking at the data flow, not the pixels.

---

## Deliverables

A Git repository link containing:

1. **The database migration / SQL** — schema setup, RLS policies, and basic seed data: 2 users, 2 workspaces, 1 shared workspace (both users are members), 1 private workspace (only user A).
2. **The isolation proof** — a short SQL script or test proving **User B cannot read User A's private data, but can read the shared workspace data.** This is our most heavily weighted criterion. Run it as the actual users, not with the service-role key (which bypasses RLS).
3. **The Node.js and frontend source code.**
4. **A short `README.md`** explaining:
   - How to spin up the backend and frontend and connect them to a Supabase instance.
   - **Why** you structured your RLS policies and schema the way you did (decisions, not a description of the code).
   - How your `/api/analyze` endpoint decides whether the caller is allowed to access the requested workspace.
   - A short, honest summary: **how did you leverage AI tools to build this quickly, and what did you explicitly verify by hand vs. trust the model to handle?**
   - **How long the task actually took you, and what was the most challenging part.**

---

## How we'll read it

We care about clear thinking and safe defaults more than completeness. If you had to make an assumption because the brief was ambiguous, write it down — good questions and stated assumptions count in your favor. What you choose to cut under time pressure tells us as much as what you build.

Good luck — we're looking forward to seeing how you work.
