# AI Life Admin Navigator

Turns a confusing life-admin document — an insurance denial, an eviction notice, a benefits
letter — into a plain-English explanation, a deadline, and a checklist of next steps, with every
AI claim traceable back to the exact sentence in the source document.

This is a monorepo containing two independent applications that share the same product design
and mock data model:

```
AI_Life_Navigator/
├── website/     React + Vite + Tailwind CSS web app
└── android/     Expo + React Native mobile app (iOS + Android via Expo Go)
```

Both are **functional demos** built to prove the product experience and interaction model —
see each project's own README / Scope screen for what's real today versus what a production
rollout would add.

## website/

```bash
cd website
npm install
npm run dev
```

React Router-based SPA. See [website/README.md](website/README.md) for architecture notes.

## android/

```bash
cd android
npm install
npx expo start
```

Scan the QR code with Expo Go (iOS/Android), or press `i` / `a` for a simulator. Expo Router
file-based navigation, mirrors the website's screens and agents in native components.

## Shared design

- **Teal** is the primary/trust color — deliberately not the generic SaaS blue.
- **Red** is reserved strictly for deadline urgency — never decorative.
- Serif for AI-generated explanations, sans/mono for raw document text and UI chrome.
- Flat design, 12px card radius, no gradients or drop shadows.

## Shared logic

Both apps independently include their own copies of:

- `src/data/mockDocuments.js` — the mock document/claims/action-plan dataset
- `src/agents/agentEngine.js` — the local, rule-based multi-agent Q&A engine (Explainer,
  Deadline, Action-planner), grounded entirely in each document's own data, no external API calls

These are currently duplicated (not a shared package) since each app is meant to run and deploy
independently. If the two apps grow to need a real shared backend, that's the natural point to
extract this into a shared package or a real API both clients call.
