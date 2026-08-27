# AI Life Admin Navigator

Turns a confusing life-admin document — an insurance denial, an eviction notice, a benefits
letter — into a plain-English explanation, a deadline, and a checklist of next steps, with every
AI claim traceable back to the exact sentence in the source document.

```
AI_Life_Navigator/
├── backend/            Express + MongoDB API — auth, document storage, Gemini OCR/agents
└── frontend/
    ├── website/        React + Vite + Tailwind CSS web app
    └── android/        Expo + React Native mobile app (iOS + Android via Expo Go)
```

## backend/

```bash
cd backend
npm install
cp .env.example .env   # fill in MONGODB_URI, JWT_SECRET, GEMINI_API_KEY
node src/index.js
```

Requires a running MongoDB instance (local via MongoDB Compass/`mongod`, or Atlas). Without a
`GEMINI_API_KEY`, document uploads fall back to a local rule-based agent engine instead of real
OCR/extraction — the app stays usable, just less capable.

## frontend/website/

```bash
cd frontend/website
npm install
cp .env.example .env    # VITE_API_URL, defaults to http://localhost:4000
npm run dev
```

React Router SPA: landing page, auth, dashboard, document review with click-to-verify citations,
action plan with PDF export, profile/account settings.

## frontend/android/

```bash
cd frontend/android
npm install
cp .env.example .env    # EXPO_PUBLIC_API_URL — must be your machine's LAN IP for a physical device,
                         # not localhost (see the comments in .env.example)
npx expo start
```

Scan the QR code with Expo Go, or press `i` / `a` for a simulator. Mirrors the website's screens
and features in native components — Expo Router navigation, local push notifications for
approaching deadlines.

## Shared design

- **Teal** is the primary/trust color — deliberately not the generic SaaS blue.
- **Red** is reserved strictly for deadline urgency — never decorative.
- Serif for AI-generated explanations, sans/mono for raw document text and UI chrome.
- Flat design, 12px card radius, no gradients or drop shadows.

## Multi-agent Q&A

Both frontends talk to the same backend endpoint (`POST /documents/:id/ask`) which routes a
question to one of three specialized agents — Explainer, Deadline, Action-planner — grounded in
that document's own extracted data. If Gemini isn't configured, the backend falls back to a
local rule-based version of the same routing logic, so the feature never dead-ends.

## Knowledge graphs (Graphify)

Each of `backend/`, `frontend/website/`, and `frontend/android/` has its own independent,
regenerable code knowledge graph in a `graphify-out/` subfolder (gitignored). Regenerate one
after making changes in that folder:

```bash
cd backend           && ../.graphify-venv/bin/graphify update .
cd frontend/website   && ../../.graphify-venv/bin/graphify update .
cd frontend/android   && ../../.graphify-venv/bin/graphify update .
```

The `graphify` tool itself lives in one shared `.graphify-venv/` at the repo root (like having
`node` or `git` installed) — only its *output* per project is kept separate.
