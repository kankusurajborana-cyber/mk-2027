# MK 2027 — MY LIFE OS

> **BUILD YOURSELF. TRACK YOUR JOURNEY. LIVE YOUR DREAMS.**

A private, local-first, cross-device Personal Life Operating System built with React, TypeScript, Tailwind CSS, Framer Motion, Three.js, CesiumJS, IndexedDB, and Supabase.

---

## Core Architecture

- **Local-First + Offline-First**: Every change autosaves instantaneously after a short debounce to IndexedDB (`mk2027_life_os_db`) with automatic recovery snapshots and an offline retry sync queue.
- **Multi-Device Cloud Sync & RLS**: Optional Supabase Auth + Row Level Security (`supabase/schema.sql`) and private Storage bucket (`life-os-media`) for photos, voice practice recordings, and video practice clips.
- **Responsive PWA**: Installable across desktop, iPhone, Android, and tablets via `manifest.webmanifest` and `sw.js`.
- **Zero Secrets in Git**: Financial records, personal data, and API keys are never committed to the repository.

## Modules Included

1. **Command Center Dashboard**: Live clock, rearrangeable drag/button widgets, productivity rings, INR cash flow, savings, dreams, recent ideas, visited places, journal shortcut, and Quick Capture.
2. **Self-Improvement Lab**:
   - **A. Communication Skills**: Speaking timer, real microphone recording & playback, vocabulary builder, public speaking challenges, confidence/fluency charts.
   - **B. Facial Expressions**: Camera mirror recording, video playback, and side-by-side date comparison *(for self-observation only; does not diagnose personality or emotions)*.
   - **C. Body Language**: 1–10 self-rating across 7 dimensions, daily challenges, and weekly/monthly reports.
3. **Personal Finance (INR ₹)**: Income/expense ledger, edit/delete, categories, payment methods, monthly budgets, net worth tracker, Recharts analytics, CSV & `.xlsx` Excel export, and privacy shield.
4. **Ideas & Notes**: Rich editor, tags, image attachments, favourites, archive, `RAW IDEA → EXPLORING → PLANNING → WORKING → COMPLETED` pipeline, and 1-click convert to Task or Goal.
5. **To-Do & Execution Planner**: Today, Tomorrow, Upcoming, This Week, Completed, Overdue; Kanban & Calendar views; recurring tasks; subtasks; completion animation.
6. **Travel Memories — 3D Earth (CesiumJS)**: Interactive 3D satellite globe, glowing category pins (`VISITED`, `WANT_TO_VISIT`, `DREAM`), animated great-circle route arcs, smooth camera `flyTo`, manual coordinates/search, photo/video memory panel, timeline, gallery, animated yearly recap, plus Three.js lightweight globe fallback.
7. **Dreams & Goals**: Cinematic dream board featuring a dedicated BMW M4 Competition card, configurable currency financial tracker, milestones, action steps, and explicit completion status.
8. **Daily Journal**: Structured reflection fields, photo attachments, calendar picker, and searchable history.
9. **Wallpaper Studio**: Interactive 9:16 mobile canvas with BMW M4 & scenic presets, custom uploads, gradients, draggable typography layers, zoom/crop/blur/vignette effects, Undo/Redo, and 1080×1920 HD PNG export.
10. **Progress & Yearly Reports**: Weekly/Monthly/Yearly analytics, Year-over-Year chart, activity timeline, and animated **Year in Review**.
11. **Personal Growth Suite**: Daily habits, unified calendar, learning tracker, book tracker, curated links, live achievements, and deep-work focus timer.

---

## Local Development

```bash
npm install
cp .env.example .env.local
npm run dev
```

## Supabase Cloud Setup (Optional — App works offline-first without it)

1. Create a free project on [Supabase](https://supabase.com).
2. Open **SQL Editor** and run the full contents of [`supabase/schema.sql`](./supabase/schema.sql).
3. Either add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` to `.env.local` (or GitHub Actions repository secrets), **or** paste your public URL and Anon Key directly inside **Sync & Settings** inside the running app.

## Deploying to GitHub Pages

This repository includes `.github/workflows/deploy.yml`.
1. Push to `main`.
2. In GitHub Repository **Settings → Pages**, set **Source** to **GitHub Actions**.
3. Optionally add `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, and `VITE_CESIUM_ION_TOKEN` under **Settings → Secrets and variables → Actions**.
