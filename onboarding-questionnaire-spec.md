# 05 · Onboarding Questionnaire

> Product spec provided as the reference for the test task.

**URL:** `app.foxtly.com/onboarding/business`

---

## 1. Purpose

Collect ~20 inputs about the client's business. These answers become the foundation for all downstream AI analysis (Knowledge Base, strategy, campaign recommendations) — without this step the AI has nothing to work from.

Key UX requirement: it **must not feel like a 20-question survey**. Use progressive disclosure (1–3 questions per screen), a progress bar, and the ability to skip optional parts.

---

## 2. Structure & content

### 2.1 Shell

- Progress bar at the top: "Step {{n}} of 7" (questions are grouped into 7 thematic blocks, not shown one at a time).
- Buttons at the bottom of each screen: `Back` / `Continue` (plus `Skip this step` for optional blocks).

### 2.2 Block 1 — Business basics (required)

- "What's your business name?" — text field (may be pre-filled from signup).
- "What industry are you in?" — select: Plumbing, HVAC, Electrical, Roofing, General Contracting, Cleaning, Landscaping, Other (with a text field when "Other" is selected).
- "How many people work at your business?" — select: Just me · 2–5 · 6–15 · 16–50 · 50+.

### 2.3 Block 2 — Location & service area (required)

- "Where is your business located?" — address/city + state/province.
- "What's your service area?" — select: This city only · Metro area · Multiple cities/regions · Statewide.

### 2.4 Block 3 — Services & offers (optional)

- "What services do you offer?" — multi-select chips, dependent on industry (e.g. for Plumbing: Drain cleaning, Water heater repair, Emergency plumbing, Pipe repair, Bathroom remodel…).
- "Do you have a special offer for new customers?" — text field, placeholder: "e.g. Free estimate, $50 off first service, Same-day service".

### 2.5 Block 4 — Goals (required)

- "What's your main goal right now?" — single-select cards with icons:
  - "Get more leads/calls"
  - "Fill my schedule for next week"
  - "Grow a new service line"
  - "Improve lead quality"
- "Do you have a target Cost per Lead in mind?" — number, optional, with hint: "Not sure? AI will recommend one based on your market."

### 2.6 Block 5 — Budget (required)

- "What's your monthly advertising budget?" — slider/select ranges: <$500 · $500–1,000 · $1,000–3,000 · $3,000–10,000 · $10,000+.
- "Is this budget flexible if we find something that works well?" — Yes/No toggle.

### 2.7 Block 6 — Competitors (optional, skippable)

- "Do you know any competitors we should look at?" — multi-input: name + link to website/social, up to 5.
- Hint: "Not sure? Skip — AI will find your top local competitors automatically."

### 2.8 Block 7 — Brand & creative assets (optional)

- "Do you have a logo or brand colors?" — upload + color picker.
- "Do you have any photos or videos of your work?" — upload, multiple files.
- "Anything else AI should know about your business?" — free-text field.

### 2.9 Final screen

- "Thanks, {{business_name}}! 🎉"
- "I'm putting this together with market research to build your strategy. This usually takes a few minutes."

---

## 3. States

- **The full questionnaire cannot be skipped** — Blocks 1, 2, 4, and 5 are required; Blocks 3, 6, and 7 can be skipped.
- **Progress saving:** answers are saved after each block (autosave). The user can close the page and return later to resume from where they left off.
- **Validation:** required fields are highlighted if the user tries to Continue without filling them.
- **Image upload:** upload progress bar, size/format limits (jpg/png, up to 10MB).

---

## 4. Logic

- All answers are stored in Supabase in a `business_profile` table (structured fields).
- On completion, the business profile is sent to an AI analysis step that uses the industry, location, services, budget, and competitors (if provided) to produce a structured strategy report, which is saved and surfaced back to the user.
- If competitors are not provided (Block 6 skipped), the AI finds the top local competitors on its own during analysis.
